import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".webp": "image/webp",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  // Pfad-Traversal verhindern
  const safe = path.basename(name);
  if (safe !== name) {
    return NextResponse.json({ error: "Ungueltig" }, { status: 400 });
  }
  const dir = path.join(process.cwd(), "storage", "uploads");
  const full = path.join(dir, safe);
  if (!fs.existsSync(full)) {
    return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  }
  const buf = fs.readFileSync(full);
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": MIME[path.extname(full).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
