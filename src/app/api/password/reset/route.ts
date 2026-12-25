// v12 – Passwort mit Token zurücksetzen: { token, password }
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { token, password } = await req.json();
  if (!token || !password || String(password).length < 8) {
    return NextResponse.json({ error: "Ungültige Anfrage (mind. 8 Zeichen)" }, { status: 400 });
  }
  const user = await prisma.user.findFirst({
    where: { passwordResetToken: String(token), passwordResetExpires: { gt: new Date() } },
  });
  if (!user) return NextResponse.json({ error: "Link ungültig oder abgelaufen" }, { status: 400 });

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(String(password), 10),
      passwordResetToken: null,
      passwordResetExpires: null,
    },
  });
  return NextResponse.json({ ok: true });
}
