# URBANFOOD - Streetfood Foodcourt Plattform

Testversion mit Phase A1: öffentliche Website, Erlebnis- und Catering-Anfragen, Kundenstatus, vollständige manuelle Buchungserfassung, mehrere Foodstände und separate Betreiber-Bestätigungen pro Catering, Buchungsverwaltung, Kalender, Benutzer- und Foodstandverwaltung, Menü-Freigaben sowie Finanzübersicht und Mahnwesen.

## 0. Schnellstart ohne lokale Installation (GitHub Codespace)

Auch vom Handy/Tablet nutzbar, ganz ohne PC:

1. In GitHub (github.com) eingeloggt das Repo `xale8048/Urbanfood` im Zweig `test/phase3-plus-4a` oeffnen.
2. Gruener Button **"<> Code"** -> Tab **"Codespaces"** -> **"Create codespace on test/phase3-plus-4a"**.
3. Warten: Der Codespace installiert alles automatisch (`scripts/dev-setup.sh`) –
   npm-Abhaengigkeiten, Datenbank (embedded PostgreSQL), Tabellen + Seed-Daten,
   danach startet der Dev-Server von selbst. Das dauert ein paar Minuten.
4. Danach oeffnet sich Port 3000 automatisch im Browser
   (URL in der Form `https://<name>-3000.app.github.dev`).
5. Einloggen mit einem der Seed-Logins unten und loslegen.

Hinweise:
- Der Codespace wird nach ca. 30 Minuten Inaktivitaet angehalten; beim naechsten
  Oeffnen laeuft der Setup-Skript erneut durch und der Server startet wieder.
- E-Mails/Bexio laufen ohne API-Keys im Simulationsmodus (Ausgabe in der Konsole
  des Codespaces, Reiter "Terminal" bzw. "Ports").

## 1. Voraussetzungen (lokale Entwicklung)

1. **Node.js** (LTS) und Git installieren
   - macOS: `brew install node git`
   - Windows: https://nodejs.org (LTS-Installer) + Git for Windows
