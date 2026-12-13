import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import { userCreateSchema, validationMessage } from "@/lib/validation";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  const users = await prisma.user.findMany({
    select: { id: true, email: true, role: true, vendorId: true, active: true, createdAt: true }, orderBy: { email: "asc" },
  });
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = userCreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  const vendorId = data.role === "VENDOR" ? data.vendorId : null;
  if (data.role === "VENDOR" && (!vendorId || !(await prisma.vendor.findFirst({ where: { id: vendorId, active: true } })))) {
    return NextResponse.json({ error: "Bitte einen aktiven Foodstand für den Betreiber wählen." }, { status: 400 });
  }
  try {
    const user = await prisma.user.create({
      data: { email: data.email, passwordHash: await bcrypt.hash(data.password, 12), role: data.role, vendorId, active: data.active },
      select: { id: true, email: true, role: true, vendorId: true, active: true },
    });
    return NextResponse.json(user, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Benutzer konnte nicht erstellt werden. Ist die E-Mail bereits vergeben?" }, { status: 409 });
  }
}
