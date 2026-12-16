import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { documentsDir } from "@/lib/documents";
import fs from "fs";
import path from "path";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  const { id } = await params;

  const doc = await prisma.document.findUnique({
    where: { id },
    include: { vendors: { select: { vendorId: true } } },
  });
  if (!doc) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  const isAdmin = session.user.role === "ADMIN";
  const isRecipient =
    doc.audience === "ALL" ||
    doc.vendors.some((v) => v.vendorId === session.user.vendorId);
  if (!isAdmin && !isRecipient) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }

  const fullPath = path.join(documentsDir(), doc.filePath);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Datei fehlt auf dem Server" }, { status: 404 });
  }
  const buf = fs.readFileSync(fullPath);
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": 'attachment; filename="' + encodeURIComponent(doc.fileName) + '"',
    },
  });
}
