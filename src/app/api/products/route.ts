import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  if (session.user.role === "ADMIN") {
    const products = await prisma.product.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return NextResponse.json(products);
  }
  // STAFF/Mitarbeiterin: nur aktive Produkte (Theke)
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const { name, category, purchasePriceCents, salePriceCents, stock, unit, supplierId } = body;
  if (!name) return NextResponse.json({ error: "Name fehlt" }, { status: 400 });
  const product = await prisma.product.create({
    data: {
      name,
      category: category ?? "",
      purchasePriceCents: Number(purchasePriceCents ?? 0),
      salePriceCents: Number(salePriceCents ?? 0),
      stock: Number(stock ?? 0),
      unit: unit ?? "Stück",
      supplierId: supplierId || null,
    },
  });
  await prisma.activity.create({
    data: { action: "PRODUCT_CREATED", details: name },
  });
  return NextResponse.json(product, { status: 201 });
}
