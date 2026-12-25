// v12 – Lagerbestand korrigieren (nur STAFF/ADMIN): { productId, stock }
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const session = await auth();
  const u = session?.user as any;
  if (!u || !["ADMIN", "STAFF"].includes(u.role)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { productId, stock } = await req.json();
  const value = Number(stock);
  if (!productId || !Number.isInteger(value) || value < 0) {
    return NextResponse.json({ error: "ungültige Werte" }, { status: 400 });
  }
  await prisma.product.update({ where: { id: productId }, data: { stock: value } });
  return NextResponse.json({ ok: true, productId, stock: value });
}
