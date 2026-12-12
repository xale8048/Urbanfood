import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendMail, appUrl } from "@/lib/mail";

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

// POST /api/bookings/[id]/assign  { vendorId }
// Weist einen Foodstand zu, generiert Bestaetigungs-Token und
// leitet die Anfrage per E-Mail an den Betreiber weiter.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nur fuer Admins" }, { status: 403 });
  }

  const { id } = await params;
  const { vendorId } = await req.json();

  const booking = await prisma.booking.findUnique({ where: { id } });
  const vendor = await prisma.vendor.findUnique({ where: { id: String(vendorId ?? "") } });

  if (!booking || !vendor || !vendor.active) {
    return NextResponse.json({ error: "Buchung oder Foodstand nicht gefunden" }, { status: 404 });
  }
  if (!vendor.email) {
    return NextResponse.json({ error: "Foodstand hat keine E-Mail-Adresse hinterlegt" }, { status: 400 });
  }

  const confirmToken = randomBytes(24).toString("hex");
  const confirmUrl = `${appUrl()}/bestaetigen/${confirmToken}`;

  const updated = await prisma.booking.update({
    where: { id },
    data: { vendorId: vendor.id, status: "ASSIGNED", confirmToken },
  });

  await prisma.activity.create({
    data: {
      action: "BOOKING_ASSIGNED",
      details: `An ${vendor.name} weitergeleitet`,
      bookingId: id,
    },
  });

  const text = [
    `Hallo ${vendor.name}`,
    "",
    "Neuer Catering-Auftrag fuer euren Foodstand:",
    "",
    `Kunde:    ${booking.customerName}`,
    `Datum:    ${booking.eventDate.toLocaleDateString("de-CH")}`,
    `Gaeste:   ${booking.guests}`,
    `Betrag:   ${chf(booking.amountCents)}`,
    booking.message ? `Nachricht: ${booking.message}` : "",
    "",
    `Bitte bestaetigt den Auftrag innert 48h ueber diesen Link:`,
    confirmUrl,
    "",
    "Liebe Gruesse,",
    "Dein URBANFOOD-System",
  ].filter((l) => l !== null).join("\n");

  const mail = await sendMail({
    to: vendor.email,
    subject: `Neuer Catering-Auftrag: ${booking.customerName}, ${booking.eventDate.toLocaleDateString("de-CH")}`,
    text,
  });

  return NextResponse.json({ booking: updated, confirmUrl, mailSent: mail.delivered });
}
