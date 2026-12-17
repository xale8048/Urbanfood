import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Die 8 echten URBANFOOD-Stände (Phase 5: echtes Stand-Branding).
// Bangkok Bites bleibt an Index 0, weil Login/Beispielbuchungen darauf zeigen.
const vendors = [
  {
    name: "Bangkok Bites",
    cuisine: "Thai",
    description: "Authentisches Thai Streetfood – frisch vom Wok, feurig und aromatisch.",
    specialties: "Pad Thai, Som Tam, Rotes Curry",
    email: "betreiber@bangkokbites.ch",
  },
  {
    name: "Casa Nonna",
    cuisine: "Italienisch",
    description: "La dolce vita auf dem Teller – nach Familienrezepten, mit Liebe gemacht.",
    specialties: "Pinsa, frische Pasta, Tiramisù",
  },
  {
    name: "Elia",
    cuisine: "Griechisch",
    description: "Mittelmeer-Feeling mit Olivenöl, Zitrone und Oregano – wie an der Taverne.",
    specialties: "Gyros, Souvlaki, Mezze-Platte",
  },
  {
    name: "Karahi House",
    cuisine: "Indisch & Pakistanisch",
    description: "Feurige Currys und duftender Reis – gewürzt wie in Lahore und Delhi.",
    specialties: "Chicken Karahi, Biryani, Naan",
  },
  {
    name: "Kiiro",
    cuisine: "Japanisch",
    description: "Präzision und Leichtigkeit – Sushi, Ramen und mehr, ästhetisch serviert.",
    specialties: "Sushi-Boxen, Ramen, Gyoza",
  },
  {
    name: "Momo Bar",
    cuisine: "Himalaya",
    description: "Zarte Teigtaschen und würzige Chutneys – Streetfood aus dem Himalaya.",
    specialties: "Gedämpfte Momos, Frittierte Momos, Chutneys",
  },
  {
    name: "Smashwerk",
    cuisine: "Smashburger",
    description: "Knusprige Smashes auf dem Plancha-Grill – schlicht, ehrlich, extrem gut.",
    specialties: "Double Smash, Loaded Fries, Milkshakes",
  },
  {
    name: "Wokfire",
    cuisine: "Asia Wok",
    description: "Feuer, Rauch und scharfe Kessel – asiatisches Wok-Handwerk in Aktion.",
    specialties: "Wok-Gerichte, Poke Bowls, Kimchi Fries",
  },
];

const agents = [
  {
    key: "kompass",
    name: 'Agent "Kompass"',
    focus: "Betrieb · intern",
    duties:
      "Buchungen überwachen,Finanzen prüfen (Mahnungs-Vorschläge, Bexio-Abgleich),Betreiber koordinieren (Menü-Freigaben, Verfügbarkeiten),Projekte & Aufgaben pflegen,Wochenbericht erstellen",
  },
  {
    key: "flame",
    name: 'Agent "Flame"',
    focus: "Kunden & Marketing · extern",
    duties:
      "Anfragen beantworten (Standardfragen),Offerten entwerfen,Social-Media-Posts vorbereiten,Google-Unternehmensprofil pflegen,Bewertungen beantworten (Entwurf)",
  },
];

const demoTasks: {
  agentKey: string;
  title: string;
  details: string;
  draft?: string;
  priority: "LOW" | "NORMAL" | "HIGH";
  status: "QUEUED" | "DRAFT" | "APPROVED" | "DONE" | "DISMISSED";
}[] = [
  {
    agentKey: "kompass",
    title: "Wochenbericht KW 51 erstellen",
    details: "Umsatz, Buchungen, aktive Deals und Auffälligkeiten der Woche zusammenfassen.",
    priority: "NORMAL",
    status: "QUEUED",
  },
  {
    agentKey: "kompass",
    title: "Mahnung für überfällige Rechnung prüfen",
    details: "Rechnung INV-1043 ist seit 30 Tagen offen – Mahnungs-Entwurf prüfen lassen.",
    draft:
      "Betreff: Zahlungserinnerung Rechnung INV-1043\n\nSehr geehrte Damen und Herren\n\nBei der Prüfung unserer Buchhaltung haben wir festgestellt, dass die oben genannte Rechnung noch aussteht...",
    priority: "HIGH",
    status: "DRAFT",
  },
  {
    agentKey: "flame",
    title: "Google-Unternehmensprofil aktualisieren",
    details:
      "Öffnungszeiten, Fotos und Beschreibung von URBANFOOD im Google-Profil aktualisieren – erste richtige Aufgabe für Flame.",
    priority: "HIGH",
    status: "QUEUED",
  },
  {
    agentKey: "flame",
    title: "Post-Entwurf: Candlelight-Dinner im Februar",
    details: "Instagram-Post für das Candlelight-Erlebnis rund um Valentinstag vorbereiten.",
    draft:
      "Rosenblätter, Kerzenschein, 5 Gänge – und du musst nicht mal das Haus verlassen. Unser Candlelight-Dinner bringt das Restaurant zu euch nach Hause. 💛",
    priority: "NORMAL",
    status: "DRAFT",
  },
];

