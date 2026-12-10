# Thermen Apotheke Bad Waltersdorf – Website

Offizielle Website der Thermen Apotheke Bad Waltersdorf. Statische Website mit mehrseitigem Aufbau, optimiert für lokale SEO (Bad Waltersdorf, Thermenregion, Hartberg) und Conversion.

## Ordnerstruktur (Übersicht)

```
thermen-apotheke/
├── index.html                 # Startseite (/)
├── css/
│   └── styles.css             # Globale Styles
├── js/
│   ├── script.js              # Menü, Scroll-Reveal, Karte, Promo-Pop-up
│   ├── season.js              # Saisongruß (Advent/Weihnachten/Neujahr, jährlich automatisch)
│   ├── consent.js             # Cookie-Einstellungen (CookieConsent v3, Kategorien, Texte)
│   ├── analytics.js           # PostHog-Statistik – lädt nur nach Einwilligung
│   └── vendor/                # CookieConsent 3.3.1 (MIT), lokal statt CDN
├── scripts/
│   ├── build.mjs              # Build nach dist/ (Netlify)
│   ├── inject-env.mjs         # Shop-URL in dist/ einsetzen
│   ├── test-season.mjs        # npm test – prüft die Saison-Zeiträume 2026–2035
│   └── tag-ai-images.mjs      # KI-Kennzeichnung in Bild-Metadaten (IPTC/XMP)
├── assets/images/og/          # Vorschaubild für Social Media/KI-Suche (1200×630)
├── robots.txt · sitemap.xml · llms.txt
├── content/
│   ├── site.json              # Brand, Kontakt, Navigation
│   └── pages/                 # Seitentexte (JSON, Quelle für Redaktion)
│       ├── home.json
│       ├── ueber-uns.json
│       ├── leistungen.json
│       ├── produkte.json
│       ├── produkte-*.json
│       ├── kontakt.json
│       ├── kontakt-hartberg.json
│       ├── impressum.json
│       └── datenschutz.json
├── ueber-uns/
│   └── index.html
├── leistungen/
│   └── index.html
├── produkte/
│   └── index.html
│   ├── immunsystemstaerkung/
│   │   └── index.html
│   ├── kosmetik/
│   │   └── index.html
│   ├── homoeopathie/
│   │   └── index.html
│   ├── naturprodukte/
│   │   └── index.html
│   └── aromatherapie/
│       └── index.html
├── kontakt/
│   └── index.html
│   └── hartberg/
│       └── index.html
├── impressum/
│   └── index.html
├── datenschutz/
│   └── index.html
├── ANLEITUNG.md
├── ROUTES.md                  # Route → Seitentitel → CTA (Übersicht)
├── README.md
└── dist/                      # Build-Ergebnis (nicht im Git, wird von Netlify ausgeliefert)
```

## Lokal ansehen

```bash
npm install          # einmalig (serve)
npm run preview      # baut dist/ und startet http://localhost:3000
npm test             # Saisongruß-Zeiträume prüfen
```

`npm run dev` zeigt die Quelldateien direkt an (ohne Build). Für alles, was Umgebungswerte braucht
(Shop-URL, Statistik), `npm run preview` bzw. `POSTHOG_PROJECT_KEY=phc_… npm run preview` verwenden.

## Auf GitHub & Server deployen

1. **Repository:** Projekt auf GitHub pushen; `dist/`, `node_modules/` und `.env*` sind per `.gitignore` ausgeschlossen.
2. **Empfohlen: Netlify** (siehe unten) – dort laufen Build, Sicherheits-Header, Statistik-Proxy und Formular.
3. **Eigener Server (nur falls nötig):** `npm run build` und den Inhalt von `dist/` hochladen. Dann müssen die
   Header aus [netlify.toml](netlify.toml), der Proxy `/ingest` → `eu.i.posthog.com` und die Weiterleitungen in der
   Serverkonfiguration nachgebaut werden – sonst Statistik ohne Proxy/CSP nicht betreiben.

## Deploy auf Netlify (automatisch)

