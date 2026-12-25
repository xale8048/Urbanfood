// v12 – „Für morgen“: aktueller Bestand und bestätigte Bestellmengen
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";
import { isClosedDay } from "@/lib/closures";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const u = session?.user as any;
  if (!u || !["ADMIN", "STAFF"].includes(u.role)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const dateISO = zurichToday(1);
  const { start, end } = dayRangeZurich(dateISO);
  const [closed, orders, products] = await Promise.all([
    isClosedDay(start),
    prisma.pickupOrder.findMany({
      where: {
        pickupDate: { gte: start, lt: end },
        channel: "WEB",
        status: { in: ["CONFIRMED", "PREPARING", "READY"] },
      },
      include: { items: true },
    }),
    prisma.product.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const ordered = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      ordered.set(item.productId, (ordered.get(item.productId) || 0) + item.quantity);
    }
  }

  return NextResponse.json({
    date: start,
    closed,
    rows: products.map((p) => ({
      id: p.id,
      name: p.name,
      stock: p.stock,
      ordered: ordered.get(p.id) || 0,
      expected: p.stock + (ordered.get(p.id) || 0),
    })),
  });
}
