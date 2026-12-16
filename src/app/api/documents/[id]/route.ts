import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { documentsDir } from "@/lib/documents";
import fs from "fs";
import path from "path";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ ok: true });
  await prisma.document.delete({ where: { id } });
  const fullPath = path.join(documentsDir(), doc.filePath);
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  return NextResponse.json({ ok: true });
}
