import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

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
  const data: Record<string, unknown> = {};
  for (const k of ["name", "cuisine", "description", "specialties", "email",
    "companyName", "contactPerson", "address", "phone", "billingEmail"]) {
    if (body[k] !== undefined) data[k] = body[k] === "" || body[k] === null ? null : String(body[k]);
  }
  if (body.active !== undefined) data.active = Boolean(body.active);
  const vendor = await prisma.vendor.update({ where: { id }, data });
  return NextResponse.json(vendor);
}
