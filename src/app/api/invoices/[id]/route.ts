import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// PATCH /api/invoices/[id]  { paid: boolean }
// Markiert eine Rechnung als bezahlt/offen. Admin only.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nur fuer Admins" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const invoice = await prisma.invoice.findUnique({ where: { id } });
  if (!invoice) {
    return NextResponse.json({ error: "Rechnung nicht gefunden" }, { status: 404 });
  }

  const updated = await prisma.invoice.update({
    where: { id },
    data: { paid: Boolean(body.paid) },
  });

  await prisma.activity.create({
    data: {
      action: "INVOICE_UPDATED",
      details: body.paid ? "Rechnung als bezahlt markiert" : "Rechnung als offen markiert",
      bookingId: invoice.bookingId,
    },
  });

  return NextResponse.json({ invoice: updated });
}
