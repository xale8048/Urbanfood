import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = String(body.name);
  if (body.type !== undefined) data.type = String(body.type);
  if (body.vendorId !== undefined) data.vendorId = body.vendorId || null;
  if (body.rentCents !== undefined) data.rentCents = Number(body.rentCents);
  if (body.active !== undefined) data.active = Boolean(body.active);
  const unit = await prisma.rentalUnit.update({ where: { id }, data });
  return NextResponse.json(unit);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  await prisma.rentalUnit.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
