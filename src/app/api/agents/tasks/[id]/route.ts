import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { AgentTaskStatus } from "@prisma/client";

const ALLOWED = new Set(["QUEUED", "DRAFT", "APPROVED", "DONE", "DISMISSED"]);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const status = String(body.status ?? "") as AgentTaskStatus;
  if (!ALLOWED.has(status)) {
    return NextResponse.json({ error: "Ungültiger Status" }, { status: 400 });
  }
  const task = await prisma.agentTask.update({ where: { id }, data: { status } });
  await prisma.activity.create({
    data: {
      action: "AGENT_TASK_" + status,
      details: task.title,
    },
  });
  return NextResponse.json(task);
}
