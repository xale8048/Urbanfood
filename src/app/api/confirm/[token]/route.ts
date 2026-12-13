import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { notifyBookingStatus } from "@/lib/booking-notifications";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({ where: { confirmToken: token }, include: { vendor: true } });
  if (!booking) return NextResponse.json({ error: "Link ungültig oder bereits verwendet" }, { status: 404 });
  if (booking.status !== "ASSIGNED") return NextResponse.json({ error: "Dieser Auftrag kann nicht bestätigt werden." }, { status: 409 });
  const updated = await prisma.booking.update({
    where: { id: booking.id }, data: { status: "CONFIRMED", confirmToken: null }, include: { vendor: true },
  });
  await prisma.activity.create({
    data: { action: "BOOKING_CONFIRMED", details: `Ausdrücklich per Bestätigungs-Link für ${booking.customerName}`, bookingId: booking.id },
  });
  await notifyBookingStatus(updated);
  return NextResponse.json({ ok: true });
}
