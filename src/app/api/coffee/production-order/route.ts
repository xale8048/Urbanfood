import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { mailSupplierMissing, mailSupplierOrder } from "@/lib/mails";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!secret || !process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }

  const dateISO = zurichToday(1); // morgen
  const { start, end } = dayRangeZurich(dateISO);
  const pretty = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(start);

  const existingDay = await prisma.productionDay.findUnique({ where: { date: start } });
  if (existingDay?.emailedAt) {
    return NextResponse.json({ sent: 0, alreadySent: true, date: dateISO });
  }

  const orders = await prisma.pickupOrder.findMany({
    where: { pickupDate: { gte: start, lt: end }, channel: "WEB", status: { notIn: ["CANCELLED"] } },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              supplier: { select: { id: true, companyName: true, email: true } },
            },
          },
        },
      },
    },
  });
  const confirmed = orders.filter((o) => o.status !== "PLACED");
  const open = orders.length - confirmed.length;

  if (confirmed.length === 0) {
    return NextResponse.json({ sent: 0, reason: "Keine bestaetigten Bestellungen fuer " + dateISO, open });
  }

  const perSupplier = new Map<string, {
    name: string;
    email: string | null;
    items: Map<string, { name: string; qty: number }>;
  }>();
  const missing = new Map<string, { name: string; qty: number }>();

  for (const order of confirmed) {
    for (const item of order.items) {
      const product = item.product;
      if (!product.supplier) {
        const current = missing.get(product.id) ?? { name: product.name, qty: 0 };
        current.qty += item.quantity;
        missing.set(product.id, current);
        continue;
      }
      const supplier = perSupplier.get(product.supplier.id) ?? {
        name: product.supplier.companyName,
        email: product.supplier.email,
        items: new Map<string, { name: string; qty: number }>(),
      };
      const current = supplier.items.get(product.id) ?? { name: product.name, qty: 0 };
      current.qty += item.quantity;
      supplier.items.set(product.id, current);
      perSupplier.set(product.supplier.id, supplier);
    }
  }

  let sent = 0;
  let attempted = 0;
  const suppliersWithoutEmail: string[] = [];
  for (const supplier of perSupplier.values()) {
    if (!supplier.email?.trim()) {
      suppliersWithoutEmail.push(supplier.name);
      continue;
    }
    attempted++;
    const result = await mailSupplierOrder(
      supplier.email,
      supplier.name,
      pretty,
      [...supplier.items.values()],
    );
    if (result.ok) sent++;
  }

  const missingItems = [...missing.values()];
  if (missingItems.length > 0 || suppliersWithoutEmail.length > 0) {
    attempted++;
    const result = await mailSupplierMissing(undefined, missingItems, suppliersWithoutEmail);
    if (result.ok) sent++;
  }

  // Die V11-Idempotenz bleibt erhalten: Produktionsmails nur einmal pro Tag.
  if (sent > 0) {
    await prisma.productionDay.upsert({
      where: { date: start },
      update: { emailedAt: new Date() },
      create: { date: start, emailedAt: new Date() },
    });
  }

  return NextResponse.json({
    sent,
    attempted,
    date: dateISO,
    confirmed: confirmed.length,
    open,
    suppliers: perSupplier.size,
    missingProducts: missingItems,
    suppliersWithoutEmail,
  });
}
