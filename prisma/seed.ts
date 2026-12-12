import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const vendors = [
  { name: "Bangkok Bites", cuisine: "Thai Streetfood", description: "Pad Thai, Som Tam und Currys frisch vom Wok." },
  { name: "La Taverna Mexicana", cuisine: "Mexikanisch", description: "Tacos, Burritos und Quesadillas mit hausgemachten Salsas." },
  { name: "Pasta Nonna", cuisine: "Italienisch", description: "Frische Pasta und Pinsa nach Familienrezept." },
  { name: "Seoul Kitchen", cuisine: "Koreanisch", description: "Korean Fried Chicken, Bibimbap und Mandu." },
  { name: "Levante", cuisine: "Orientalisch", description: "Falafel, Shawarma und Mezze-Platten." },
  { name: "Burgerwerk", cuisine: "Burger & Fries", description: "Smash Burger, Loaded Fries und Milkshakes." },
  { name: "Sushi Go", cuisine: "Japanisch", description: "Sushi-Boxen, Poke Bowls und Gyoza." },
  { name: "Veggie Vibes", cuisine: "Pflanzlich", description: "Vegane Bowls, Wraps und Desserts." },
];

async function main() {
  for (const v of vendors) {
    await prisma.vendor.upsert({ where: { name: v.name }, update: {}, create: v });
  }
  const all = await prisma.vendor.findMany();

  await prisma.booking.create({
    data: {
      customerName: "Beispiel AG",
      customerEmail: "events@beispiel.ch",
      eventDate: new Date(Date.now() + 14 * 86400000),
      guests: 80,
      amountCents: 240000, // CHF 2400.00
      message: "Firmenanlass, Abendverpflegung für 80 Personen.",
      vendorId: all[0].id,
      status: "CONFIRMED",
    },
  });

  await prisma.booking.create({
    data: {
      customerName: "Familie Brunner",
      customerEmail: "brunner@example.ch",
      eventDate: new Date(Date.now() + 21 * 86400000),
      guests: 45,
      amountCents: 135000,
      message: "Geburtstag im Garten, Fingerfood gewünscht.",
      vendorId: all[5].id,
      status: "ASSIGNED",
    },
  });

  await prisma.booking.create({
    data: {
      customerName: "Stadt Zürich, Amt für Sport",
      customerEmail: "sport@stadtzh.ch",
      eventDate: new Date(Date.now() + 30 * 86400000),
      guests: 150,
      amountCents: 0, // Offerte noch ausstehend
      message: "Stadtfest, noch kein Budget fixiert.",
    },
  });

  // Benutzer fuer Phase 2 (Login mit Rollen)
  // ACHTUNG: Nur fuer die Entwicklung – Passworte vor Produktivbetrieb aendern!
  const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? "admin123", 10);
  await prisma.user.upsert({
    where: { email: "jimmy@urbanfood.ch" },
    update: { passwordHash: adminHash, role: "ADMIN" },
    create: { email: "jimmy@urbanfood.ch", passwordHash: adminHash, role: "ADMIN" },
  });

  // Demo-Vendor-Login fuer den ersten Foodstand
  const vendorHash = await bcrypt.hash(process.env.SEED_VENDOR_PASSWORD ?? "vendor123", 10);
  await prisma.user.upsert({
    where: { email: "betreiber@bangkokbites.ch" },
    update: { passwordHash: vendorHash, role: "VENDOR", vendorId: all[0].id },
    create: {
      email: "betreiber@bangkokbites.ch",
      passwordHash: vendorHash,
      role: "VENDOR",
      vendorId: all[0].id,
    },
  });

  // E-Mail-Adressen der Beispiel-Betreiber hinterlegen (fuer Weiterleitung)
  await prisma.vendor.update({
    where: { id: all[0].id },
    data: { email: "betreiber@bangkokbites.ch" },
  });

  console.log("Seed fertig:", all.length, "Foodstaende, 2 Benutzer angelegt.");
  console.log("Admin: jimmy@urbanfood.ch / admin123 (oder SEED_ADMIN_PASSWORD)");
  console.log("Vendor: betreiber@bangkokbites.ch / vendor123 (oder SEED_VENDOR_PASSWORD)");
}

main().finally(() => prisma.$disconnect());
