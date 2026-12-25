// v12 – 06:00 Uhr: Wareneingang – bestellte Mengen einmalig ins Lager buchen
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const s = req.headers.get("x-cron-secret");
  return !!(s && process.env.CRON_SECRET && s === process.env.CRON_SECRET);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const dateISO = zurichToday();
  const { start, end } = dayRangeZurich(dateISO);

  const result = await prisma.$transaction(async (tx) => {
    const day = await tx.productionDay.findFirst({
      where: {
        date: { gte: start, lt: end },
        confirmedAt: { not: null },
        emailedAt: { not: null },
        deliveredAt: null,
      },
    });
    if (!day) return null;

    // Atomare Sperre gegen parallele Cron-Aufrufe; ein Rollback macht sie rückgängig.
    const claim = await tx.productionDay.updateMany({
      where: { id: day.id, deliveredAt: null },
      data: { deliveredAt: new Date() },
    });
    if (claim.count === 0) return null;

    const orders = await tx.pickupOrder.findMany({
      where: {
        pickupDate: { gte: start, lt: end },
        channel: "WEB",
        status: { in: ["CONFIRMED", "PREPARING", "READY", "PICKED_UP"] },
      },
      include: { items: true },
    });
    const perProduct = new Map<string, number>();
    for (const order of orders) {
      for (const item of order.items) {
        perProduct.set(
          item.productId,
          (perProduct.get(item.productId) || 0) + item.quantity,
        );
      }
    }
    for (const [productId, quantity] of perProduct) {
      await tx.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
    return perProduct;
  });

  if (!result) {
    return NextResponse.json({ updated: 0, note: "kein offener Wareneingang" });
  }
  return NextResponse.json({
    date: dateISO,
    updated: result.size,
    quantities: Object.fromEntries(result),
  });
}