- Das Projekt enthält eine `netlify.toml` im Root.
- Nach dem Verbinden des Repos mit Netlify startet jeder Push auf den verbundenen Branch automatisch ein Deploy.
- Build-Befehl `node scripts/build.mjs`, Publish-Ordner **`dist/`**. Ausgeliefert werden nur öffentliche Dateien
  (Liste `PUBLIC_ENTRIES` in [scripts/build.mjs](scripts/build.mjs)) – Quellen, Doku, `node_modules/`, `frontend/` bleiben privat.
  **Neue Seite/Ordner → dort eintragen**, sonst fehlt sie online (der Build bricht bei fehlenden Einträgen ab).
- Sicherheits-Header (CSP, HSTS, Permissions-Policy …) stehen in [netlify.toml](netlify.toml). Die CSP erlaubt nur eigene
  Skripte/Styles/Verbindungen und Google Maps als Frame. **Neue externe Dienste (Skripte, iframes, APIs) müssen dort
  ergänzt werden** – und brauchen meist auch eine Consent-Kategorie.

### Netlify Forms (Kontaktformular)

- Das Formular in `kontakt/index.html` ist für Netlify Forms vorbereitet (`data-netlify="true"`, Honeypot, Pflicht-Checkbox für Datenschutz).
- Nach dem Absenden wird auf `kontakt/danke/` weitergeleitet.
- Jede Einsendung erscheint in Netlify unter **Forms** (inkl. Feld `privacy-consent`).

### Kontaktformular – Setup & Betrieb

#### Environment Variables (Netlify → Site settings → Environment variables)

| Variable | Zweck | Beispiel |
|----------|--------|----------|
| `RESEND_API_KEY` | Authentifizierung bei Resend | `re_…` |
| `CONTACT_TO_EMAIL` | Empfänger (Microsoft-365-Postfach der Apo) | `office@thermen-apo.at` |
| `CONTACT_FROM_EMAIL` | Absender (Domain muss in Resend verifiziert sein) | `kontakt@ihre-domain.at` |
| `PARTNER_SHOP_URL` | Ziel-URL für `/webshop/`-Redirect | `https://partner-apotheke.at/shop` |
| `POSTHOG_PROJECT_KEY` | Statistik (PostHog Cloud EU), leer = Statistik aus | `phc_…` |

#### Einrichtung (Reihenfolge)

1. **Deploy auf Netlify** – Formular „contact“ erscheint unter *Forms* nach dem ersten Deploy.
2. **Resend-Konto** – Domain verifizieren (SPF/DKIM laut Resend-Dashboard), API-Key erzeugen.
3. **Env-Variablen setzen** – danach **Redeploy** (Functions lesen Env erst nach Deploy).
4. **Function prüfen** – `netlify/functions/submission-created.mjs` wird bei jeder Form-Submission automatisch ausgelöst.
5. **Microsoft 365** – Postfach unter `CONTACT_TO_EMAIL` empfangsbereit halten; ggf. Spam-Regel für Absender-Domain.
6. **Optional in Netlify UI** – zusätzliche E-Mail-Benachrichtigung unter *Forms* als Fallback; Spam/hCaptcha unter *Site settings → Forms*.
7. **Test** – Formular mit Datenschutz-Checkbox absenden → Eintrag in Netlify Forms + E-Mail im M365-Postfach.

#### Ablauf

Netlify Forms → Function `submission-created` → Resend API → Microsoft-365-Postfach (`CONTACT_TO_EMAIL`).

Keine Azure App-Registrierung oder Microsoft-SMTP-Passwörter nötig – Resend übernimmt den Versand, die Apotheke empfängt im Microsoft-Postfach.

### Partner-Webshop (Produktseiten)

Auf allen Produktseiten ist der Button **„Produkte im Online-Shop“** dauerhaft sichtbar (unter dem Beratungs-CTA). Die Ziel-URL wird beim Deploy gesetzt:

- `PARTNER_SHOP_URL` – vollständige URL zum externen Shop (z. B. `https://partner-apotheke.at/shop`)

Das Build-Script [scripts/inject-env.mjs](scripts/inject-env.mjs) macht beim Build (in `dist/`, die Quellen bleiben unverändert) drei Dinge:

1. [`_redirects`](_redirects) mit erzwungenem Redirect `302!` (`/webshop/` → Partner-URL)
2. [webshop/index.html](webshop/index.html) – Meta-Refresh auf die Partner-URL (kein Inline-Skript, CSP-konform)
3. Shop-Buttons in 11 Seiten – bei gesetzter Variable direkt `href="https://…"` statt `/webshop/`

**Netlify einrichten**