2. **PostgreSQL 16** – entweder via **Docker** (Docker Desktop,
   https://www.docker.com/products/docker-desktop/ + `docker compose up -d`),
   oder **ohne Docker** via eingebetteter PostgreSQL:
   `node scripts/start-db.mjs` (laeuft auch im Codespace automatisch).
   Alternativ eigene PostgreSQL-Instanz und `DATABASE_URL` in `.env` anpassen.
3. **VS Code**: https://code.visualstudio.com/
   Empfohlene Erweiterungen: "Prisma", "ES7+ React/Redux", "Docker".

## 2. Projekt starten

```bash
cp .env.example .env        # Schritt 1: Umgebungsvariablen
node scripts/start-db.mjs & # Schritt 2: PostgreSQL starten (ohne Docker)
npm install                 # Schritt 3: Abhaengigkeiten (dauert beim ersten Mal)
npx prisma db push          # Schritt 4: Datenbanktabellen anlegen
npm run db:seed             # Schritt 5: 8 Foodstaende + Benutzer + Beispiel-Buchungen
npm run dev                 # Schritt 6: Server starten
```

A1-Validierungstests lokal ausführen: `npm run test:a1`.

Wichtige `.env`-Variablen (siehe `.env.example`):
- `AUTH_SECRET` – Pflicht! Erzeugen mit: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
- `APP_URL` – oeffentliche URL, wird in Bestaetigungs-Links eingesetzt
- `RESEND_API_KEY` – optional; ohne Key werden E-Mails nur in die Konsole geschrieben
- `BEXIO_API_KEY` – optional; ohne Key laeuft die Rechnungsstellung im Simulationsmodus
- `SEED_ADMIN_PASSWORD` / `SEED_VENDOR_PASSWORD` – optional, sonst Defaults (siehe unten)

## 3. URLs & Logins

- http://localhost:3000            -> oeffentliche Website (8 Foodstaende + Erlebnisse)
- http://localhost:3000/anfrage    -> Catering-Anfrage-Formular (oeffentlich)
- http://localhost:3000/login      -> Login
- http://localhost:3000/dashboard  -> Dashboard (geschuetzt, rollenbasiert)

Seed-Logins (nur Entwicklung – vor Produktivbetrieb aendern!):
| Rolle    | E-Mail                     | Passwort   | Sieht                                |
|----------|----------------------------|------------|--------------------------------------|
| ADMIN    | jimmy@urbanfood.ch         | admin123   | alle Buchungen + Links + Zuweisung   |
| VENDOR   | betreiber@bangkokbites.ch  | vendor123  | nur eigene Buchungen, bestaetigen    |

## 4. Funktionen (Teststand Phase A1)

- **Manuelle Admin-Buchung**: unter `/dashboard/buchungen/neu` können telefonische und persönliche Aufträge mit Firma, Kontakt, Telefon und/oder E-Mail, Rechnungs- und Veranstaltungsadresse, Betrag, Nachricht und internen Notizen erfasst werden; E-Mail oder Telefon genügt
- **Mehrere Foodstände pro Catering**: gewünschte Stände sind im Buchungsformular mehrfach wählbar; bei der verbindlichen Zuweisung erhält jeder Betreiber einen eigenen Bestätigungs-Link
- **Separate Betreiber-Zusagen**: jeder Stand bestätigt seinen Auftrag separat im Dashboard oder per Link; die Gesamtbuchung wird erst bestätigt, wenn alle zugewiesenen Stände zugesagt haben
- **Phase-3-Verwaltung**: Foodstände und Benutzer anlegen, bearbeiten und deaktivieren; Passwort-Reset; Buchungsdetails mit internen Notizen und Verlauf
- **Kundenstatus**: persönlicher Status-Link ohne Kundenkonto; E-Mail-Entwürfe für Kunde, Admin und Betreiber
- **Kalender**: kommende, vergangene und stornierte Buchungen; Betreiber sehen nur eigene Termine
- **Erweiterte Menüs**: Verfügbarkeit, Allergene und Sortierreihenfolge bleiben Teil des Admin-Freigabeprozesses
- **Sicherere Abläufe**: serverseitige Validierung, erlaubte Statusübergänge, Anfrage-Ratenlimit und Bestätigung erst nach ausdrücklichem POST-Klick
- **Erlebnis-Catering (URBANFOOD-Vision)**: Catering ist mehr als Events –
  die Startseite praesentiert Signature-Erlebnisse (Candlelight Dinner zuhause,
  Familien-Erlebnis zuhause) mit direktem Anfrage-Link; im Anfrageformular wird
  die Art des Anlasses gewaehlt (auch via `/anfrage?erlebnis=CANDLELIGHT`
  vorausgefuellt), im Dashboard erscheint sie als eigene Spalte "Anlass"
- **Zahlungserinnerungen (Mahnwesen)**: Offene Rechnungen koennen mit einem
  Klick gemahnt werden (E-Mail an den Kunden, Resend oder Konsole); Anzahl und
  Datum der Mahnungen werden pro Rechnung gespeichert und angezeigt;
  bezahlte Rechnungen koennen nicht gemahnt werden
- **Rollen**: ADMIN / VENDOR / CUSTOMER (Auth.js + JWT, Passwort-Hashes via bcrypt)
- **Zuweisung**: Admin waehlt einen oder mehrere Foodstaende -> Status ASSIGNED;
  jeder Betreiber erhaelt eine E-Mail mit Details und eigenem Bestaetigungs-Link
  (Resend oder Konsole). Eine Neuzuweisung ersetzt die bisherige Auswahl.
- **Bestaetigung**: Betreiber klickt Link (/bestaetigen/TOKEN) oder bestaetigt
  eingeloggt im Dashboard; nach allen Einzelzusagen -> Status CONFIRMED;
  jeder Link ist einmalig gueltig
- **Ablauf**: Angefragt -> Zugewiesen -> Bestaetigt -> Abgeschlossen (oder Storniert)
- **Menue-Verwaltung mit Freigabe-Workflow (Zwei-Spur-Modell)**:
  - VENDOR erstellt/bearbeitet Angebote (Name, Beschreibung, Kategorie, Preis)
    als Entwurf; die zuletzt freigegebene Version bleibt auf der Website sichtbar
  - Aenderungen landen bei PENDING -> Admin bekommt E-Mail-Benachrichtigung
    (`ADMIN_EMAIL`, Standard: jimmy@urbanfood.ch)
  - ADMIN sieht "Freigaben"-Bereich im Dashboard: "Live schalten" (Entwurf
    uebernimmt) oder "Ablehnen" (Entwurf wird verworfen, Live bleibt)
  - Nur freigegebene Angebote mit Live-Version erscheinen auf der Website
- **Finanzen (Phase 3)**:
  - Abgeschlossene Buchungen koennen mit einem Klick verrechnet werden
    ("Rechnung erstellen + senden"): Kontakt wird in Bexio gesucht/erstellt,
    Rechnung erstellt und per E-Mail versendet
  - Ohne `BEXIO_API_KEY` laeuft alles im Simulations-Modus (lokal erfasst,
    API-Aufruf nur in die Konsole geschrieben)
  - Finanz-Dashboard: Rechnungsvolumen, offene Betraege, Dein 30%-Anteil
    (offen + total), Bezahlt-Status pro Rechnung umschalten
  - Stornierte Buchungen koennen nicht verrechnet werden; erneutes Erstellen
    aktualisiert die bestehende Rechnung (kein Duplikat)
  - Achtung: Der Bexio-Payload (API v3) sollte vor Produktivbetrieb einmal
    gegen eine echte Bexio-Testfirma geprueft werden
- **Links-Sektion** im Dashboard (ADMIN): nur URLs, konfigurierbar ueber
  `DASHBOARD_LINKS` (JSON) oder `src/lib/links.ts`
- **Rechte-Trennung**: API filtert nach Rolle; VENDOR kann nur eigene Buchungen
  bestaetigen; nicht eingeloggte Zugriffe auf /dashboard/API werden abgelehnt

## 5. Architektur

- Next.js 15 (App Router) + React 19 + TypeScript
- PostgreSQL 16 via Prisma ORM (eingebettete Instanz via `embedded-postgres`,
  kein Docker noetig)
- Auth.js v5 (Credentials, JWT-Sessions)
- E-Mail: Resend (optional) oder Konsole
- Bexio-Integration: API v3, Simulationsmodus ohne Key

## 6. Naechste Schritte

- Bexio-Payload gegen Testfirma verifizieren, dann `BEXIO_API_KEY` setzen
- Vendor-E-Mail-Adressen fuer alle 8 Foodstaende pflegen
- Erlebnis-Anfragen: Paketpreise/Anzahlungen fuer Candlelight- und Familien-Erlebnisse
- Phase 4: Social-Media-KI-Assistenten, Statistiken, ggf. Online-Zahlung (Stripe/TWINT)
