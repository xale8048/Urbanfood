import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const tasks = await prisma.agentTask.findMany({
    include: { agent: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const { title, agentId, priority, details } = body;
  if (!title || !agentId) {
    return NextResponse.json({ error: "Titel und Agent fehlen" }, { status: 400 });
  }
  const task = await prisma.agentTask.create({
    data: {
      title,
      agentId,
      priority: ["LOW", "NORMAL", "HIGH"].includes(priority) ? priority : "NORMAL",
      details: details ?? "",
    },
  });
  return NextResponse.json(task, { status: 201 });
}