| Punkt | Erwartung |
|--------|-----------|
| Variablenname | exakt `PARTNER_SHOP_URL` |
| Wert | vollständige URL mit `https://` (ohne Anführungszeichen im UI) |
| Scope | **Build** oder „All scopes“ |
| Nach Änderung | **Clear cache and deploy site** |

**Deploy-Log prüfen** (Build command output):

- `inject-env: partner shop enabled` → Variable wurde gelesen, Weiterleitung aktiv
- `inject-env: partner shop fallback to /kontakt/` → Variable beim Build leer (Name/Scope/Branch prüfen)

**Fehlerindikator:** Erscheint die Zwischenseite mit Überschrift **„Partner-Webshop“**, greift die Partner-URL nicht (Redirect/Env/Deploy). Nach Fix: Klick auf Online-Shop öffnet direkt den externen Shop.

Ohne gesetzte Variable: `/webshop/` → `/kontakt/`, Buttons bleiben auf `/webshop/`.

Lokal testen:

```bash
PARTNER_SHOP_URL="https://example.com/shop" npm run preview
```

Für lokale Redirects (`_redirects`) am besten `netlify dev` nutzen.

## Cookie-Einstellungen und Statistik (PostHog)

**Rechtsrahmen:** § 165 Abs. 3 TKG 2021, DSGVO Art. 6/7. Erste Ebene mit gleichwertigem „Alle akzeptieren“ und
„Alle ablehnen“ (Praxis von DSB/BVwG), nichts vorausgewählt, Widerruf über „Cookie-Einstellungen“ im Footer.

- Konfiguration und Texte: [js/consent.js](js/consent.js). Kategorien: *notwendig*, *Statistik* (PostHog), *Externe Medien* (Google Maps).
- **Statistik an/aus = allein die Netlify-Variable `POSTHOG_PROJECT_KEY`** (derzeit **nicht gesetzt → aus**).
  Ohne Schlüssel lädt kein PostHog, das Banner bietet keine Statistik an und die Datenschutzerklärung sagt in
  Abschnitt 8 „keine Webanalyse“. Mit Schlüssel ist alles aktiv. Der Build behält dafür nur die passenden Textstellen
  (`<!--statistik:an-->…<!--/statistik:an-->` bzw. `<!--statistik:aus-->…`, [scripts/build.mjs](scripts/build.mjs)).
  Beim Ein- oder Ausschalten werden alle Besucher automatisch neu gefragt. Texte zur Statistik immer mit diesen
  Markierungen pflegen; die Rohdateien (`npm start`) zeigen beide Fassungen – zum Ansehen `npm run preview`.
- **Neuer Dienst oder neue Kategorie → `REVISION` erhöhen** (alle werden neu gefragt) und
  [Datenschutzerklärung](datenschutz/index.html) inkl. Cookie-Tabelle anpassen.
- [js/analytics.js](js/analytics.js) lädt PostHog erst nach Einwilligung, über den eigenen Proxy `/ingest`
  (Weiterleitung in [netlify.toml](netlify.toml)) → keine Drittanbieter-Requests im Browser.
  Keine Sitzungsaufzeichnung, keine Formularinhalte, keine Personenprofile. Widerruf löscht alle `ph_*`-Einträge.
- **Widerruf wirkt überall sofort:** PostHog prüft jedes Ereignis vor dem Erfassen gegen das aktuelle Cookie
  `ta_consent` (`before_send` in analytics.js). Zusätzlich gleicht consent.js die Entscheidung bei Zurück-Button
  (bfcache), Tabwechsel und über andere offene Tabs (BroadcastChannel) ab und lädt die Seite neu – außer im
  Formular wurde schon etwas eingegeben. Bei Änderungen an consent.js/analytics.js diese Fälle mittesten.
- Eigene Events: `anruf_klick`, `email_klick`, `route_klick`, `nachtdienst_klick`, `shop_klick`, `karte_geladen`,
  `promo_aktion`, `gruss_geschlossen`, `kontaktformular_gesendet`, `ki_besuch` (Eigenschaft `ki_quelle`:
  chatgpt, perplexity, gemini, copilot, claude …).

**PostHog einrichten (einmalig, vor dem Livegang):**

