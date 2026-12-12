# URBANFOOD - Streetfood Foodcourt Plattform

MVP-Geruest: oeffentliche Website, Catering-Anfrage, Dashboard mit Buchungen und Finanzuebersicht.

## 1. Voraussetzungen

1. **Node.js** (LTS) und Git installieren
   - macOS: `brew install node git`
   - Windows: https://nodejs.org (LTS-Installer) + Git for Windows
2. **Docker** (fuer PostgreSQL):
   - macOS/Windows: Docker Desktop, https://www.docker.com/products/docker-desktop/
   - Alternativ (ohne Docker): eigene PostgreSQL-16-Instanz und `DATABASE_URL` in `.env` anpassen
3. **VS Code**: https://code.visualstudio.com/
   Empfohlene Erweiterungen: "Prisma", "ES7+ React/Redux", "Docker".

## 2. Projekt starten

```bash
cp .env.example .env        # Schritt 1: Umgebungsvariablen
docker compose up -d        # Schritt 2: PostgreSQL starten
npm install                 # Schritt 3: Abhaengigkeiten (dauert beim ersten Mal)
npx prisma db push          # Schritt 4: Datenbanktabellen anlegen
npm run db:seed             # Schritt 5: 8 Foodstaende + Benutzer + Beispiel-Buchungen
npm run dev                 # Schritt 6: Server starten
```

Wichtige `.env`-Variablen (siehe `.env.example`):
- `AUTH_SECRET` – Pflicht! Erzeugen mit: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
- `APP_URL` – oeffentliche URL, wird in Bestaetigungs-Links eingesetzt
- `RESEND_API_KEY` – optional; ohne Key werden E-Mails nur in die Konsole geschrieben
- `SEED_ADMIN_PASSWORD` / `SEED_VENDOR_PASSWORD` – optional, sonst Defaults (siehe unten)

## 3. URLs & Logins

- http://localhost:3000            -> oeffentliche Website (8 Foodstaende)
- http://localhost:3000/anfrage    -> Catering-Anfrage-Formular (oeffentlich)
- http://localhost:3000/login      -> Login
- http://localhost:3000/dashboard  -> Dashboard (geschuetzt, rollenbasiert)

Seed-Logins (nur Entwicklung – vor Produktivbetrieb aendern!):
| Rolle    | E-Mail                     | Passwort   | Sieht                                |
|----------|----------------------------|------------|--------------------------------------|
| ADMIN    | jimmy@urbanfood.ch         | admin123   | alle Buchungen + Links + Zuweisung   |
| VENDOR   | betreiber@bangkokbites.ch  | vendor123  | nur eigene Buchungen, bestaetigen    |

## 4. Funktionen (Stand Phase 2)

- **Rollen**: ADMIN / VENDOR / CUSTOMER (Auth.js + JWT, Passwort-Hashes via bcrypt)
- **Zuweisung**: Admin waehlt Foodstand -> Status ASSIGNED, E-Mail mit Details
  und Bestaetigungs-Link geht an den Betreiber (Resend oder Konsole)
- **Bestaetigung**: Betreiber klickt Link (/bestaetigen/TOKEN) oder bestaetigt
  eingeloggt im Dashboard -> Status CONFIRMED; Link ist einmalig gueltig
- **Ablauf**: Angefragt -> Zugewiesen -> Bestaetigt -> Abgeschlossen (oder Storniert)
- **Menue-Verwaltung mit Freigabe-Workflow (Zwei-Spur-Modell)**:
  - VENDOR erstellt/bearbeitet Angebote (Name, Beschreibung, Kategorie, Preis)
    als Entwurf; die zuletzt freigegebene Version bleibt auf der Website sichtbar
  - Aenderungen landen bei PENDING -> Admin bekommt E-Mail-Benachrichtigung
    (`ADMIN_EMAIL`, Standard: jimmy@urbanfood.ch)
  - ADMIN sieht "Freigaben"-Bereich im Dashboard: "Live schalten" (Entwurf
    uebernimmt) oder "Ablehnen" (Entwurf wird verworfen, Live bleibt)
  - Nur freigegebene Angebote mit Live-Version erscheinen auf der Website
- **Links-Sektion** im Dashboard (ADMIN): nur URLs, konfigurierbar ueber
  `DASHBOARD_LINKS` (JSON) oder `src/lib/links.ts`
- **Rechte-Trennung**: API filtert nach Rolle; VENDOR kann nur eigene Buchungen
  bestaetigen; nicht eingeloggte Zugriffe auf /dashboard/API werden abgelehnt

## 5. Architektur

- Next.js 15 (App Router) + React 19 + TypeScript
- PostgreSQL 16 via Prisma ORM
- Auth.js v5 (Credentials, JWT-Sessions)
- E-Mail: Resend (optional) oder Konsole
- Bexio-Integration: geplant (Phase 3, Feld `Invoice.bexioId` bereits vorbereitet)

## 6. Naechste Schritte (Phase 3)

- Bexio-Integration (Rechnungen erstellen/versenden, `bexioId` befuellen)
- Finanz-Dashboard mit offenen Betraegen
- Vendor-E-Mail-Adressen fuer alle 8 Foodstaende pflegen
