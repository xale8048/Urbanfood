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
