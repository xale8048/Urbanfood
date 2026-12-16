import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { documentsDir } from "@/lib/documents";
import { sendMail, appUrl } from "@/lib/mail";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  if (session.user.role === "ADMIN") {
    const docs = await prisma.document.findMany({
      include: { vendors: { include: { vendor: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(docs);
  }
  const docs = await prisma.document.findMany({
    where: {
      OR: [
        { audience: "ALL" },
        { vendors: { some: { vendorId: session.user.vendorId ?? "" } } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(docs);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const title = String(form.get("title") ?? "").trim();
  const vendorIds = JSON.parse(String(form.get("vendorIds") ?? "[]")) as string[];
  if (!file || !title || vendorIds.length === 0) {
    return NextResponse.json({ error: "Datei, Titel und Empfaenger fehlen" }, { status: 400 });
  }
  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json({ error: "Datei zu gross (max. 15 MB)" }, { status: 400 });
  }

  const dir = documentsDir();
  fs.mkdirSync(dir, { recursive: true });
  const storedName = randomUUID() + path.extname(file.name).toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(dir, storedName), buf);

  const validUntil = String(form.get("validUntil") ?? "");
  const doc = await prisma.document.create({
    data: {
      title,
      category: String(form.get("category") ?? "SONSTIGES"),
      description: String(form.get("description") ?? ""),
      fileName: file.name,
      filePath: storedName,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      validUntil: validUntil ? new Date(validUntil) : null,
      requiresAck: form.get("requiresAck") === "1",
      audience: vendorIds.length === (await prisma.vendor.count({ where: { active: true } }))
        ? "ALL"
        : "SELECTED",
      vendors: { create: vendorIds.map((vendorId) => ({ vendorId })) },
    },
    include: { vendors: { include: { vendor: { select: { id: true, name: true, email: true } } } } },
  });

  // Empfaenger per E-Mail informieren
  for (const link of doc.vendors) {
    if (!link.vendor.email) continue;
    const ok = await sendMail({
      to: link.vendor.email,
      subject: "Neues Dokument von URBANFOOD: " + doc.title,
      text:
        "Hallo " + link.vendor.name + "\n\n" +
        "Es steht ein neues Dokument fuer dich bereit: " + doc.title +
        (doc.requiresAck ? "\nBitte lies es und quittiere es im Betreiber-Portal." : "") +
        "\n\nDirekt zum Portal: " + appUrl() + "/dashboard\n\n" +
        "Liebe Gruesse\nURBANFOOD",
    });
    if (ok) {
      await prisma.documentVendor.update({
        where: { id: link.id },
        data: { emailSentAt: new Date() },
      });
    }
  }

  await prisma.activity.create({
    data: { action: "DOCUMENT_UPLOADED", details: doc.title },
  });

  return NextResponse.json(
    {
      ...doc,
      recipients: doc.vendors.map((v) => ({
        vendorId: v.vendorId,
        name: v.vendor.name,
        acknowledgedAt: null,
        emailSentAt: v.emailSentAt ? v.emailSentAt.toLocaleDateString("de-CH") : null,
      })),
    },
    { status: 201 },
  );
}
