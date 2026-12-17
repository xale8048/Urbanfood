import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  if (!body.name) return NextResponse.json({ error: "Name fehlt" }, { status: 400 });
  const vendor = await prisma.vendor.create({
    data: {
      name: body.name,
      cuisine: body.cuisine ?? "",
      description: body.description ?? "",
      specialties: body.specialties ?? "",
      email: body.email ?? "",
      companyName: body.companyName ?? null,
      contactPerson: body.contactPerson ?? null,
      address: body.address ?? null,
      phone: body.phone ?? null,
      billingEmail: body.billingEmail ?? null,
    },
  });
  return NextResponse.json(vendor, { status: 201 });
}
