import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyAdmin } from "@/lib/menu-notifications";
import { toMenuDTO } from "@/lib/menu";

// GET /api/menu
// VENDOR: eigene Angebote. ADMIN: alle (optional ?status=PENDING = wartende Entwuerfe).
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const role = session.user.role;
  if (role === "CUSTOMER") {
    return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  }

  let where = {};
  if (role === "VENDOR") {
    where = { vendorId: session.user.vendorId ?? "" };
  } else {
    const status = req.nextUrl.searchParams.get("status");
    if (status === "PENDING") {
      where = { draftName: { not: null } }; // Entwuerfe warten auf Freigabe
    } else if (status === "PUBLISHED" || status === "REJECTED") {
      where = { draftName: null, status };
    }
  }

  const items = await prisma.menuItem.findMany({
    where,
    include: { vendor: { select: { name: true } } },
    orderBy: [{ draftName: "desc" }, { name: "asc" }],
  });
  return NextResponse.json(items.map(toMenuDTO));
}

// POST /api/menu  { name, description?, category?, priceCents? }
// Nur VENDOR. Erstellt einen Entwurf (PENDING) – noch nicht live.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "VENDOR") {
    return NextResponse.json({ error: "Nur fuer Foodstand-Betreiber" }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Name fehlt" }, { status: 400 });
  }

  const item = await prisma.menuItem.create({
    data: {
      vendorId: session.user.vendorId!,
      // Live-Werte bleiben leer, bis der Admin freigibt
      draftName: name,
      draftDescription: String(body.description ?? ""),
      draftCategory: String(body.category ?? ""),
      draftPriceCents: Math.round(Number(body.priceCents ?? 0)),
    },
    include: { vendor: { select: { name: true } } },
  });

  const mail = await notifyAdmin(
    { name: item.draftName, priceCents: item.draftPriceCents },
    item.vendor.name
  );

  return NextResponse.json({ item: toMenuDTO(item), mailSent: mail.delivered }, { status: 201 });
}
