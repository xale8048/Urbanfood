import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAndSendInvoice } from "@/lib/bexio";

// POST /api/bookings/[id]/invoice
// Erstellt fuer eine abgeschlossene Buchung eine Rechnung (lokal + via Bexio)
// und versendet sie an den Kunden. Admin only.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nur fuer Admins" }, { status: 403 });
  }

  const { id } = await params;
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) {
    return NextResponse.json({ error: "Buchung nicht gefunden" }, { status: 404 });
  }
  if (booking.status !== "COMPLETED") {
    return NextResponse.json({ error: "Nur abgeschlossene Buchungen können verrechnet werden" }, { status: 409 });
  }

  const text =
    `Catering ${booking.customerName}, ${booking.eventDate.toLocaleDateString("de-CH")}, ` +
    `${booking.guests} Gaeste`;

  const bexio = await createAndSendInvoice({
    customerName: booking.customerName,
    customerEmail: booking.customerEmail,
    amountCents: booking.amountCents,
    text,
  });

  if (!bexio.ok) {
    return NextResponse.json({ error: bexio.message }, { status: 502 });
  }

  const invoice = await prisma.invoice.upsert({
    where: { bookingId: id },
    update: {
      amountCents: booking.amountCents,
      bexioId: bexio.simulated ? undefined : bexio.bexioId,
      sentAt: bexio.simulated ? undefined : new Date(),
    },
    create: {
      bookingId: id,
      amountCents: booking.amountCents,
      sharePercent: 30,
      bexioId: bexio.simulated ? null : bexio.bexioId ?? null,
      sentAt: bexio.simulated ? null : new Date(),
    },
  });

  await prisma.activity.create({
    data: {
      action: "INVOICE_CREATED",
      details: bexio.simulated
        ? "Rechnung (Simulation) erstellt"
        : `Rechnung ${bexio.bexioId} via Bexio versendet`,
      bookingId: id,
    },
  });

  return NextResponse.json({ invoice, bexio });
}
