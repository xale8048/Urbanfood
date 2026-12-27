// v13a – Einzelnen Zusatzstand bearbeiten/entfernen
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string; extraId: string }> };

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN" ? session : null;
}

export async function PATCH(req: Request, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id, extraId } = await params;
  const { amount } = await req.json();
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0) {
    return NextResponse.json({ error: "Ungültiger Betrag" }, { status: 400 });
  }

  const existing = await prisma.bookingExtra.findFirst({ where: { id: extraId, bookingId: id } });
  if (!existing) return NextResponse.json({ error: "Zusatzstand nicht gefunden" }, { status: 404 });

  const extra = await prisma.bookingExtra.update({
    where: { id: extraId },
    data: { amountCents: Math.round(value * 100) },
    include: { vendor: { select: { id: true, name: true } } },
  });
  return NextResponse.json(extra);
}

export async function DELETE(_: Request, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id, extraId } = await params;
  const existing = await prisma.bookingExtra.findFirst({ where: { id: extraId, bookingId: id } });
  if (!existing) return NextResponse.json({ error: "Zusatzstand nicht gefunden" }, { status: 404 });
  await prisma.bookingExtra.delete({ where: { id: extraId } });
  return NextResponse.json({ deleted: true });
}
