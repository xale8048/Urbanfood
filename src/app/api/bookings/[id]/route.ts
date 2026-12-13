import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/access";
import { notifyBookingStatus } from "@/lib/booking-notifications";
import { prisma } from "@/lib/db";
import { bookingAdminSchema, STATUS_TRANSITIONS, validationMessage } from "@/lib/validation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  const { id } = await params;
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return NextResponse.json({ error: "Buchung nicht gefunden" }, { status: 404 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  if (user.role === "VENDOR") {
    if (booking.vendorId !== user.vendorId || booking.status !== "ASSIGNED" || typeof body !== "object" || body === null || Object.keys(body).length !== 1 || (body as { status?: string }).status !== "CONFIRMED") {
      return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
    }
    const updated = await prisma.booking.update({ where: { id }, data: { status: "CONFIRMED", confirmToken: null }, include: { vendor: true } });
    await prisma.activity.create({ data: { action: "BOOKING_CONFIRMED", details: `Bestätigt durch ${user.email}`, bookingId: id } });
    await notifyBookingStatus(updated);
    return NextResponse.json(updated);
  }
  const parsed = bookingAdminSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  if (!STATUS_TRANSITIONS[booking.status]?.includes(data.status)) return NextResponse.json({ error: `Statuswechsel von ${booking.status} zu ${data.status} ist nicht erlaubt.` }, { status: 409 });
  const changed = [
    booking.customerName !== data.customerName && "Kundenname", booking.customerEmail !== data.customerEmail && "Kunden-E-Mail",
    booking.eventDate.toISOString().slice(0, 10) !== data.eventDate && "Eventdatum", booking.experience !== data.experience && "Anlass",
    booking.guests !== data.guests && "Gästezahl", booking.amountCents !== data.amountCents && "Betrag",
    booking.message !== data.message && "Nachricht", booking.internalNotes !== data.internalNotes && "Interne Notizen",
    booking.status !== data.status && `Status: ${booking.status} → ${data.status}`,
  ].filter(Boolean).join(", ") || "Gespeichert ohne inhaltliche Änderung";
  const updated = await prisma.booking.update({
    where: { id },
    data: { customerName: data.customerName, customerEmail: data.customerEmail, eventDate: new Date(`${data.eventDate}T12:00:00`), experience: data.experience, guests: data.guests, amountCents: data.amountCents, message: data.message, internalNotes: data.internalNotes, status: data.status, confirmToken: data.status === "ASSIGNED" ? booking.confirmToken : null },
    include: { vendor: true },
  });
  await prisma.activity.create({ data: { action: "BOOKING_UPDATED", details: `${changed} · Admin: ${user.email}`, bookingId: id } });
  if (booking.status !== updated.status) await notifyBookingStatus(updated);
  return NextResponse.json(updated);
}
