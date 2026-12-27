// v13 – „Zugang senden“: Vendor-User erstellen oder Passwort zurücksetzen
import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/mail";
import { mailWelcomeVendor } from "@/lib/mails";

export const dynamic = "force-dynamic";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const vendor = await prisma.vendor.findUnique({ where: { id } });
  if (!vendor) return NextResponse.json({ error: "Stand nicht gefunden" }, { status: 404 });
  const email = vendor.email.trim().toLowerCase();
  if (!email) return NextResponse.json({ error: "Stand hat keine E-Mail-Adresse" }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && ["ADMIN", "STAFF"].includes(existing.role)) {
    return NextResponse.json({ error: "Diese E-Mail gehört zu einem Admin- oder Staff-Konto" }, { status: 409 });
  }

  const temp = crypto.randomBytes(12).toString("base64url");
  const hash = await bcrypt.hash(temp, 10);
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash: hash, passwordResetToken: null, passwordResetExpires: null, role: "VENDOR", vendorId: id },
    });
  } else {
    await prisma.user.create({
      data: { email, passwordHash: hash, role: "VENDOR", vendorId: id },
    });
  }

  const mail = await mailWelcomeVendor(email, vendor.name, email, temp, `${appUrl()}/login`);
  if (!mail.ok) {
    return NextResponse.json({
      error: "Zugang wurde erstellt beziehungsweise zurückgesetzt, aber die E-Mail konnte nicht gesendet werden.",
      email,
      created: !existing,
      mailSent: false,
    }, { status: 502 });
  }

  return NextResponse.json({ ok: true, email, created: !existing, mailSent: true });
}
