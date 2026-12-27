// v13 – Catering Event-Countdown: zwei Tage vor dem Anlass Kunde + Betreiber erinnern
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { dayOnly } from "@/lib/closures";
import { mailEventCountdownCustomer, mailEventCountdownVendor } from "@/lib/mails";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const s = req.headers.get("x-cron-secret");
  return !!(s && process.env.CRON_SECRET && s === process.env.CRON_SECRET);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const target = dayOnly(new Date());
  target.setUTCDate(target.getUTCDate() + 2);
  const after = new Date(target);
  after.setUTCDate(after.getUTCDate() + 1);

  const bookings = await prisma.booking.findMany({
    where: {
      eventDate: { gte: target, lt: after },
      status: { in: ["REQUESTED", "ASSIGNED", "CONFIRMED"] },
      OR: [{ remindedAt: null }, { vendorRemindedAt: null }],
    },
    include: { vendor: true },
  });

  const fmt = (d: Date) => d.toLocaleDateString("de-CH", {
    timeZone: "Europe/Zurich",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  let customerReminders = 0;
  let vendorReminders = 0;

  for (const b of bookings) {
    const data: { remindedAt?: Date; vendorRemindedAt?: Date } = {};

    if (!b.remindedAt) {
      const mail = await mailEventCountdownCustomer(b.customerEmail, b.customerName, fmt(b.eventDate));
      if (mail.ok) {
        data.remindedAt = new Date();
        customerReminders++;
      }
    }

    // Keine gemeinsame Markierung mit dem Kunden: Bei einem erneuten Lauf
    // kann ein spaeter zugewiesener Betreiber separat nachversendet werden.
    if (b.vendor?.email && !b.vendorRemindedAt) {
      const mail = await mailEventCountdownVendor(
        b.vendor.email,
        b.vendor.name,
        b.customerName,
        fmt(b.eventDate),
        b.guests,
        "-",
      );
      if (mail.ok) {
        data.vendorRemindedAt = new Date();
        vendorReminders++;
      }
    }

    if (Object.keys(data).length > 0) {
      await prisma.booking.update({ where: { id: b.id }, data });
    }
  }

  return NextResponse.json({
    matched: bookings.length,
    reminded: customerReminders + vendorReminders,
    customerReminders,
    vendorReminders,
  });
}
