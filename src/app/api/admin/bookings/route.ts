import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/access";
import { notifyBookingCreated, publicStatusUrl } from "@/lib/booking-notifications";
import { bookingVendorInclude } from "@/lib/booking-vendors";
import { prisma } from "@/lib/db";
import { bookingAdminSchema, validationMessage } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  let input: unknown;
  try { input = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = bookingAdminSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  if (data.status !== "REQUESTED") {
    return NextResponse.json({ error: "Neue manuelle Buchungen müssen mit dem Status Angefragt erstellt werden" }, { status: 400 });
  }
  const eventDate = new Date(`${data.eventDate}T12:00:00`);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (eventDate < today) return NextResponse.json({ error: "Das Eventdatum darf nicht in der Vergangenheit liegen." }, { status: 400 });
  const vendors = data.vendorIds.length ? await prisma.vendor.findMany({ where: { id: { in: data.vendorIds }, active: true } }) : [];
  if (vendors.length !== data.vendorIds.length) {
    return NextResponse.json({ error: "Mindestens ein aktiver Foodstand wurde nicht gefunden" }, { status: 400 });
  }
  const booking = await prisma.booking.create({
    data: {
      customerName: data.customerName, customerCompany: data.customerCompany,
      customerEmail: data.customerEmail, customerPhone: data.customerPhone,
      billingAddress: data.billingAddress, eventAddress: data.eventAddress,
      eventDate, experience: data.experience, guests: data.guests,
      amountCents: data.amountCents, message: data.message, internalNotes: data.internalNotes,
      source: "MANUAL", vendorId: data.vendorIds[0] ?? null,
      vendorAssignments: data.vendorIds.length ? {
        create: data.vendorIds.map((vendorId) => ({ vendorId, status: "REQUESTED" })),
      } : undefined,
    },
    include: bookingVendorInclude,
  });
  await prisma.activity.create({
    data: { action: "BOOKING_CREATED", details: `Manuelle Buchung erfasst durch ${admin.email}`, bookingId: booking.id },
  });
  const mails = await notifyBookingCreated(booking);
  return NextResponse.json({
    booking, publicUrl: publicStatusUrl(booking.publicToken),
    customerMailSent: mails.customerMail.delivered,
    adminMailSent: mails.adminMail.delivered,
  }, { status: 201 });
}
