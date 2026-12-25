## v12 – E-Mail-Welle 1, Betriebslogik & Komfort

### Neu
- **E-Mail-Automatisierung (Resend):** Coffee-Kundenreise (erhalten/bestätigt/abholbereit/danke/storniert), Catering-Bestätigung an Kunden + Admin-Alarm bei jeder neuen Anfrage
- **Lieferanten-Produkt-Zuordnung:** Produkt-Formular mit Lieferant-Dropdown; 16:00-Uhr-Bestellmails pro Lieferant nur mit dessen Artikeln; Warn-Mail bei nicht zugeordneten Produkten
- **Tagesablauf:** 15:00 Erinnerung, 15:30 Auto-Bestätigung (Vermerk „autoConfirmed"), 16:00 Lieferanten-Mails (ersetzt 18:00)
- **Schliessungen/Betriebsferien:** Admin trägt Zeiträume ein; Vorschau-Dialog, Bestellseite sperrt Tage, bestehende Bestellungen werden storniert + Kunden-Mail + Admin-Detailmail, Lieferanten werden informiert, Kunden-Banner; Sa/So automatisch geschlossen
- **Lager-Kreislauf:** 06:00 Wareneingang bucht bestellte Mengen automatisch; „Für morgen"-Ansicht auf Admin- (read-only) und Staff-Dashboard mit Korrektur (freie Eingabe + Stepper)
- **Signature-Gerichte:** Betreiber pflegen 0–3 freie Signaturen; öffentliche Stand-Seite zeigt Kästchen ohne Überschrift
- **News-Limit:** max. 10 (älteste wird gelöscht), neueste zuerst, scrollbar (~3 sichtbar)
- **Passwort-Management:** eigenes Passwort ändern, Admin-Reset mit Zugangs-Mail, „Passwort vergessen"-Link (24h-Reset-Link)
- **Neues URBANFOOD & Coffee-Logo** (kontrastverstärkter Outline-Stil) inkl. Platzierung auf /bestellen mit Claim „frisch, schnell. Abholbereit"

### Geändert
- Bestellseite: neuer Hinweistext „Bitte bis spätestens 15:00 Uhr bestellen – deine Bestellung ist frühestens am nächsten Tag abholbereit."
- /datenschutz: Vorlagen-Hinweis entfernt
- Menü-Karten: Beschreibung/Zutaten werden auch bei Bild angezeigt
- Cron: 4 Zeiten (06:00 Wareneingang, 15:00 Erinnerung, 15:30 Auto-Bestätigung, 16:00 Lieferanten)
- V12 an das tatsächliche V11-Datenmodell angeglichen; Vorbestellungen bleiben Produktionsplanung ohne Lagerabzug, der Wareneingang erfolgt idempotent um 06:00 Uhr

### Migration
`v12_email_closures_signatures` (Product.supplierId, VendorSignature, OrderClosure, PickupOrder.autoConfirmed, User.passwordResetToken/Expires, ProductionDay.deliveredAt)
