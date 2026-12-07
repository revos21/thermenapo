#!/usr/bin/env node
/**
 * Baut die auslieferbare Website nach dist/ (Netlify: publish = "dist").
 *
 * Nur öffentliche Dateien werden kopiert – Quellen, Doku, node_modules, frontend/ usw.
 * bleiben privat. Danach werden Umgebungswerte eingesetzt:
 *   PARTNER_SHOP_URL   → Shop-Links/Redirect (scripts/inject-env.mjs)
 *   POSTHOG_PROJECT_KEY → Projekt-Schlüssel für die Statistik (js/analytics.js); leer = Statistik aus
 *
 * Aufruf: npm run build   (lokal ansehen: npx serve dist)
 */
import { cp, mkdir, readFile, rm, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { injectEnv } from "./inject-env.mjs";

// unabhängig vom aktuellen Verzeichnis: Projektwurzel = Ordner über scripts/
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");

// Alles, was öffentlich ausgeliefert wird. Neue Seiten/Ordner hier eintragen.
const PUBLIC_ENTRIES = [
  // Dateien im Wurzelverzeichnis
  "index.html",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "_redirects",
  // Ressourcen
  "css",
  "js",
  "assets",
  "public",
  // Seiten (Ordner mit index.html)
  "ueber-uns",
  "team",
  "leistungen",
  "produkte",
  "kontakt",
  "impressum",
  "datenschutz",
  "webshop",
];

const EXCLUDE = new Set([".DS_Store", "Thumbs.db"]);

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function injectAnalyticsKey(env) {
  const file = path.join(DIST, "js", "analytics.js");
  if (!(await exists(file))) return;
  const key = (env.POSTHOG_PROJECT_KEY || "").trim();
  if (key && !/^phc_[A-Za-z0-9]+$/.test(key)) {
    throw new Error("POSTHOG_PROJECT_KEY hat ein unerwartetes Format (erwartet: phc_…)");
  }
  const js = await readFile(file, "utf8");
  await writeFile(file, js.replace("__POSTHOG_PROJECT_KEY__", key), "utf8");
  console.log(`build: Statistik ${key ? "aktiv (PostHog EU)" : "deaktiviert – POSTHOG_PROJECT_KEY nicht gesetzt"}.`);
}

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  for (const entry of PUBLIC_ENTRIES) {
    const src = path.join(ROOT, entry);
    if (!(await exists(src))) {
      throw new Error(`build: fehlt: ${entry}`);
    }
    await cp(src, path.join(DIST, entry), {
      recursive: true,
      filter: (source) => !EXCLUDE.has(path.basename(source)),
    });
  }

  await injectEnv(DIST);
  await injectAnalyticsKey(process.env);
  console.log(`build: ${PUBLIC_ENTRIES.length} Einträge nach dist/ kopiert.`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
