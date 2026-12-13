import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/access";
import { assignBookingVendors } from "@/lib/booking-assignment";
import { notifyBookingStatus } from "@/lib/booking-notifications";
import { bookingVendorIds, bookingVendorInclude, hasVendorAccess } from "@/lib/booking-vendors";
import { prisma } from "@/lib/db";
import { bookingAdminSchema, STATUS_TRANSITIONS, validationMessage } from "@/lib/validation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  const { id } = await params;
  const booking = await prisma.booking.findUnique({ where: { id }, include: bookingVendorInclude });
  if (!booking) return NextResponse.json({ error: "Buchung nicht gefunden" }, { status: 404 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }

  if (user.role === "VENDOR") {
    const assignment = booking.vendorAssignments.find((item) => item.vendorId === user.vendorId);
    if (!hasVendorAccess(booking, user.vendorId) || booking.status !== "ASSIGNED" || typeof body !== "object" || body === null || Object.keys(body).length !== 1 || (body as { status?: string }).status !== "CONFIRMED") {
      return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
    }
    if (assignment && assignment.status !== "ASSIGNED") {
      return NextResponse.json({ error: "Dieser Foodstand hat bereits bestätigt." }, { status: 409 });
    }
    const updated = await prisma.$transaction(async (tx) => {
      if (assignment) {
        await tx.bookingVendor.update({
          where: { id: assignment.id },
          data: { status: "CONFIRMED", confirmToken: null, confirmedAt: new Date() },
        });
      }
      const assignments = await tx.bookingVendor.findMany({ where: { bookingId: id } });
      const allConfirmed = assignments.length === 0 || assignments.every((item) => item.status === "CONFIRMED");
      return tx.booking.update({
        where: { id },
        data: {
          status: allConfirmed ? "CONFIRMED" : "ASSIGNED",
          confirmToken: booking.vendorId === user.vendorId || allConfirmed ? null : booking.confirmToken,
        },
        include: bookingVendorInclude,
      });
    });
    await prisma.activity.create({ data: { action: "BOOKING_CONFIRMED", details: `Bestätigt durch ${user.email}`, bookingId: id } });
    if (updated.status === "CONFIRMED") await notifyBookingStatus(updated);
    return NextResponse.json(updated);
  }

  const parsed = bookingAdminSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  if (!STATUS_TRANSITIONS[booking.status]?.includes(data.status)) {
    return NextResponse.json({ error: `Statuswechsel von ${booking.status} zu ${data.status} ist nicht erlaubt.` }, { status: 409 });
  }
  if (data.status === "ASSIGNED" && data.vendorIds.length === 0) {
    return NextResponse.json({ error: "Eine zugewiesene Buchung benötigt mindestens einen Foodstand" }, { status: 400 });
  }
  const foundVendors = data.vendorIds.length ? await prisma.vendor.findMany({ where: { id: { in: data.vendorIds }, active: true } }) : [];
  if (foundVendors.length !== data.vendorIds.length) {
    return NextResponse.json({ error: "Mindestens ein aktiver Foodstand wurde nicht gefunden" }, { status: 400 });
  }
  const vendors = data.vendorIds.map((vendorId) => foundVendors.find((vendor) => vendor.id === vendorId)!);
  const oldVendorIds = bookingVendorIds(booking);
  const vendorsChanged = oldVendorIds.join(",") !== data.vendorIds.join(",");
  const changed = [
    booking.customerName !== data.customerName && "Kundenname",
    booking.customerCompany !== data.customerCompany && "Firma",
    booking.customerEmail !== data.customerEmail && "Kunden-E-Mail",
    booking.customerPhone !== data.customerPhone && "Telefon",
    booking.billingAddress !== data.billingAddress && "Rechnungsadresse",
    booking.eventAddress !== data.eventAddress && "Veranstaltungsort",
    booking.eventDate.toISOString().slice(0, 10) !== data.eventDate && "Eventdatum",
    booking.experience !== data.experience && "Anlass",
    booking.guests !== data.guests && "Gästezahl", booking.amountCents !== data.amountCents && "Betrag",
    booking.message !== data.message && "Nachricht", booking.internalNotes !== data.internalNotes && "Interne Notizen",
    vendorsChanged && "Foodstände",
    booking.status !== data.status && `Status: ${booking.status} → ${data.status}`,
  ].filter(Boolean).join(", ") || "Gespeichert ohne inhaltliche Änderung";
  const baseData = {
    customerName: data.customerName, customerCompany: data.customerCompany,
    customerEmail: data.customerEmail, customerPhone: data.customerPhone,
    billingAddress: data.billingAddress, eventAddress: data.eventAddress,
    eventDate: new Date(`${data.eventDate}T12:00:00`), experience: data.experience,
    guests: data.guests, amountCents: data.amountCents, message: data.message,
    internalNotes: data.internalNotes, status: data.status,
  };

  if (booking.status === "ASSIGNED" && data.status === "ASSIGNED" && vendorsChanged) {
    const updatedBase = await prisma.booking.update({ where: { id }, data: baseData });
    await prisma.activity.create({ data: { action: "BOOKING_UPDATED", details: `${changed} · Admin: ${user.email}`, bookingId: id } });
    const result = await assignBookingVendors(updatedBase, vendors, user.email);
    return NextResponse.json({ ...result.booking, mailSent: result.mailSent });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (vendorsChanged) {
      await tx.bookingVendor.deleteMany({ where: { bookingId: id } });
      if (vendors.length) await tx.bookingVendor.createMany({
        data: vendors.map((vendor) => ({ bookingId: id, vendorId: vendor.id, status: data.status })),
      });
    } else if (["CONFIRMED", "CANCELLED"].includes(data.status)) {
      await tx.bookingVendor.updateMany({
        where: { bookingId: id },
        data: { status: data.status, confirmToken: null, confirmedAt: data.status === "CONFIRMED" ? new Date() : null },
      });
    }
    return tx.booking.update({
      where: { id },
      data: {
        ...baseData, vendorId: vendors[0]?.id ?? null,
        confirmToken: data.status === "ASSIGNED" ? booking.confirmToken : null,
      },
      include: bookingVendorInclude,
    });
  });
  await prisma.activity.create({ data: { action: "BOOKING_UPDATED", details: `${changed} · Admin: ${user.email}`, bookingId: id } });
  if (booking.status !== updated.status) await notifyBookingStatus(updated);
  return NextResponse.json(updated);
}
