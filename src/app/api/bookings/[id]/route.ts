import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isExperience } from "@/lib/experiences";

// PATCH /api/bookings/[id]
// ADMIN: alle Felder + Status. VENDOR: nur eigene Buchung bestaetigen.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) {
    return NextResponse.json({ error: "Buchung nicht gefunden" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  const isOwnVendor =
    session.user.role === "VENDOR" && booking.vendorId === session.user.vendorId;

  // Vendor darf nur eigene Buchungen von ASSIGNED -> CONFIRMED bestaetigen
  if (!isAdmin) {
    if (!isOwnVendor || body.status !== "CONFIRMED" || booking.status !== "ASSIGNED") {
      return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
    }
    const updated = await prisma.booking.update({
      where: { id },
      data: { status: "CONFIRMED", confirmToken: null },
    });
    await prisma.activity.create({
      data: { action: "BOOKING_CONFIRMED", details: "Betreiber hat bestaetigt", bookingId: id },
    });
    return NextResponse.json(updated);
  }

  const allowed: Record<string, unknown> = {};
  if (body.status !== undefined) allowed.status = body.status;
  if (body.vendorId !== undefined) allowed.vendorId = body.vendorId || null;
  if (body.guests !== undefined) allowed.guests = Number(body.guests);
  if (body.amountCents !== undefined) allowed.amountCents = Number(body.amountCents);
  if (body.eventDate !== undefined) allowed.eventDate = new Date(body.eventDate);
  if (body.customerName !== undefined) allowed.customerName = String(body.customerName);
  if (body.customerEmail !== undefined) allowed.customerEmail = String(body.customerEmail);
  if (body.message !== undefined) allowed.message = String(body.message);
  if (body.experience !== undefined && isExperience(body.experience)) {
    allowed.experience = body.experience;
  }

  const updated = await prisma.booking.update({ where: { id }, data: allowed });
  await prisma.activity.create({
    data: { action: "BOOKING_UPDATED", details: "Vom Admin bearbeitet", bookingId: id },
  });
  return NextResponse.json(updated);
}
