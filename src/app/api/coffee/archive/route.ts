import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";

export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  // Letzte 10 Tage (ab vorgestern rueckwaerts)
  const today = zurichToday(0);
  const { start } = dayRangeZurich(today);
  const orders = await prisma.pickupOrder.findMany({
    where: {
      status: { in: ["PICKED_UP", "CANCELLED"] },
      placedAt: { gte: new Date(start.getTime() - 9 * 86400000) },
    },
    include: { items: { include: { product: { select: { name: true } } } } },
    orderBy: { placedAt: "desc" },
    take: 200,
  });
  return NextResponse.json(orders);
}
