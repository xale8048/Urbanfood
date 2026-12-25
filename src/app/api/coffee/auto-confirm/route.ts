// v12 – 15:30 Uhr: noch offene Bestellungen für morgen automatisch bestätigen
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";
import { fmtDate } from "@/lib/closures";
import { mailAutoConfirmed, mailOrderConfirmed } from "@/lib/mails";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const s = req.headers.get("x-cron-secret");
  return !!(s && process.env.CRON_SECRET && s === process.env.CRON_SECRET);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const dateISO = zurichToday(1);
  const { start, end } = dayRangeZurich(dateISO);
  const open = await prisma.pickupOrder.findMany({
    where: {
      pickupDate: { gte: start, lt: end },
      status: "PLACED",
      channel: "WEB",
    },
    orderBy: { placedAt: "asc" },
  });

  for (const order of open) {
    // Vorbestellungen sind Produktionsplanung: kein Lagerabzug hier.
    await prisma.pickupOrder.update({
      where: { id: order.id },
      data: { status: "CONFIRMED", autoConfirmed: true },
    });
    await mailOrderConfirmed(
      order.customerEmail,
      order.customerName,
      fmtDate(order.pickupDate),
    );
  }

  if (open.length > 0) {
    await mailAutoConfirmed(open.map((o) => ({
      id: o.id,
      name: o.customerName,
      email: o.customerEmail,
    })));
  }

  return NextResponse.json({
    date: dateISO,
    autoConfirmed: open.length,
    ids: open.map((o) => o.id),
  });
}
