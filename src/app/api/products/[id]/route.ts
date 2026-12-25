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
  if (body.name) data.name = String(body.name);
  if (body.category !== undefined) data.category = String(body.category);
  if (body.purchasePriceCents !== undefined)
    data.purchasePriceCents = Number(body.purchasePriceCents);
  if (body.salePriceCents !== undefined) data.salePriceCents = Number(body.salePriceCents);
  if (body.stock !== undefined) data.stock = Number(body.stock);
  if (body.unit !== undefined) data.unit = String(body.unit);
  if (body.active !== undefined) data.active = Boolean(body.active);
  if (body.supplierId !== undefined) data.supplierId = body.supplierId || null;
  const product = await prisma.product.update({ where: { id }, data });
  return NextResponse.json(product);
}
