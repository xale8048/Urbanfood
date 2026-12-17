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
  const unit = await prisma.rentalUnit.create({
    data: {
      name: body.name,
      type: ["KUECHE", "PARKPLATZ", "LAGER", "KUEHLANLAGE", "FOODTRUCK"].includes(body.type) ? body.type : "KUECHE",
      vendorId: body.vendorId || null,
      rentCents: Number(body.rentCents ?? 0),
    },
  });
  return NextResponse.json(unit, { status: 201 });
}
