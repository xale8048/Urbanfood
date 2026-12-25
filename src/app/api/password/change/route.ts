// v12 – eigenes Passwort ändern (eingeloggt): { current, next }
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { current, next } = await req.json();
  if (!next || String(next).length < 8) {
    return NextResponse.json({ error: "Neues Passwort mindestens 8 Zeichen" }, { status: 400 });
  }
  const user = await prisma.user.findUnique({ where: { id: u.id } });
  if (!user || !(await bcrypt.compare(String(current), user.passwordHash))) {
    return NextResponse.json({ error: "Aktuelles Passwort falsch" }, { status: 400 });
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(String(next), 10),
      passwordResetToken: null,
      passwordResetExpires: null,
    },
  });
  return NextResponse.json({ ok: true });
}
