import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const suppliers = await prisma.supplier.findMany({ orderBy: { companyName: "asc" } });
  return NextResponse.json(suppliers);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  if (!body.companyName) {
    return NextResponse.json({ error: "Firma fehlt" }, { status: 400 });
  }
  if (body.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(body.email))) {
    return NextResponse.json({ error: "Ungültige E-Mail" }, { status: 400 });
  }
  const supplier = await prisma.supplier.create({
    data: {
      companyName: body.companyName,
      contactPerson: body.contactPerson ?? null,
      address: body.address ?? null,
      email: body.email ?? null,
      phone: body.phone ?? null,
      products: body.products ?? null,
      notes: body.notes ?? null,
    },
  });
  return NextResponse.json(supplier, { status: 201 });
}
