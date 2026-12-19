import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX = 5 * 1024 * 1024;

function uploadsDir(): string {
  return path.join(process.cwd(), "storage", "uploads");
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["VENDOR", "ADMIN"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file || file.size === 0) {
    return NextResponse.json({ error: "Keine Datei" }, { status: 400 });
  }
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json({ error: "Nur JPG, PNG oder WEBP" }, { status: 400 });
  }
  if (file.size > MAX) {
    return NextResponse.json({ error: "Max. 5 MB" }, { status: 400 });
  }
  const dir = uploadsDir();
  fs.mkdirSync(dir, { recursive: true });
  const ext = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" }[file.type as string];
  const name = randomUUID() + ext;
  fs.writeFileSync(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: "/api/files/" + name, name }, { status: 201 });
}
