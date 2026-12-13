import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isExperience } from "@/lib/experiences";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  // Rollenbasierter Filter: VENDOR nur eigene Buchungen, CUSTOMER nur eigene E-Mail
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

  const booking = await prisma.booking.create({
    data: {
      customerName,
      customerEmail,
      eventDate: new Date(eventDate),
      guests: Number(guests),
      amountCents: Number(amountCents ?? 0),
      experience: isExperience(body.experience) ? body.experience : "EVENT",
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

  return NextResponse.json(booking, { status: 201 });
}
