// v13a – Weitere Stände & Preise pro Buchung (Admin): Liste + hinzufügen
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN" ? session : null;
}

export async function GET(_: Request, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const extras = await prisma.bookingExtra.findMany({
    where: { bookingId: id },
    include: { vendor: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(extras);
}

export async function POST(req: Request, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const { vendorId, amount } = await req.json();
  const value = Number(amount);
  if (!vendorId || !Number.isFinite(value) || value < 0) {
    return NextResponse.json({ error: "Stand und gültiger Betrag erforderlich" }, { status: 400 });
  }
  const booking = await prisma.booking.findUnique({ where: { id } });
  const vendor = await prisma.vendor.findUnique({ where: { id: String(vendorId) } });
  if (!booking || !vendor) return NextResponse.json({ error: "Buchung oder Stand nicht gefunden" }, { status: 404 });
  if (!vendor.active) return NextResponse.json({ error: "Stand ist nicht aktiv" }, { status: 400 });
  if (booking.vendorId === vendor.id) {
    return NextResponse.json({ error: "Dieser Stand ist bereits als Hauptstand zugewiesen" }, { status: 409 });
  }

  const extra = await prisma.bookingExtra.create({
    data: { bookingId: id, vendorId: vendor.id, amountCents: Math.round(value * 100) },
    include: { vendor: { select: { id: true, name: true } } },
  });
  return NextResponse.json(extra, { status: 201 });
}
