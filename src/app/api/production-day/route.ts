import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayRangeZurich } from "@/lib/coffee";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const dateISO = String(body.date ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    return NextResponse.json({ error: "Ungültiges Datum" }, { status: 400 });
  }
  const { start } = dayRangeZurich(dateISO);
  const name = session.user.name ?? session.user.email ?? "Staff";
  const day = await prisma.productionDay.upsert({
    where: { date: start },
    update: { confirmedAt: new Date(), confirmedBy: name },
    create: { date: start, confirmedAt: new Date(), confirmedBy: name },
  });
  return NextResponse.json(day);
}
