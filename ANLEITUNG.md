# URBANFOOD – Gesamtversion 9
## Live-v7 + v8 Coffee/Rechts/Branding + v9 Design

Dieses Paket enthält die vollständige Arbeitsversion auf Basis der getesteten
Live-v7. Die späteren Korrekturen aus Live-v7 bleiben erhalten; aus v8/v9 wurden
Branding, Rechtsseiten und Design ergänzt.

## Enthalten

- Öffentliche Abholbestellungen unter `/bestellen`
- Adminbereich für Produkte, Lager, Bestellungen und Statistik
- Rolle STAFF mit Bestelltafel und Thekenkasse
- Statusablauf: Eingegangen → Bestätigt → In Vorbereitung → Bereit →
  Abgeholt & bezahlt
- Zahlungsarten Bar, Karte, TWINT und Lunch-Check
- Automatische Lagerab- und -rückbuchung bei Bestätigung/Storno
- Umsatz-, Margen-, Zahlungsarten- und Top-Artikel-Statistik
- URBANFOOD-Logos, Coffee-Logos, Open-Graph-Bild und PNG-Favicon
- Impressum mit Brudis AG und UID CHE-363.685.296 sowie Datenschutzerklärung
- V9-Design in Schwarz, warmem Weiss und Gold (`#C9A227`)
- Breites Logo unter dem Header; Stände, Coffee und Catering in dieser Reihenfolge
- Deutsche Bezeichnungen „Übersicht“ und „Aufgaben-Warteschlange“
- Login/Logout mit Rollenanzeige und responsive Navigation

## Installation lokal

1. Node.js und PostgreSQL bereitstellen.
2. `.env.example` nach `.env` kopieren und eigene Werte eintragen.
3. Im Projektverzeichnis ausführen:

   ```bash
   npm ci
   npx prisma generate
   npx prisma migrate dev --name phase7_coffee
   npm run db:seed
   npm run build
   npm run start
   ```

Für eine bestehende Produktionsdatenbank statt `migrate dev`:

```bash
npx prisma migrate deploy
npm run db:seed
npm run build
npm run start
```

Vor dem echten Betrieb eigene sichere Passwörter über die `SEED_*`-Variablen
setzen und das Auth-Secret durch einen neuen Zufallswert ersetzen. Nach dem Seed
die Seed-Passwörter aus der Produktionskonfiguration entfernen.

## Demo-Zugänge der lokalen Testdaten

- Admin: `jimmy@urbanfood.ch` / `admin123`
- Mitarbeiterin: `mitarbeiterin@urbanfood.ch` / `staff123`

Diese Demo-Passwörter sind nicht für den Produktivbetrieb bestimmt.

## Durchgeführter Funktionstest

Testbestellung für den 17.12.2026 um 08:30 Uhr:

- 10 × Salami Sandwich
- 20 × Gipfeli
- 20 × Zimtschnecke
- Total: CHF 165.00

Ergebnis:

1. Öffentliche Bestellung erfolgreich erfasst.
2. Adminbestätigung erfolgreich; Lager Salami 10, Gipfeli 30, Zimtschnecke 10.
3. STAFF-Ablauf bis „Abgeholt & bezahlt“ mit TWINT erfolgreich.
4. Thekenverkauf 2 × Caffè Latte, Bar, CHF 9.60; Lager 100 → 98.
5. Adminstatistik: Umsatz CHF 174.60, Marge CHF 113.80,
   TWINT CHF 165.00, Bar CHF 9.60.
6. Homepage mit 8 Ständen, Signature-Gerichten und Studentenhinweis geprüft.
7. `/bestellen`, `/dashboard`, `/login`, `/impressum`, `/datenschutz` geprüft.
8. Logo, Favicon, Goldakzente, warmweisse Buttons sowie Desktop- und
   Mobilansicht geprüft.
9. TypeScript, Prisma-Validierung und Produktionsbuild erfolgreich.

## Paketinhalt

Nicht ins Verteilungspaket gehören `.env`, Datenbanken, Backups, `storage`,
`node_modules`, `.next` oder sonstige lokale Build- und Laufzeitdateien.
