import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const delta = Number(body.delta ?? 0);
  if (!delta) return NextResponse.json({ error: "Menge fehlt" }, { status: 400 });

  const product = await prisma.product.update({
    where: { id },
    data: { stock: { increment: delta } },
  });
  await prisma.activity.create({
    data: {
      action: delta > 0 ? "STOCK_IN" : "STOCK_OUT",
      details: (body.reason ?? "Korrektur") + ": " + product.name + " (" + delta + ")",
    },
  });
  return NextResponse.json(product);
}
