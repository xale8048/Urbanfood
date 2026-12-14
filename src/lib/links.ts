export type DashLink = { label: string; url: string };

// Schnellzugriffe im Dashboard. Nur URLs – keine Zugangsdaten!
// Ueber die Umgebungsvariable DASHBOARD_LINKS (JSON-Array) anpassbar,
// z. B. DASHBOARD_LINKS='[{"label":"Bexio","url":"https://www.bexio.com"}]'
const DEFAULT_LINKS: DashLink[] = [
  { label: "Hostpoint Control Panel", url: "https://admin.hostpoint.ch" },
  { label: "Hostpoint Webmail", url: "https://webmail.hostpoint.ch" },
  { label: "Bexio", url: "https://www.bexio.com" },
  { label: "Google Unternehmensprofil", url: "https://business.google.com" },
  { label: "GitHub Repository", url: "https://github.com/xale8048/urbanfood" },
];

export function dashboardLinks(): DashLink[] {
  const raw = process.env.DASHBOARD_LINKS;
  if (!raw) return DEFAULT_LINKS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ungueltiges JSON -> Defaults
  }
  return DEFAULT_LINKS;
}
