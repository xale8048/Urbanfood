# URBANFOOD v10-KOMPLETT – Ein Paket, alles drin (18.12.2026)
# Enthält: Branding (Logo/Favicon/OG) + Rechtsseiten + Design v9 (Schwarz/Gold)
# + Coffee-Modul + v10a-v2 (Stammdaten/Lieferanten/Mietflächen/POS) + Stammdaten-Import
# Passt auf jeden Stand: falls Teile schon installiert sind, werden sie
# einfach konsistent überschrieben.

========================================================
SCHRITT 0: STATUS PRÜFEN (an Jimmy melden)
========================================================
[ ] Welche ZIPs wurden bisher installiert? (v8? v9? v10a erste Version?)
[ ] Läuft npm run dev fehlerfrei?
[ ] npx prisma migrate status -> welche Migrationen sind applied?
-> Ergebnis an Jimmy, dann weiter.

========================================================
SCHRITT 1: Dateien einbauen
========================================================
Alle Dateien aus diesem ZIP ins Projekt kopieren (Pfade übernehmen).
Dann Folgendes prüfen/ergänzen (Merge):
[ ] auth.config.ts: Rolle "STAFF" im Role-Type
[ ] layout.tsx: falls die alte Datei Login/Logout-Logik enthielt
      (z.B. Session-Abfrage), in die neue übernehmen
[ ] Login-Komponente: Passwort-Auge einbauen:
      const [showPw, setShowPw] = useState(false);
      <input name="password" type={showPw ? "text" : "password"} required />
      <button type="button" onClick={() => setShowPw(!showPw)} aria-label="Passwort anzeigen">
        {showPw ? "🙈" : "👁️"}</button>

========================================================
SCHRITT 2: Datenbank
========================================================
npx prisma migrate dev --name vendor_stammdaten_suppliers
  (falls "phase7_coffee" noch fehlt, legt migrate dev beide an)
SEED_ADMIN_PASSWORD=<stark> SEED_STAFF_PASSWORD=<stark> npm run db:seed

========================================================
SCHRITT 3: Stammdaten-Import (8 echte Stände)
========================================================
SEED_VENDOR_PASSWORD=<stark, für alle 8 Betreiber-Logins> npx tsx prisma/import-stammdaten.ts
Erwartung: 8x "OK: <Demo> -> <echter Name>" + "Fertig: 8 von 8"

========================================================
SCHRITT 4: TEST
========================================================
[ ] Homepage: breites URBANFOOD-Logo unter Header, 8 echte Stände mit
    Signature-Gerichten (Fox Pizza, AL's Smashburger, Zaiqa, Tibet Kitchen,
    Dolma, Zeus, HUM Kitchen, Luckys Thai Food), Studenten-Banner
[ ] Design: schwarz/weiss, weisse Buttons, goldene Akzente; Footer mit
    Impressum/Datenschutz
[ ] /bestellen: Mengenfelder starten LEER; Testbestellung für morgen möglich
[ ] Admin (info@urbanfoodnet.ch): Übersicht -> Coffee-Bestellung bestätigen
    (KEIN Lagerfehler mehr nötig hier, aber: Lagerabzug bei Confirm noch
    aktiv = normal für v10-komplett), Mietflächen sehen, Lieferanten CRUD,
    Betreiber-Verwaltung mit internen Stammdaten
[ ] Staff (staff@urbanfoodnet.ch): Bestelltafel, Theke mit Bar + Rückgeld,
    leere Mengenfelder
[ ] Betreiber-Login: info@luckysthaifood.ch funktioniert (Vendor)
[ ] Login: Auge-Icon zeigt Passwort
[ ] Impressum: Brudis AG + UID, kein Wort "Foodcourt"
[ ] Interne Stammdaten (Firma/Adresse/Phone) nirgends auf öffentlichen Seiten

========================================================
SCHRITT 5: PUSH (erst nach Jimmys OK)
========================================================
git add . && git commit -m "v10: Komplett (Design, Stammdaten, Lieferanten,
Mietflächen, POS, echte Stände)" && git push
Danach: Merge auf main, Deploy via Pipeline, Claw prüft automatisch.

## Kontrollierter Merge im lokalen Work-Stand

- Bestehende STAFF-Rolle in `src/types/next-auth.d.ts` bleibt erhalten.
- Sessionabhängige Login-/Logout-Navigation über `NavLinks` bleibt erhalten.
- Passwort-Auge mit Anzeigen/Verbergen bleibt erhalten.
- „Übersicht“, typisierte Admin/Vendor-Rollenzuweisung, `chfFmt`, weisse Buttons,
  responsive Styles und sofortige lokale Lageranzeige bleiben erhalten.
- Beim Seed bleibt die v9-Korrektur für `agentKey` erhalten; die im Paket
  fehlenden Enum-/Mietflächen-Typen wurden ergänzt.
- Betreiber-POST speichert auch die neuen internen Stammdaten.
- Leere optionale Felder werden als `null`, nicht als Text `"null"`, gespeichert.
- Der Stammdaten-Import akzeptiert bereits importierte echte Namen, aktualisiert
  Betreiber-Passwort-Hashes und benennt verknüpfte Küchen-Mietflächen ebenfalls um.

## Lokale Abnahme am 18.12.2026

- Drei Migrationen applied und Datenbank synchron; letzte Migration:
  `20261217232613_vendor_stammdaten_suppliers`.
- Seed mit starken lokalen Passwörtern erfolgreich.
- Stammdaten-Import: 8 von 8 echten Ständen; acht Betreiber-Logins mit starkem
  lokalem Start-Passwort verifiziert.
- `npx tsc --noEmit` und `npm run build` erfolgreich.
- Elf Abnahmegruppen in echtem Chromium: 10 PASS, 1 WARN, 0 FAIL.
- Warnung: Der 19.12.2026 ist ein Samstag. Die vorhandene serverseitige
  Mo–Fr-Regel lehnt den Termin erwartungsgemäss mit HTTP 400 ab. Die komplette
  Bestell-/Admin-/Staff-Strecke wurde daher erfolgreich mit Montag,
  21.12.2026 um 08:30 getestet. Die Geschäftsregel wurde nicht geändert.
- Temporärer Lieferant und Standbetreiber entfernt. Lokale Testbestellungen und
  Thekenverkäufe bleiben nur in der lokalen Testdatenbank.
- Kein Commit, Push oder Produktionsdeployment durchgeführt.

Hinweis für ein späteres Deployment: Die neue Migration ersetzt die alten
v10a-Lieferantenfelder `name`/`active` durch das erweiterte Stammdatenmodell.
Vor `migrate deploy` ist wie üblich eine Sicherung erforderlich, falls bereits
manuell Lieferanten erfasst wurden.
