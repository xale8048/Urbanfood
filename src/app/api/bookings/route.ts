import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isExperience, OCCASIONS } from "@/lib/experiences";
import { mailCateringAdmin, mailCateringReceived } from "@/lib/mails";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  let where = {};
  if (session.user.role === "VENDOR") {
    where = { vendorId: session.user.vendorId ?? "" };
  } else if (session.user.role === "CUSTOMER") {
    where = { customerEmail: session.user.email ?? "" };
  }

  const bookings = await prisma.booking.findMany({
    where,
    include: { vendor: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(bookings);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { customerName, customerEmail, eventDate, guests, amountCents, message, vendorId } = body;

  if (!customerName || !customerEmail || !eventDate || !guests) {
    return NextResponse.json({ error: "Pflichtfelder fehlen" }, { status: 400 });
  }

  // Anlässe: nur bekannte Werte, kommagetrennt speichern
  const valid: Set<string> = new Set(OCCASIONS.map((o) => o.value));
  const occasions = Array.isArray(body.occasions)
    ? body.occasions.filter((o: unknown) => valid.has(String(o))).join(",")
    : "";

  const booking = await prisma.booking.create({
    data: {
      customerName,
      customerEmail,
      eventDate: new Date(eventDate),
      guests: Number(guests),
      amountCents: Number(amountCents ?? 0),
      experience: isExperience(body.experience) ? body.experience : "EVENT",
      occasions,
      message: message ?? "",
      vendorId: vendorId || null,
    },
  });

  await prisma.activity.create({
    data: {
      action: "BOOKING_CREATED",
      details: "Buchung " + booking.id + " von " + customerName,
      bookingId: booking.id,
    },
  });

  const dateLabel = booking.eventDate.toLocaleDateString("de-CH", {
    timeZone: "Europe/Zurich",
  });
  await mailCateringReceived(booking.customerEmail, booking.customerName, dateLabel);
  await mailCateringAdmin({
    name: booking.customerName,
    email: booking.customerEmail,
    phone: "-",
    guests: booking.guests,
    date: dateLabel,
    location: "-",
    message: booking.message || "-",
  });

  return NextResponse.json(booking, { status: 201 });
}
