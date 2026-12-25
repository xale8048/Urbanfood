import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isValidPickup, earliestPickupDate, PAYMENT_LABELS } from "@/lib/coffee";
import type { PaymentMethod } from "@prisma/client";
import { isClosedDay, nextOpenDay, fmtDate } from "@/lib/closures";
import { mailOrderReceived } from "@/lib/mails";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role === "CUSTOMER" || session.user.role === "VENDOR") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const orders = await prisma.pickupOrder.findMany({
    include: { items: { include: { product: { select: { name: true } } } } },
    orderBy: { pickupDate: "desc" },
    take: 100,
  });
  return NextResponse.json(orders);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const body = await req.json();
  const {
    customerName,
    customerEmail,
    customerPhone,
    pickupDate,
    notes,
    items,
    channel,
    paymentMethod,
  } = body;

  const isCounter = channel === "COUNTER";
  const payment = String(paymentMethod ?? "");
  if (isCounter) {
    // Thekenverkauf: nur STAFF oder Admin
    if (!session?.user || !["STAFF", "ADMIN"].includes(session.user.role as string)) {
      return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
    }
    if (!Object.keys(PAYMENT_LABELS).includes(payment)) {
      return NextResponse.json({ error: "Zahlungsart fehlt oder ist ungültig" }, { status: 400 });
    }
  } else {
    // Online-Bestellung: öffentlich, aber mit Regeln
    if (!customerName || !customerEmail || !pickupDate) {
      return NextResponse.json({ error: "Pflichtfelder fehlen" }, { status: 400 });
    }
    const when = new Date(String(pickupDate));
    if (isNaN(when.getTime()) || !isValidPickup(when)) {
      return NextResponse.json(
        { error: "Abholung nur Mo–Fr, 06:00–15:00." },
        { status: 400 },
      );
    }
    if (String(pickupDate).slice(0, 10) < earliestPickupDate()) {
      return NextResponse.json(
        { error: "Bitte mindestens einen Tag vorher bestellen." },
        { status: 400 },
      );
    }
    if (await isClosedDay(when)) {
      const next = await nextOpenDay(when);
      return NextResponse.json(
        {
          error: `An diesem Tag haben wir geschlossen. Nächster möglicher Abholtag: ${next ? fmtDate(next) : "-"}`,
        },
        { status: 400 },
      );
    }
  }

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Keine Positionen" }, { status: 400 });
  }

  // Preise aus der Datenbank ziehen (Snapshot) – nie Client-Preise trauen
  const ids = items.map((i: { productId: string }) => i.productId);
  const products = await prisma.product.findMany({ where: { id: { in: ids }, active: true } });
  const priceMap = new Map(products.map((p) => [p.id, p]));

  const orderItems: { productId: string; quantity: number; priceCents: number }[] = [];
  for (const i of items) {
    const p = priceMap.get(i.productId);
    const qty = Math.floor(Number(i.quantity));
    if (!p || !qty || qty <= 0) {
      return NextResponse.json({ error: "Ungueltige Position" }, { status: 400 });
    }
    orderItems.push({ productId: p.id, quantity: qty, priceCents: p.salePriceCents });
  }

  const created = await prisma.$transaction(async (tx) => {
    if (isCounter) {
      // Lager sofort abbuchen
      for (const i of orderItems) {
        const res = await tx.product.updateMany({
          where: { id: i.productId, stock: { gte: i.quantity } },
          data: { stock: { decrement: i.quantity } },
        });
        if (res.count === 0) {
          throw new Error("Nicht genuegend Lagerbestand");
        }
      }
    }
    return tx.pickupOrder.create({
      data: {
        customerName: String(customerName ?? "Theke"),
        customerEmail: String(customerEmail ?? ""),
        customerPhone: String(customerPhone ?? ""),
        pickupDate: isCounter ? new Date() : new Date(String(pickupDate)),
        status: isCounter ? "PICKED_UP" : "PLACED",
        channel: isCounter ? "COUNTER" : "WEB",
        paymentMethod: isCounter ? payment as PaymentMethod : null,
        paidAt: isCounter ? new Date() : null,
        notes: String(notes ?? ""),
        items: { create: orderItems },
      },
      include: { items: { include: { product: { select: { name: true } } } } },
    });
  }).catch((e) => {
    return { error: e instanceof Error ? e.message : "Fehler" };
  });

  if ("error" in created) {
    return NextResponse.json({ error: created.error }, { status: 400 });
  }
  if (!isCounter) {
    await mailOrderReceived(
      created.customerEmail,
      created.customerName,
      fmtDate(created.pickupDate),
      created.items.map((item) => ({ name: item.product.name, qty: item.quantity })),
    );
  }
  return NextResponse.json(created, { status: 201 });
}