const demoProjects: {
  name: string;
  type: "LOCATION" | "EVENT" | "CAMPAIGN" | "OTHER";
  status: "IDEA" | "PLANNING" | "ACTIVE" | "DONE";
  description: string;
  budgetCents: number;
  startDate: Date | null;
  endDate: Date | null;
}[] = [
  {
    name: "Standort Zürich West",
    type: "LOCATION",
    status: "ACTIVE",
    description: "Zweiter URBANFOOD-Foodcourt – Standortsuche und Mietverhandlungen.",
    budgetCents: 50000000,
    startDate: new Date(Date.now() - 30 * 86400000),
    endDate: null,
  },
  {
    name: "Website live schalten",
    type: "OTHER",
    status: "PLANNING",
    description: "Hosting-Entscheid finalisieren (Hostpoint Cloud Server), DNS umstellen, Go-Live.",
    budgetCents: 500000,
    startDate: null,
    endDate: null,
  },
  {
    name: "Weihnachts-Gutscheine",
    type: "CAMPAIGN",
    status: "IDEA",
    description: "Erlebnis-Gutscheine als Weihnachtsgeschenk verkaufbar machen.",
    budgetCents: 0,
    startDate: null,
    endDate: null,
  },
];

async function main() {
  // Stände anlegen bzw. aktualisieren
  for (const v of vendors) {
    await prisma.vendor.upsert({
      where: { name: v.name },
      update: {
        cuisine: v.cuisine,
        description: v.description,
        specialties: v.specialties,
        email: v.email ?? "",
        active: true,
      },
      create: v,
    });
  }

  // Alte Beispiel-Stände (aus Phase 1) deaktivieren, damit nur die 8 echten
  // auf der Website erscheinen. Buchungen auf alten Ständen bleiben erhalten.
  const newNames = vendors.map((v) => v.name);
  await prisma.vendor.updateMany({
    where: { name: { notIn: newNames } },
    data: { active: false },
  });

  const all = await prisma.vendor.findMany({ where: { active: true } });

  await prisma.booking.create({
    data: {
      customerName: "Beispiel AG",
      customerEmail: "events@beispiel.ch",
      eventDate: new Date(Date.now() + 14 * 86400000),
      guests: 80,
      amountCents: 240000,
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

  // Phase 5: Agenten anlegen
  for (const a of agents) {
    await prisma.agent.upsert({
      where: { key: a.key },
      update: { name: a.name, focus: a.focus, duties: a.duties },
      create: a,
    });
  }
  const agentByKey = new Map((await prisma.agent.findMany()).map((a) => [a.key, a.id]));

  // Phase 5: Demo-Aufgaben (bei mehrfachem Seed nicht duplizieren)
  for (const t of demoTasks) {
    const existing = await prisma.agentTask.findFirst({ where: { title: t.title } });
    if (existing) continue;
    const { agentKey, ...taskData } = t;
    await prisma.agentTask.create({
      data: { ...taskData, agentId: agentByKey.get(agentKey)! },
    });
  }

  // Phase 5: Beispiel-Projekte
  for (const p of demoProjects) {
    const existing = await prisma.project.findFirst({ where: { name: p.name } });
    if (existing) continue;
    await prisma.project.create({ data: p });
  }

  // Benutzer für Login mit Rollen
  // ACHTUNG: Nur für die Entwicklung – Passworte vor Produktivbetrieb ändern!
  const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? "admin123", 10);
  await prisma.user.upsert({
    where: { email: "jimmy@urbanfood.ch" },
    update: { passwordHash: adminHash, role: "ADMIN" },
    create: { email: "jimmy@urbanfood.ch", passwordHash: adminHash, role: "ADMIN" },
  });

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

  // Phase 6: Willkommens-News fuer das Betreiber-Portal
  await prisma.newsPost.upsert({
    where: { id: "seed-welcome-news" },
    update: {},
    create: {
      id: "seed-welcome-news",
      title: "Willkommen im Betreiber-Portal",
      body: "Hier findet ihr künftig eure Verträge, Mitteilungen und Aufgaben. Bei Fragen: jimmy@urbanfood.ch",
      pinned: true,
    },
  });

  // Phase 7: URBANFOOD & Coffee – Beispiel-Produkte (EK/VK von Jimmy anpassen)
  const coffeeProducts = [
    { name: "Gipfeli", category: "Backwaren", purchasePriceCents: 60, salePriceCents: 180, stock: 50 },
    { name: "Zimtschnecke", category: "Backwaren", purchasePriceCents: 110, salePriceCents: 320, stock: 30 },
    { name: "Salami Sandwich", category: "Sandwiches", purchasePriceCents: 250, salePriceCents: 650, stock: 20 },
    { name: "Caffè Latte", category: "Kaffee & Getränke", purchasePriceCents: 90, salePriceCents: 480, stock: 100 },
    { name: "Traubenschorle 5dl", category: "Traubenschorle", purchasePriceCents: 120, salePriceCents: 450, stock: 40 },
  ];
  for (const p of coffeeProducts) {
    await prisma.product.upsert({
      where: { id: "seed-" + p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      update: {},
      create: { ...p, id: "seed-" + p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
    });
  }

  // Phase 7: Mitarbeiterin (Rolle STAFF)
  const staffHash = await bcrypt.hash(process.env.SEED_STAFF_PASSWORD ?? "staff123", 10);
  await prisma.user.upsert({
    where: { email: "mitarbeiterin@urbanfood.ch" },
    update: { passwordHash: staffHash, role: "STAFF" },
    create: { email: "mitarbeiterin@urbanfood.ch", passwordHash: staffHash, role: "STAFF" },
  });

  // Phase 10a: Mietflächen (Jimmy trägt die echten Mieten ein)
  const rentalUnits: { name: string; type: string; vendorName?: string }[] = [
    ...vendors.map((v) => ({ name: v.name + " – Küche & Stand", type: "KUECHE", vendorName: v.name })),
    ...Array.from({ length: 8 }, (_, i) => ({ name: "Parkplatz P" + (i + 1), type: "PARKPLATZ" })),
    ...Array.from({ length: 3 }, (_, i) => ({ name: "Lager Abteil L" + (i + 1), type: "LAGER" })),
    ...Array.from({ length: 2 }, (_, i) => ({ name: "Kühlanlage K" + (i + 1), type: "KUEHLANLAGE" })),
    ...Array.from({ length: 2 }, (_, i) => ({ name: "Foodtruck-Platz FT" + (i + 1), type: "FOODTRUCK" })),
  ];
  for (const r of rentalUnits) {
    const vendor = r.vendorName
      ? await prisma.vendor.findUnique({ where: { name: r.vendorName } })
      : null;
    await prisma.rentalUnit.upsert({
      where: { id: "seed-rental-" + r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      update: {},
      create: {
        id: "seed-rental-" + r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: r.name,
        type: r.type,
        vendorId: vendor?.id ?? null,
        rentCents: 0,
      },
    });
  }

  // Phase 10a: Echte Logins – alte löschen, neue anlegen
  await prisma.user.deleteMany({
    where: { email: { in: ["jimmy@urbanfood.ch", "mitarbeiterin@urbanfood.ch"] } },
  });
  const adminHash10 = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? "admin123", 10);
  await prisma.user.upsert({
    where: { email: "info@urbanfoodnet.ch" },
    update: { passwordHash: adminHash10, role: "ADMIN" },
    create: { email: "info@urbanfoodnet.ch", passwordHash: adminHash10, role: "ADMIN" },
  });
  const staffHash10 = await bcrypt.hash(process.env.SEED_STAFF_PASSWORD ?? "staff123", 10);
  await prisma.user.upsert({
    where: { email: "staff@urbanfoodnet.ch" },
    update: { passwordHash: staffHash10, role: "STAFF" },
    create: { email: "staff@urbanfoodnet.ch", passwordHash: staffHash10, role: "STAFF" },
  });

  console.log("Seed fertig:", all.length, "echte Stände,", agents.length, "Agenten.");
  console.log("Admin: info@urbanfoodnet.ch (SEED_ADMIN_PASSWORD)");
}

main().finally(() => prisma.$disconnect());
