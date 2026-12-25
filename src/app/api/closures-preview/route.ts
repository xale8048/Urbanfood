// v12 – Vorschau: welche Bestellungen wären im Zeitraum betroffen?
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayOnly, fmtDate } from "@/lib/closures";
import { dayRangeZurich } from "@/lib/coffee";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { from, to } = await req.json();
  if (!from || !to) return NextResponse.json({ affected: [] });
  const fromD = dayOnly(String(from));
  const toD = dayOnly(String(to));
  if (toD < fromD) {
    return NextResponse.json({ error: "Ende vor Start", affected: [] }, { status: 400 });
  }

  const { start } = dayRangeZurich(String(from).slice(0, 10));
  const { end } = dayRangeZurich(String(to).slice(0, 10));
  const affected = await prisma.pickupOrder.findMany({
    where: {
      pickupDate: { gte: start, lt: end },
      channel: "WEB",
      status: { in: ["PLACED", "CONFIRMED", "PREPARING", "READY"] },
    },
    select: {
      id: true,
      customerName: true,
      customerEmail: true,
      pickupDate: true,
      status: true,
    },
    orderBy: { pickupDate: "asc" },
  });
  return NextResponse.json({
    affected: affected.map((o) => ({
      id: o.id,
      name: o.customerName,
      email: o.customerEmail,
      dateLabel: fmtDate(o.pickupDate),
      status: o.status,
    })),
  });
}
