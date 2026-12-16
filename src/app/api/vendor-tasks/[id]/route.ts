import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "VENDOR") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const task = await prisma.vendorTask.findUnique({ where: { id } });
  if (!task || task.vendorId !== (session.user.vendorId ?? "")) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const updated = await prisma.vendorTask.update({
    where: { id },
    data: { status: "DONE", doneAt: new Date() },
  });
  return NextResponse.json(updated);
}
