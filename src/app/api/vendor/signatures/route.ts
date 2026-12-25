// v12 – Signature-Gerichte des eigenen Stands (Betreiber): Liste + anlegen (max 3)
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

async function ownVendor() {
  const session = await auth();
  const u = session?.user as any;
  if (!u || (u.role !== "VENDOR" && u.role !== "ADMIN") || !u.vendorId) return null;
  return u.vendorId as string;
}

export async function GET() {
  const vendorId = await ownVendor();
  if (!vendorId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const list = await prisma.vendorSignature.findMany({ where: { vendorId }, orderBy: { sortOrder: "asc" } });
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const vendorId = await ownVendor();
  if (!vendorId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { title, description } = await req.json();
  if (!title?.trim()) return NextResponse.json({ error: "Titel fehlt" }, { status: 400 });
  const count = await prisma.vendorSignature.count({ where: { vendorId } });
  if (count >= 3) return NextResponse.json({ error: "Maximal 3 Signaturen" }, { status: 400 });
  const sig = await prisma.vendorSignature.create({
    data: { vendorId, title: title.trim().slice(0, 80), description: description?.trim().slice(0, 140) || null, sortOrder: count },
  });
  return NextResponse.json(sig);
}
