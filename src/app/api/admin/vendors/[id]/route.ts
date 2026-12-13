import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import { validationMessage, vendorSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  const { id } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = vendorSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  try {
    return NextResponse.json(await prisma.vendor.update({ where: { id }, data: parsed.data }));
  } catch {
    return NextResponse.json({ error: "Foodstand nicht gefunden oder Name bereits vergeben" }, { status: 409 });
  }
}
