/**
 * Setzt umgebungsabhängige Werte in einen Website-Ordner ein (Standard: dist/ via scripts/build.mjs).
 *
 *   PARTNER_SHOP_URL  – Ziel des Partner-Webshops (vollständige https-URL)
 *
 * 1. _redirects mit erzwungenem Redirect `302!` (/webshop/ → Partner-URL bzw. /kontakt/)
 * 2. webshop/index.html – Meta-Refresh auf die Partner-URL (kein Inline-Skript wegen CSP)
 * 3. Shop-Buttons – bei gesetzter Variable direkt href="https://…" statt /webshop/
 *
 * Direkt aufrufbar:  node scripts/inject-env.mjs [ordner]
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SHOP_LINK_FILES = [
  "index.html",
  "ueber-uns/index.html",
  "leistungen/index.html",
  "team/index.html",
  "kontakt/index.html",
  "produkte/index.html",
  "produkte/kosmetik/index.html",
  "produkte/aromatherapie/index.html",
  "produkte/naturprodukte/index.html",
  "produkte/homoeopathie/index.html",
  "produkte/immunsystemstaerkung/index.html",
];

const WEBSHOP_HREF = 'href="/webshop/"';
const META_REFRESH_RE = /<meta http-equiv="refresh" content="[^"]*">/;
const LOCATION_SCRIPT_RE = /\s*<script>window\.location\.replace\([^)]*\);<\/script>\n?/;

function escapeAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// Nur vollständige https-URLs zulassen; normalisiert (WHATWG URL kodiert Sonderzeichen).
export function normalizeShopUrl(raw) {
  const value = (raw || "").trim();
  if (!value) return "";
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`PARTNER_SHOP_URL ist keine gültige URL: ${value}`);
  }
  if (url.protocol !== "https:") throw new Error("PARTNER_SHOP_URL muss mit https:// beginnen");
  return url.href;
}

function buildRedirects(partnerShopUrl) {
  const target = partnerShopUrl || "/kontakt/";
  // 302! = erzwingen, auch wenn webshop/index.html existiert (Netlify liefert statische Dateien sonst zuerst)
  return [`/webshop    ${target}    302!`, `/webshop/   ${target}    302!`, ""].join("\n");
}

async function updateWebshopPage(root, partnerShopUrl) {
  const file = path.join(root, "webshop", "index.html");
  let html = await readFile(file, "utf8");
  const target = partnerShopUrl ? escapeAttr(partnerShopUrl) : "../kontakt/";
  html = html.replace(META_REFRESH_RE, `<meta http-equiv="refresh" content="0;url=${target}">`);
  html = html.replace(LOCATION_SCRIPT_RE, "\n");
  await writeFile(file, html, "utf8");
}

async function updateShopLinks(root, partnerShopUrl) {
  if (!partnerShopUrl) return;
  const partnerHref = `href="${escapeAttr(partnerShopUrl)}"`;
  for (const relativePath of SHOP_LINK_FILES) {
    const file = path.join(root, relativePath);
    const html = await readFile(file, "utf8");
    if (html.includes(WEBSHOP_HREF)) await writeFile(file, html.replaceAll(WEBSHOP_HREF, partnerHref), "utf8");
  }
}

export async function injectEnv(root, env = process.env) {
  const partnerShopUrl = normalizeShopUrl(env.PARTNER_SHOP_URL);

  // _redirects ergänzen statt überschreiben (Build kann weitere Regeln enthalten)
  const redirectsFile = path.join(root, "_redirects");
  let existing = "";
  try {
    existing = await readFile(redirectsFile, "utf8");
  } catch { /* noch nicht vorhanden */ }
  const kept = existing.split("\n").filter((line) => line.trim() && !/^\/webshop\/?\s/.test(line));
  await writeFile(redirectsFile, [buildRedirects(partnerShopUrl).trim(), ...kept, ""].join("\n"), "utf8");

  await updateWebshopPage(root, partnerShopUrl);
  await updateShopLinks(root, partnerShopUrl);

  console.log(`inject-env: partner shop ${partnerShopUrl ? "enabled" : "fallback to /kontakt/"}; wrote _redirects.`);
  console.log(
    `inject-env: ${partnerShopUrl ? `direct links in ${SHOP_LINK_FILES.length} pages` : "shop links unchanged (/webshop/)"}; updated webshop/index.html.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  injectEnv(root).catch((error) => {
    console.error("inject-env failed:", error.message || error);
    process.exit(1);
  });
}
