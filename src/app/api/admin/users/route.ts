import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      vendor: { select: { name: true } },
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { email: "asc" }],
  });
  return NextResponse.json(users);
}
