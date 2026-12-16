import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const projects = await prisma.project.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const { name, type, budgetCents, startDate, endDate, description } = body;
  if (!name) {
    return NextResponse.json({ error: "Name fehlt" }, { status: 400 });
  }
  const project = await prisma.project.create({
    data: {
      name,
      type: ["LOCATION", "EVENT", "CAMPAIGN", "OTHER"].includes(type) ? type : "OTHER",
      budgetCents: Number(budgetCents ?? 0),
      startDate: startDate ? new Date(String(startDate)) : null,
      endDate: endDate ? new Date(String(endDate)) : null,
      description: description ?? "",
    },
  });
  await prisma.activity.create({
    data: { action: "PROJECT_CREATED", details: project.name },
  });
  return NextResponse.json(project, { status: 201 });
}
