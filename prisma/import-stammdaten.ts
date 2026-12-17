// STAMMDATEN-IMPORT URBANFOOD – 8 echte Stände (18.12.2026)
// Läuft NACH dem normalen Seed (Demo-Stände müssen existieren).
// Ausführen: npx tsx prisma/import-stammdaten.ts
// Passwort für alle Betreiber-Logins: SEED_VENDOR_PASSWORD (Default vendor123 – ÄNDERN!)

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Alter Demo-Name -> echte Stammdaten
const STANDS = [
  {
    oldName: "Casa Nonna",
    newName: "Fox Pizza",
    cuisine: "Pizza & Italienisch",
    companyName: "Yannick Basil Marti",
    contactPerson: "Yannick Basil Marti",
    phone: "0764292222",
    email: "team@fox-cuisine.com",
    address: "Pflugstrasse 17, 8006 Zürich",
  },
  {
    oldName: "Smashwerk",
    newName: "AL's Smashburger",
    cuisine: "Smashburger",
    companyName: "Zeqiri's Food Stations Blerim Zeqiri",
    contactPerson: "Blerim Zeqiri",
    phone: null,
    email: "zeci_b@hotmail.com",
    address: "Hardstrasse 68c, 5430 Wettingen",
  },
  {
    oldName: "Karahi House",
    newName: "Zaiqa",
    cuisine: "Indisch & Pakistanisch",
    companyName: null,
    contactPerson: "Akmal Mohammad",
    phone: null,
    email: "akmaljasial@hotmail.com",
    address: "Am Glattbogen 133, 8050 Zürich",
  },
  {
    oldName: "Momo Bar",
    newName: "Tibet Kitchen",
    cuisine: "Momos & Himalaya",
    companyName: "Tibet Kitchen",
    contactPerson: null,
    phone: null,
    email: "tibetkitchenswiss@gmail.com",
    address: "Löwenstrasse 13, 8953 Dietikon",
  },
  {
    oldName: "Wokfire",
    newName: "Dolma",
    cuisine: "Asia Wok",
    companyName: "Dolma Burger Ngodu Lobsang Topgyal",
    contactPerson: "Ngodu Lobsang Topgyal",
    phone: null,
    email: "lobsangtopgyal1@gmail.com",
    address: "Badenerstrasse 56, 8952 Schlieren",
  },
  {
    oldName: "Elia",
    newName: "Zeus",
    cuisine: "Griechisch",
    companyName: "Gyros Zeus GmbH",
    contactPerson: null,
    phone: null,
    email: "info@gyroszeus.ch",
    address: "Badenerstrasse 731, 8048 Zürich",
  },
  {
    oldName: "Kiiro",
    newName: "HUM Kitchen",
    cuisine: "Japanisch",
    companyName: "HUM Kitchen GmbH",
    contactPerson: null,
    phone: "0763441709",
    email: "ledukhumkitchen@gmail.com",
    address: "Kirchgasse 14, 8302 Kloten",
  },
  {
    oldName: "Bangkok Bites",
    newName: "Luckys Thai Food",
    cuisine: "Thai",
    companyName: "Luckys Thai Food by Mühlestein GmbH",
    contactPerson: "Lakkhana Mühlestein",
    phone: null,
    email: "info@luckysthaifood.ch",
    address: "Maneggpromenade 151, 8041 Zürich",
  },
];

async function main() {
  const vendorHash = await bcrypt.hash(process.env.SEED_VENDOR_PASSWORD ?? "vendor123", 10);
  let updated = 0;

  // Alten Demo-Betreiber-Login entfernen
  await prisma.user.deleteMany({ where: { email: "betreiber@bangkokbites.ch" } });

  for (const s of STANDS) {
    const vendor = await prisma.vendor.findFirst({
      where: { OR: [{ name: s.oldName }, { name: s.newName }] },
    });
    if (!vendor) {
      console.warn("NICHT GEFUNDEN (Seed schon geändert?):", s.oldName);
      continue;
    }
    await prisma.vendor.update({
      where: { id: vendor.id },
      data: {
        name: s.newName,
        cuisine: s.cuisine,
        companyName: s.companyName,
        contactPerson: s.contactPerson,
        phone: s.phone,
        email: s.email,
        billingEmail: s.email,
        address: s.address,
      },
    });
    // Auch die verknüpfte Mietfläche erhält den echten Standnamen.
    await prisma.rentalUnit.updateMany({
      where: { vendorId: vendor.id, type: "KUECHE" },
      data: { name: s.newName + " – Küche & Stand" },
    });
    // Login für den Betreiber (E-Mail = öffentliche Mail des Stands)
    await prisma.user.upsert({
      where: { email: s.email },
      update: { passwordHash: vendorHash, role: "VENDOR", vendorId: vendor.id },
      create: { email: s.email, passwordHash: vendorHash, role: "VENDOR", vendorId: vendor.id },
    });
    updated++;
    console.log("OK:", s.oldName, "->", s.newName);
  }
  console.log("Fertig:", updated, "von", STANDS.length, "Ständen importiert.");
  console.log("ACHTUNG: Alle Betreiber haben das Start-Passwort SEED_VENDOR_PASSWORD – ÄNDERN!");
}

main().finally(() => prisma.$disconnect());
