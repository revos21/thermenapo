#!/usr/bin/env node
/**
 * Schreibt die maschinenlesbare KI-Herkunftsangabe (IPTC DigitalSourceType, XMP)
 * in alle ausgelieferten WebP-Varianten der KI-generierten bzw. KI-bearbeiteten Fotos.
 *
 * Hintergrund: Die PNG-Originale enthalten C2PA-Metadaten (OpenAI). Beim Erzeugen der
 * WebP-Varianten gehen diese verloren. Google & Co. lesen u. a. IPTC DigitalSourceType.
 *
 * Voraussetzung: exiftool (macOS: `brew install exiftool`)
 * Aufruf:        node scripts/tag-ai-images.mjs        (nach jeder neuen WebP-Erzeugung erneut ausführen)
 * Prüfen:        exiftool -XMP-iptcExt:DigitalSourceType assets/images/team/*.webp
 *
 * Neue KI-Bilder hier eintragen. Ein sichtbares .ai-badge im HTML nur bei KI-generierten oder inhaltlich
 * täuschend veränderten Bildern; rein stilistisch bearbeitete Fotos ohne Badge (README, Abschnitt KI-Kennzeichnung).
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const IPTC = "http://cv.iptc.org/newscodes/digitalsourcetype/";
const SOURCE_TYPE = {
  // echtes Foto, mit generativer KI (stilistisch) bearbeitet
  modified: `${IPTC}compositeWithTrainedAlgorithmicMedia`,
  // vollständig mit generativer KI erzeugt
  generated: `${IPTC}trainedAlgorithmicMedia`,
};

// Verzeichnis -> { Dateiname-Präfix: Einstufung }
const IMAGES = {
  "assets/images/team": {
    AnnaWeinzettel: "modified", AnnaWurzer: "modified", DorisPieler: "modified",
    ElisabethKoenigshofer: "modified", JuliaHoefler: "modified", LaraGaishofer: "modified",
    MadeleineSchlacher: "modified", RaberCarina: "modified", RetterKarina: "modified",
  },
  "assets/images/interior/inside": {
    AnnaundKollegin: "modified",
    ApoProdukte: "modified",
    ApoTeewand: "modified",
    ApoSonnencreme: "modified",
    ApoAromaTherapie: "modified",
    ApoImmunsystem: "generated",
  },
  "assets/images/interior/outside": { ApoOutside: "modified" },
  "assets/images/topics": { HeroPage2: "modified" },
};

const root = process.cwd();
let count = 0;

for (const [dir, entries] of Object.entries(IMAGES)) {
  const files = readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".webp"));
  for (const [prefix, kind] of Object.entries(entries)) {
    const targets = files.filter((f) => f.startsWith(`${prefix}-`));
    if (!targets.length) throw new Error(`Keine WebP-Varianten für ${dir}/${prefix} gefunden`);
    for (const file of targets) {
      const label = kind === "generated" ? "Mit KI generiertes Bild" : "Foto mit KI bearbeitet";
      execFileSync("exiftool", [
        "-overwrite_original",
        "-q",
        `-XMP-iptcExt:DigitalSourceType=${SOURCE_TYPE[kind]}`,
        `-XMP-dc:Description-de=${label}`,
        `-XMP-photoshop:Credit=Thermen Apotheke Bad Waltersdorf – ${label}`,
        path.join(root, dir, file),
      ]);
      count++;
    }
  }
}

console.log(`tag-ai-images: ${count} WebP-Dateien mit IPTC DigitalSourceType versehen.`);
