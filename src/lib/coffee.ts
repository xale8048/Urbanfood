// Phase 7: URBANFOOD & Coffee – Konstanten und Labels

export const COFFEE_BRAND = "URBANFOOD & Coffee";

export const PRODUCT_CATEGORIES = [
  "Backwaren",
  "Sandwiches",
  "Kaffee & Getränke",
  "Saisonale Produkte",
  "Feiertagsprodukte",
  "Geschenksets",
  "Eiscreme",
  "Traubenschorle",
  "Apfelsaft",
];

export const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Bar",
  CARD: "Karte",
  TWINT: "TWINT",
  LUNCHCHECK: "Lunch-Check",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PLACED: "Eingegangen",
  CONFIRMED: "Bestätigt",
  PREPARING: "In Vorbereitung",
  READY: "Bereit",
  PICKED_UP: "Abgeholt",
  CANCELLED: "Storniert",
};

export const CHANNEL_LABELS: Record<string, string> = {
  WEB: "Online",
  COUNTER: "Theke",
};

// Oeffnungszeiten fuer Abholungen
export const PICKUP_DAYS: number[] = [1, 2, 3, 4, 5]; // Montag bis Freitag
export const PICKUP_START_HOUR = 6;
export const PICKUP_END_HOUR = 15; // letzter Slot 14:30
export const SLOT_MINUTES = 30;

export function timeSlots(): string[] {
  const slots: string[] = [];
  for (let h = PICKUP_START_HOUR; h < PICKUP_END_HOUR; h++) {
    for (const m of [0, 30]) {
      slots.push(String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0"));
    }
  }
  return slots;
}

// Fruehestes Abholdatum: morgen, mindestens ein Tag Vorlauf
export function earliestPickupDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Prueft ob ein Abhol-Datum/Uhrzeit regelkonform ist (Wochentag + Zeitfenster).
export function isValidPickup(date: Date): boolean {
  if (!PICKUP_DAYS.includes(date.getDay())) return false;
  const mins = date.getHours() * 60 + date.getMinutes();
  return mins >= PICKUP_START_HOUR * 60 && mins <= (PICKUP_END_HOUR - 1) * 60 + 30;
}

export const chfFmt = (cents: number) => "CHF " + (cents / 100).toFixed(2);

// ---------- Phase 10b: Tagesproduktion ----------

// Offset von Europe/Zurich zu UTC in Minuten fuer ein beliebiges Datum
export function zurichOffsetMinutes(date: Date): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Zurich", hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const parts: Record<string, string> = {};
  for (const p of dtf.formatToParts(date)) {
    if (p.type !== "literal") parts[p.type] = p.value;
  }
  const asUTC = Date.UTC(
    +parts.year, +parts.month - 1, +parts.day,
    +parts.hour === 24 ? 0 : +parts.hour, +parts.minute, +parts.second,
  );
  return Math.round((asUTC - date.getTime()) / 60000);
}

// Start/Ende eines Tages (YYYY-MM-DD) in Europe/Zurich als UTC-Daten
export function dayRangeZurich(dateISO: string): { start: Date; end: Date } {
  const utcMid = new Date(dateISO + "T00:00:00Z");
  const off = zurichOffsetMinutes(utcMid);
  const start = new Date(utcMid.getTime() - off * 60000);
  return { start, end: new Date(start.getTime() + 86400000) };
}

// Heute/morgen als YYYY-MM-DD in Europe/Zurich
export function zurichToday(plusDays = 0): string {
  const d = new Date(Date.now() + plusDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(d);
}

export type DayProductionDTO = {
  date: string;
  label: string;
  totalOrders: number;
  openOrders: number;
  confirmed: boolean;
  confirmedAt: string | null;
  confirmedBy: string;
  emailedAt: string | null;
  items: { productName: string; quantity: number }[];
};

export const ARCHIVE_DAYS = 10;