Die Datenschutzerklärung (Abschnitt 8) verspricht: EU-Server, keine gespeicherte IP, keine Sitzungsaufzeichnung,
Löschung nach 12 Monaten. Die Projekt-Einstellungen müssen genau dazu passen.

1. **Region prüfen:** Die Adresse im Browser muss **eu.posthog.com** sein (Frankfurt). Bei us.posthog.com bzw.
   app.posthog.com eine neue Organisation in der EU-Region anlegen – Projekte lassen sich nicht verschieben.
2. **IP nicht speichern:** *Settings → Project → IP data capture* → **Discard client IP data** an
   (bei EU-Organisationen Standard; trotzdem prüfen). PostHog nutzt die IP dann nur kurz für Standort/Bot-Erkennung.
3. **Nichts Zusätzliches aufzeichnen** (Projekt-Einstellungen): **Session replay aus**, **Surveys aus**,
   **Exception autocapture aus**. **Autocapture** und **Heatmaps** dürfen an bleiben (beides steht in der Erklärung).
4. **Speicherdauer:** Gratis-Plan = 1 Jahr, passt. Bei Wechsel auf einen bezahlten Plan die
   Event-Aufbewahrung auf **1 Jahr** stellen (Standard dort 2 Jahre).
5. **Auftragsverarbeitungsvertrag:** über **https://posthog.com/dpa** mit den Firmendaten der KG abschließen,
   PDF ablegen (Nachweispflicht).
6. **Testdaten ausblenden:** *Settings → Project → Internal & test account filters* → Filter
   `$host` *does not contain* `netlify.app` und `$host` *does not contain* `localhost`; „standardmäßig anwenden“ an.
7. *Optional, für die Heatmap-Ansicht:* *Toolbar → Authorized URLs* → `https://thermen-apo.at` eintragen.
8. **Schlüssel holen:** *Settings → Project → General* → **Project token** (beginnt mit `phc_`).
   Nicht den *Personal API key* (`phx_…`) verwenden – der ist geheim und gehört nie in die Website.

**In Netlify eintragen** (*Site configuration → Environment variables → Add a variable*):

| Feld | Wert |
|---|---|
| Key | `POSTHOG_PROJECT_KEY` |
| Value | der `phc_…`-Token, für *Production* und *Deploy Previews* |
| „Contains secret values“ | **nicht** anhaken – der Token ist bewusst öffentlich (steht im ausgelieferten JS); als „secret“ markiert würde der Secret-Scan den Build abbrechen |

Danach neu bauen (*Deploys → Trigger deploy*). Im Deploy-Log muss `build: Statistik aktiv (PostHog EU).` stehen.
Bricht der Build wegen *secrets scanning / smart detection* ab: Variable `SECRETS_SCAN_SMART_DETECTION_OMIT_VALUES`
mit dem `phc_…`-Token als Wert anlegen. Der Schlüssel gehört **nicht** ins Git-Repo.

**Test** (Deploy Preview oder live, privates Fenster): Seite mit `?utm_source=chatgpt.com` öffnen →
„Alle akzeptieren“ → in PostHog unter *Activity* erscheinen `$pageview` und `ki_besuch` (ohne Eigenschaft `$ip`).
Im Browser (Entwicklertools → Netzwerk) gehen alle Anfragen an `/ingest/…` der eigenen Domain, keine an posthog.com.
Danach „Cookie-Einstellungen → Alle ablehnen“ → keine weiteren Events.

## Saisongruß (Advent, Weihnachten, Neujahr)

Läuft **jedes Jahr automatisch** (Zeitzone Europe/Vienna), Konfiguration oben in [js/season.js](js/season.js):

| Phase | Zeitraum | Text |
|---|---|---|
| Advent | 1. Adventsonntag (berechnet) – 19.12. | Eine besinnliche Adventszeit |
| Weihnachten | 20.12. – 28.12. | Frohe Weihnachten |
| Neujahr | 29.12. – 6.1. | Happy New Year! (mit Jahreszahl) |

- Vorschau: `?saison=advent|weihnachten|neujahr|aus` oder `?saison-datum=2027-12-24`.
- Optional Feiertags-Öffnungszeiten: `holidayNote` in der Konfiguration setzen.
- Nach Änderungen: `npm test`.

## KI-Kennzeichnung (AI Act Art. 50)

