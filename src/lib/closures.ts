// v12 – Schliessungen-Logik (Server), Kalendertage in Europe/Zurich
import { prisma } from "@/lib/db";

export function zurichDateISO(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zurich",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

// @db.Date-Felder werden als reine Kalendertage (UTC Mitternacht) gespeichert.
export function dayOnly(d: Date | string = new Date()): Date {
  const iso = typeof d === "string" ? d.slice(0, 10) : zurichDateISO(d);
  return new Date(iso + "T00:00:00.000Z");
}

export function addCalendarDays(d: Date, days: number): Date {
  const result = new Date(d);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function isWeekend(d: Date | string): boolean {
  const w = dayOnly(d).getUTCDay();
  return w === 0 || w === 6;
}

export async function isClosedDay(d: Date | string): Promise<boolean> {
  if (isWeekend(d)) return true;
  const day = dayOnly(d);
  const c = await prisma.orderClosure.findFirst({
    where: { from: { lte: day }, to: { gte: day } },
  });
  return !!c;
}

export async function getBlockedDates(): Promise<{ from: string; to: string; reason: string }[]> {
  const today = dayOnly(new Date());
  const list = await prisma.orderClosure.findMany({
    where: { to: { gte: today } },
    orderBy: { from: "asc" },
  });
  return list.map((c) => ({
    from: c.from.toISOString().slice(0, 10),
    to: c.to.toISOString().slice(0, 10),
    reason: c.reason,
  }));
}

// Nächster möglicher Abholtag ab `from` (max 30 Tage voraus)
export async function nextOpenDay(from: Date): Promise<Date | null> {
  let d = dayOnly(from);
  for (let i = 0; i < 30; i++) {
    if (!(await isClosedDay(d))) return d;
    d = addCalendarDays(d, 1);
  }
  return null;
}

export function fmtDate(d: Date) {
  return d.toLocaleDateString("de-CH", {
    timeZone: "Europe/Zurich",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
