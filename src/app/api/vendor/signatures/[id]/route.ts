// v12 – Signature bearbeiten/löschen (nur eigener Stand)
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

async function ownVendor() {
  const session = await auth();
  const u = session?.user as any;
  if (!u || (u.role !== "VENDOR" && u.role !== "ADMIN") || !u.vendorId) return null;
  return u.vendorId as string;
}

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const vendorId = await ownVendor();
  if (!vendorId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const { title, description } = await req.json();
  const existing = await prisma.vendorSignature.findFirst({ where: { id, vendorId } });
  if (!existing) return NextResponse.json({ error: "nicht gefunden" }, { status: 404 });
  const sig = await prisma.vendorSignature.update({
    where: { id },
    data: {
      ...(title !== undefined ? { title: title.trim().slice(0, 80) } : {}),
      ...(description !== undefined ? { description: description?.trim().slice(0, 140) || null } : {}),
    },
  });
  return NextResponse.json(sig);
}

export async function DELETE(_: Request, { params }: Params) {
  const vendorId = await ownVendor();
  if (!vendorId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.vendorSignature.findFirst({ where: { id, vendorId } });
  if (!existing) return NextResponse.json({ error: "nicht gefunden" }, { status: 404 });
  await prisma.vendorSignature.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
