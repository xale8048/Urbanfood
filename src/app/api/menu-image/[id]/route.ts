import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// Speichert Produktbild-URL und/oder Zutaten am eigenen Menü-Eintrag
// (VENDOR: nur eigene Einträge; ADMIN: alle)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user || !["VENDOR", "ADMIN"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  if (session.user.role === "VENDOR" && item.vendorId !== (session.user.vendorId ?? "")) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const data: Record<string, unknown> = {};
  if (body.url !== undefined) data.imagePath = String(body.url) || null;
  if (body.ingredients !== undefined) data.ingredients = String(body.ingredients).slice(0, 500);
  const updated = await prisma.menuItem.update({ where: { id }, data });
  return NextResponse.json(updated);
}
