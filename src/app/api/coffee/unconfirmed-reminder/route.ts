// v12 – 15:00 Uhr: Erinnerung an Admin bei unbestätigten Bestellungen für morgen
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";
import { fmtDate } from "@/lib/closures";
import { mailUnconfirmedReminder } from "@/lib/mails";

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

  if (open.length > 0) {
    await mailUnconfirmedReminder(open.map((o) => ({
      id: o.id,
      name: o.customerName,
      email: o.customerEmail,
      dateLabel: fmtDate(o.pickupDate),
    })));
  }

  return NextResponse.json({ date: dateISO, open: open.length });
}
