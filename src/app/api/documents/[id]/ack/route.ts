import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "VENDOR") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const vendorId = session.user.vendorId ?? "";

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  const allowed =
    doc.audience === "ALL" ||
    (await prisma.documentVendor.findFirst({ where: { documentId: id, vendorId } }));
  if (!allowed) return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });

  await prisma.documentVendor.updateMany({
    where: { documentId: id, vendorId },
    data: { acknowledgedAt: new Date() },
  });
  // Fuer audience ALL ohne expliziten Link: Link anlegen
  if (doc.audience === "ALL") {
    await prisma.documentVendor.upsert({
      where: { documentId_vendorId: { documentId: id, vendorId } },
      update: { acknowledgedAt: new Date() },
      create: { documentId: id, vendorId, acknowledgedAt: new Date() },
    });
  }
  return NextResponse.json({ ok: true });
}
