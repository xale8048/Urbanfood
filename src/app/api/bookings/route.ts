import { NextRequest, NextResponse } from "next/server";
import { currentDatabaseUser } from "@/lib/access";
import { prisma } from "@/lib/db";
import { notifyBookingCreated, publicStatusUrl } from "@/lib/booking-notifications";
import { allowBookingRequest } from "@/lib/rate-limit";
import { bookingRequestSchema, validationMessage } from "@/lib/validation";
import { bookingVendorInclude, vendorBookingWhere } from "@/lib/booking-vendors";

export async function GET() {
  const user = await currentDatabaseUser();
  if (!user) return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  const where = user.role === "VENDOR" ? vendorBookingWhere(user.vendorId ?? "") : user.role === "CUSTOMER" ? { customerEmail: user.email } : {};
  return NextResponse.json(await prisma.booking.findMany({ where, include: bookingVendorInclude, orderBy: { createdAt: "desc" } }));
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await allowBookingRequest(ip))) return NextResponse.json({ error: "Zu viele Anfragen. Bitte versuche es in 10 Minuten erneut." }, { status: 429 });
  let input: unknown;
  try { input = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = bookingRequestSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  if (data.website) return NextResponse.json({ ok: true }, { status: 201 });
  const eventDate = new Date(`${data.eventDate}T12:00:00`);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (eventDate < today) return NextResponse.json({ error: "Das Eventdatum darf nicht in der Vergangenheit liegen." }, { status: 400 });
  if (data.vendorId) {
    const vendor = await prisma.vendor.findFirst({ where: { id: data.vendorId, active: true } });
    if (!vendor) return NextResponse.json({ error: "Foodstand nicht gefunden" }, { status: 400 });
  }
  const booking = await prisma.booking.create({
    data: {
      customerName: data.customerName, customerEmail: data.customerEmail, eventDate,
      experience: data.experience, guests: data.guests, amountCents: data.amountCents,
      message: data.message, vendorId: data.vendorId || null,
      vendorAssignments: data.vendorId ? { create: { vendorId: data.vendorId, status: "REQUESTED" } } : undefined,
    },
    include: bookingVendorInclude,
  });
  await prisma.activity.create({ data: { action: "BOOKING_CREATED", details: `Öffentliche Anfrage von ${booking.customerName}`, bookingId: booking.id } });
  const mails = await notifyBookingCreated(booking);
  return NextResponse.json({ booking, publicUrl: publicStatusUrl(booking.publicToken), mailSent: mails.customerMail.delivered && mails.adminMail.delivered }, { status: 201 });
}
