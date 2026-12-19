import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["VENDOR", "ADMIN"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const body = await req.json();
  const vendorId = session.user.role === "ADMIN"
    ? String(body.vendorId ?? "")
    : (session.user.vendorId ?? "");
  if (!vendorId) return NextResponse.json({ error: "Kein Stand" }, { status: 400 });
  const vendor = await prisma.vendor.update({
    where: { id: vendorId },
    data: { logoPath: String(body.url ?? "") || null },
  });
  return NextResponse.json(vendor);
}
