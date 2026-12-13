import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import { validationMessage, vendorSchema } from "@/lib/validation";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  return NextResponse.json(await prisma.vendor.findMany({ orderBy: { name: "asc" } }));
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = vendorSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  try {
    const vendor = await prisma.vendor.create({ data: parsed.data });
    return NextResponse.json(vendor, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Foodstand konnte nicht erstellt werden. Ist der Name bereits vergeben?" }, { status: 409 });
  }
}
