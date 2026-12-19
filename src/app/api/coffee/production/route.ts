import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayRangeZurich, zurichToday, DayProductionDTO } from "@/lib/coffee";

export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }

  const days: DayProductionDTO[] = [];
  for (let i = 1; i <= 7; i++) {
    const dateISO = zurichToday(i);
    const { start, end } = dayRangeZurich(dateISO);
    const [orders, prodDay] = await Promise.all([
      prisma.pickupOrder.findMany({
        where: { pickupDate: { gte: start, lt: end }, status: { notIn: ["CANCELLED"] } },
        include: { items: { include: { product: { select: { name: true } } } } },
        orderBy: { pickupDate: "asc" },
      }),
      prisma.productionDay.findUnique({ where: { date: start } }),
    ]);
    const agg = new Map<string, number>();
    for (const o of orders) {
      for (const item of o.items) {
        agg.set(item.product.name, (agg.get(item.product.name) ?? 0) + item.quantity);
      }
    }
    days.push({
      date: dateISO,
      label: new Intl.DateTimeFormat("de-CH", {
        timeZone: "Europe/Zurich", weekday: "short", day: "2-digit", month: "2-digit",
      }).format(start),
      totalOrders: orders.length,
      openOrders: orders.filter((o) => o.status === "PLACED").length,
      confirmed: Boolean(prodDay?.confirmedAt),
      confirmedAt: prodDay?.confirmedAt ? prodDay.confirmedAt.toLocaleString("de-CH") : null,
      confirmedBy: prodDay?.confirmedBy ?? "",
      emailedAt: prodDay?.emailedAt ? prodDay.emailedAt.toLocaleString("de-CH") : null,
      items: [...agg.entries()].map(([productName, quantity]) => ({ productName, quantity })),
    });
  }
  return NextResponse.json(days);
}