- **Sichtbares Label nur bei „Deepfakes“** (Art. 50 Abs. 4): Bilder, die vollständig mit KI erzeugt oder inhaltlich
  täuschend verändert wurden. Derzeit nur das Symbolbild Immunsystem (`ApoImmunsystem`): Badge
  `<span class="ai-badge ai-badge--generated">…KI generiert</span>` im Container `.ai-media` und „(mit KI generiert)“ im Alt-Text.
- **Rein stilistisch bearbeitete echte Fotos** (Team, Außenansicht, Verkaufsraum – Licht, Farben, Bildwirkung; Inhalt
  unverändert) sind keine Deepfakes und tragen kein Label. Sie werden nur im
  [Impressum](impressum/index.html#ki-einsatz) („Einsatz von Künstlicher Intelligenz“) und in den Bild-Metadaten erwähnt.
- Maschinenlesbar: `npm run tag-ai-images` schreibt IPTC `DigitalSourceType` in alle WebP-Varianten (benötigt `exiftool`).
- **Neues KI-Bild?** Entscheidend ist, ob es echt wirken könnte, aber nicht der Wirklichkeit entspricht
  (neu erzeugt, Personen/Gegenstände hinzugefügt, entfernt oder verändert) → Badge + Alt-Text. Nur Licht/Farbe/Retusche
  → kein Badge. In beiden Fällen in [scripts/tag-ai-images.mjs](scripts/tag-ai-images.mjs) eintragen und die Impressum-Liste prüfen.

## GEO / lokale Sichtbarkeit (Google & KI-Suche)

- [robots.txt](robots.txt) erlaubt Such- und KI-Crawler ausdrücklich; [llms.txt](llms.txt) ist ein Kurzprofil für KI-Assistenten.
- Strukturierte Daten (JSON-LD) im `<head>` jeder Seite, Apotheke immer mit `@id` `https://thermen-apo.at/#pharmacy`.
  FAQ-Bereiche auf Start- und Leistungsseite haben ein passendes `FAQPage`-Schema – **sichtbaren Text und Schema
  immer gemeinsam ändern**.
- **Bei Änderungen an Öffnungszeiten, Telefon oder Leistungen** gemeinsam anpassen: Seiten-HTML, JSON-LD
  (`openingHoursSpecification`), FAQ, [llms.txt](llms.txt), Footer, Vorschaubild (`assets/images/og/`), Google-Unternehmensprofil.
- `dateModified` (JSON-LD) und `<lastmod>` in der [sitemap.xml](sitemap.xml) bei inhaltlichen Änderungen aktualisieren.
  Einen Hinweis „Fachlich geprüft von …“ (samt `reviewedBy`) nur einbauen, wenn die genannte Person die Texte
  tatsächlich prüft und einverstanden ist.

## Rechtliches

- **Impressum:** Inhalt unter `content/pages/impressum.json` bzw. `impressum/index.html` – bei Änderungen beide anpassen oder nur HTML pflegen.
- **Datenschutz:** Strukturierte DSGVO-Erklärung in `datenschutz/index.html` (inkl. Cookie-Tabelle, PostHog, Google Maps); abschließende Prüfung durch Rechtsberater empfohlen.
- **Gesundheitsaussagen:** Nur zugelassene Claims der EU-Liste (HCVO 1924/2006) im exakten Wortlaut; keine Laienwerbung
  mit Anwendungsgebieten für registrierte Homöopathika (AMG § 50a/§ 51); keine Superlative/Garantien (UWG).

## Kontaktdaten (zentral)

- **Adresse:** Bad Waltersdorf 6, 8271 Bad Waltersdorf  
- **Telefon:** +43 3333 3970 (Anzeige: 03333 3970)  
- **E-Mail:** office@thermen-apo.at  
- **Öffnungszeiten:** Mo–Fr 08:00–12:30 und 14:30–18:00, Sa 08:00–12:00  
- **Nachtdienst:** 1455, [Apothekensuche (Apothekerkammer)](https://www.apothekerkammer.at/apothekensuche)

## Texte ändern

- **Schnell:** Direkt in den jeweiligen `*.html`-Dateien (z. B. `ueber-uns/index.html`).
- **Zentral:** In `content/pages/*.json` – diese Dateien sind die inhaltliche Referenz; ein Build-Step könnte daraus HTML erzeugen, aktuell werden die Texte manuell aus den JSON-Inhalten in die HTML-Seiten übernommen.
