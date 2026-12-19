import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendMail, appUrl } from "@/lib/mail";
import { dayRangeZurich, zurichToday } from "@/lib/coffee";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }

  const dateISO = zurichToday(1); // morgen
  const { start, end } = dayRangeZurich(dateISO);
  const pretty = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(start);

  const orders = await prisma.pickupOrder.findMany({
    where: { pickupDate: { gte: start, lt: end }, status: { notIn: ["CANCELLED"] } },
    include: { items: { include: { product: { select: { name: true } } } } },
  });
  const confirmed = orders.filter((o) => o.status !== "PLACED");
  const open = orders.length - confirmed.length;

  if (orders.length === 0) {
    return NextResponse.json({ sent: false, reason: "Keine Bestellungen fuer " + dateISO });
  }

  const agg = new Map<string, number>();
  for (const o of confirmed) {
    for (const i of o.items) {
      agg.set(i.product.name, (agg.get(i.product.name) ?? 0) + i.quantity);
    }
  }

  const lines = [...agg.entries()].map(([name, qty]) => "  - " + qty + " x " + name).join("\n");
  const text =
    "Produktionsbestellung URBANFOOD & Coffee fuer " + pretty + "\n\n" +
    "Bestaetigte Bestellungen: " + confirmed.length + "\n" +
    (lines ? "Gesamtmengen:\n" + lines + "\n" : "") +
    (open > 0
      ? "\nACHTUNG: " + open + " Bestellung(en) noch NICHT vom Admin bestaetigt – in dieser Mail NICHT enthalten.\n"
      : "") +
    "\nAlle Details: " + appUrl() + "/dashboard\n\nURBANFOOD";

  const suppliers = await prisma.supplier.findMany({ where: { email: { not: "" } } });
  const recipients = suppliers
    .map((s) => s.email)
    .filter((email): email is string => Boolean(email));
  const adminCopy = process.env.MAIL_FROM?.match(/<(.+)>/)?.[1]
    ?? process.env.MAIL_FROM
    ?? "info@urbanfoodnet.ch";
  recipients.push(adminCopy);

  let sent = 0;
  for (const to of recipients) {
    const { delivered } = await sendMail({ to, subject: "Produktionsbestellung " + pretty + " – URBANFOOD", text });
    if (delivered) sent++;
  }

  if (sent > 0) {
    await prisma.productionDay.upsert({
      where: { date: start },
      update: { emailedAt: new Date() },
      create: { date: start, emailedAt: new Date() },
    });
  }

  return NextResponse.json({ sent, attempted: recipients.length, date: dateISO, confirmed: confirmed.length, open });
}
