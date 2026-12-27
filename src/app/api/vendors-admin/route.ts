import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/mail";
import { mailWelcomeVendor } from "@/lib/mails";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  if (!body.name) return NextResponse.json({ error: "Name fehlt" }, { status: 400 });

  const email = String(body.email ?? "").trim().toLowerCase();
  const createAccount = body.createAccount === true;
  if (createAccount && !email) {
    return NextResponse.json({ error: "Für den Dashboard-Zugang ist eine E-Mail-Adresse erforderlich" }, { status: 400 });
  }
  const existing = createAccount ? await prisma.user.findUnique({ where: { email } }) : null;
  if (existing && ["ADMIN", "STAFF"].includes(existing.role)) {
    return NextResponse.json({ error: "Diese E-Mail gehört zu einem Admin- oder Staff-Konto" }, { status: 409 });
  }

  const vendor = await prisma.vendor.create({
    data: {
      name: body.name,
      cuisine: body.cuisine ?? "",
      description: body.description ?? "",
      specialties: body.specialties ?? "",
      email,
      companyName: body.companyName ?? null,
      contactPerson: body.contactPerson ?? null,
      address: body.address ?? null,
      phone: body.phone ?? null,
      billingEmail: body.billingEmail ?? null,
    },
  });

  let accessMailSent: boolean | undefined;
  if (createAccount) {
    const temp = crypto.randomBytes(12).toString("base64url");
    const passwordHash = await bcrypt.hash(temp, 10);
    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: "VENDOR", vendorId: vendor.id, passwordHash, passwordResetToken: null, passwordResetExpires: null },
      });
    } else {
      await prisma.user.create({
        data: { email, role: "VENDOR", vendorId: vendor.id, passwordHash },
      });
    }
    const mail = await mailWelcomeVendor(email, vendor.name, email, temp, `${appUrl()}/login`);
    accessMailSent = mail.ok;
  }

  return NextResponse.json({
    ...vendor,
    ...(accessMailSent === undefined ? {} : { accessMailSent }),
  }, { status: 201 });
}
