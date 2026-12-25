// v12 – „Passwort vergessen": { email } → Reset-Link per Mail (24h gültig)
import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { mailPasswordReset } from "@/lib/mails";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email } = await req.json();
  const user = await prisma.user.findUnique({ where: { email: String(email || "").toLowerCase().trim() } });
  // Immer gleiche Antwort (kein User-Enumeration)
  if (!user) return NextResponse.json({ ok: true });

  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordResetToken: token, passwordResetExpires: expires },
  });
  const base = process.env.APP_URL || process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;
  await mailPasswordReset(user.email, user.email, `${base}/passwort-reset?token=${token}`);
  return NextResponse.json({ ok: true });
}
