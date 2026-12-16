import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "VENDOR") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const tasks = await prisma.vendorTask.findMany({
    where: { vendorId: session.user.vendorId ?? "" },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 20,
  });
  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const { vendorId, title, details, dueDate } = body;
  if (!vendorId || !title) {
    return NextResponse.json({ error: "Stand und Titel fehlen" }, { status: 400 });
  }
  const task = await prisma.vendorTask.create({
    data: {
      vendorId,
      title,
      details: details ?? "",
      dueDate: dueDate ? new Date(String(dueDate)) : null,
    },
  });
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  await prisma.activity.create({
    data: { action: "VENDOR_TASK_ASSIGNED", details: title + " → " + (vendor?.name ?? "") },
  });
  return NextResponse.json(task, { status: 201 });
}
