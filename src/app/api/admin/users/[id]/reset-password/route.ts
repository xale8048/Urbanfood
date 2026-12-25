// v12 – Admin setzt Passwort eines Benutzers neu → Zugangsdaten-Mail
import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mailNewCredentials } from "@/lib/mails";

export const dynamic = "force-dynamic";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return NextResponse.json({ error: "nicht gefunden" }, { status: 404 });

  const temp = crypto.randomBytes(12).toString("base64url");
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(temp, 10), passwordResetToken: null, passwordResetExpires: null },
  });
  await mailNewCredentials(user.email, user.email, user.email, temp);
  return NextResponse.json({ ok: true, email: user.email });
}
