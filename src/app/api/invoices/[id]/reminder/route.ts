import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendMail } from "@/lib/mail";

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

// POST /api/invoices/[id]/reminder
// Versendet eine Zahlungserinnerung an den Kunden. Admin only.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nur fuer Admins" }, { status: 403 });
  }

  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { booking: true },
  });
  if (!invoice) {
    return NextResponse.json({ error: "Rechnung nicht gefunden" }, { status: 404 });
  }
  if (invoice.paid) {
    return NextResponse.json({ error: "Rechnung ist bereits bezahlt" }, { status: 400 });
  }

  const text = [
    `Hallo ${invoice.booking.customerName}`,
    "",
    `Erinnerung an die offene Rechnung${invoice.bexioId ? " " + invoice.bexioId : ""}:`,
    "",
    `Anlass:  ${invoice.booking.eventDate.toLocaleDateString("de-CH")} (${invoice.booking.guests} Gaeste)`,
    `Betrag:  ${chf(invoice.amountCents)}`,
    "",
    "Wir bitten dich, den Betrag innert 10 Tagen zu ueberweisen.",
    "Bei Fragen antworte einfach auf diese E-Mail.",
    "",
    "Liebe Gruesse,",
    "Dein URBANFOOD-Team",
  ].join("\n");

  const mail = await sendMail({
    to: invoice.booking.customerEmail,
    subject: `Zahlungserinnerung: Rechnung${invoice.bexioId ? " " + invoice.bexioId : ""} ueber ${chf(invoice.amountCents)}`,
    text,
  });

  const updated = await prisma.invoice.update({
    where: { id },
    data: {
      reminderCount: { increment: 1 },
      remindedAt: new Date(),
    },
  });

  await prisma.activity.create({
    data: {
      action: "INVOICE_REMINDED",
      details: `Zahlungserinnerung ${updated.reminderCount}. Mal versendet`,
      bookingId: invoice.bookingId,
    },
  });

  return NextResponse.json({ invoice: updated, mailSent: mail.delivered });
}
