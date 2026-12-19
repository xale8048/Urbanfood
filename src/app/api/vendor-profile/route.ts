import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

const MAX = 140;

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "VENDOR") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const description = String(body.description ?? "").trim();

  if (description.length > MAX) {
    return NextResponse.json(
      { error: "Maximal " + MAX + " Zeichen erlaubt (aktuell: " + description.length + ")" },
      { status: 400 },
    );
  }

  const vendor = await prisma.vendor.update({
    where: { id: session.user.vendorId ?? "" },
    data: { description },
  });
  return NextResponse.json(vendor);
}
