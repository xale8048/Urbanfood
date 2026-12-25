import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  const news = await prisma.newsPost.findMany({
    where: { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    take: 10,
  });
  return NextResponse.json(news);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const { title, body: text, pinned } = body;
  if (!title || !text) {
    return NextResponse.json({ error: "Titel und Text fehlen" }, { status: 400 });
  }
  const post = await prisma.newsPost.create({
    data: { title, body: text, pinned: Boolean(pinned) },
  });
  const count = await prisma.newsPost.count();
  if (count > 10) {
    const oldest = await prisma.newsPost.findMany({
      orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
      take: count - 10,
      select: { id: true },
    });
    await prisma.newsPost.deleteMany({ where: { id: { in: oldest.map((n) => n.id) } } });
  }
  await prisma.activity.create({ data: { action: "NEWS_PUBLISHED", details: title } });
  return NextResponse.json(post, { status: 201 });
}
