import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import { sendMail, appUrl } from "@/lib/mail";
import { notifyBookingStatus } from "@/lib/booking-notifications";
import { experienceLabel } from "@/lib/experiences";

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  const { id } = await params;
  let body: { vendorId?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const vendorId = typeof body.vendorId === "string" ? body.vendorId : "";
  const [booking, vendor] = await Promise.all([prisma.booking.findUnique({ where: { id } }), prisma.vendor.findFirst({ where: { id: vendorId, active: true } })]);
  if (!booking || !vendor) return NextResponse.json({ error: "Buchung oder aktiver Foodstand nicht gefunden" }, { status: 404 });
  if (!["REQUESTED", "ASSIGNED"].includes(booking.status)) return NextResponse.json({ error: "Nur angefragte oder zugewiesene Buchungen können neu zugewiesen werden." }, { status: 409 });
  const confirmToken = randomBytes(24).toString("hex");
  const confirmUrl = `${appUrl()}/bestaetigen/${confirmToken}`;
  const updated = await prisma.booking.update({ where: { id }, data: { vendorId: vendor.id, status: "ASSIGNED", confirmToken }, include: { vendor: true } });
  await prisma.activity.create({ data: { action: "BOOKING_ASSIGNED", details: `An ${vendor.name} weitergeleitet · Admin: ${admin.email}`, bookingId: id } });
  let mailSent: boolean | null = null;
  if (vendor.email) {
    const mail = await sendMail({
      to: vendor.email, subject: `Catering-Auftrag: ${booking.customerName}, ${booking.eventDate.toLocaleDateString("de-CH")}`,
      text: [
        `Hallo ${vendor.name}`, "", "Catering-Auftrag für euren Foodstand:", "", `Kunde: ${booking.customerName}`,
        `Anlass: ${experienceLabel(booking.experience)}`, `Datum: ${booking.eventDate.toLocaleDateString("de-CH")}`,
        `Gäste: ${booking.guests}`, `Betrag: ${chf(booking.amountCents)}`, booking.message ? `Nachricht: ${booking.message}` : "", "",
        "Bitte öffne den Link und bestätige den Auftrag ausdrücklich:", confirmUrl, "", "Dein URBANFOOD-System",
      ].join("\n"),
    });
    mailSent = mail.delivered;
  }
  await notifyBookingStatus(updated);
  return NextResponse.json({ booking: updated, confirmUrl, mailSent });
}
