import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import { userUpdateSchema, validationMessage } from "@/lib/validation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  const { id } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = userUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  if (id === admin.id && (!data.active || data.role !== "ADMIN")) {
    return NextResponse.json({ error: "Du kannst dein eigenes Admin-Konto nicht deaktivieren oder herabstufen." }, { status: 409 });
  }
  const vendorId = data.role === "VENDOR" ? data.vendorId : null;
  if (data.role === "VENDOR" && (!vendorId || !(await prisma.vendor.findFirst({ where: { id: vendorId, active: true } })))) {
    return NextResponse.json({ error: "Bitte einen aktiven Foodstand für den Betreiber wählen." }, { status: 400 });
  }
  try {
    const user = await prisma.user.update({
      where: { id },
      data: { role: data.role, vendorId, active: data.active, ...(data.password ? { passwordHash: await bcrypt.hash(data.password, 12) } : {}) },
      select: { id: true, email: true, role: true, vendorId: true, active: true },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Benutzer nicht gefunden" }, { status: 404 });
  }
}
