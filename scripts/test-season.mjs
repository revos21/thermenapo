#!/usr/bin/env node
// Tests für die Datumslogik des Saisongrußes (js/season.js). Aufruf: npm test
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { phaseFor, firstAdventDay, viennaToday } = require("../js/season.js");

let passed = 0;
function check(label, fn) {
  fn();
  passed++;
  if (process.env.VERBOSE) console.log("ok –", label);
}

// 1. Adventsonntag (Kirchenjahr), unabhängig berechnet: 4. Advent = Sonntag vor dem 25.12.
const EXPECTED_ADVENT = {
  2026: "11-29", 2027: "11-28", 2028: "12-03", 2029: "12-02", 2030: "12-01",
  2031: "11-30", 2032: "11-28", 2033: "11-27", 2034: "12-03", 2035: "12-02",
};

for (const [y, md] of Object.entries(EXPECTED_ADVENT)) {
  const year = Number(y);
  const [m, d] = md.split("-").map(Number);
  check(`Advent ${year}`, () => {
    const day = firstAdventDay(year);
    const actual = day <= 30 ? [11, day] : [12, day - 30];
    assert.deepEqual(actual, [m, d], `1. Advent ${year}`);
  });

  const dayBefore = m === 12 && d === 1 ? [11, 30] : m === 12 ? [12, d - 1] : [11, d - 1];
  check(`Tag vor Advent ${year}`, () => assert.equal(phaseFor(year, ...dayBefore), null));
  check(`Advent-Start ${year}`, () => assert.deepEqual(phaseFor(year, m, d), { phase: "advent", year }));
  check(`19.12. ${year}`, () => assert.equal(phaseFor(year, 12, 19).phase, "advent"));
  check(`20.12. ${year}`, () => assert.equal(phaseFor(year, 12, 20).phase, "weihnachten"));
  check(`28.12. ${year}`, () => assert.equal(phaseFor(year, 12, 28).phase, "weihnachten"));
  check(`29.12. ${year}`, () => assert.deepEqual(phaseFor(year, 12, 29), { phase: "neujahr", year: year + 1 }));
  check(`31.12. ${year}`, () => assert.deepEqual(phaseFor(year, 12, 31), { phase: "neujahr", year: year + 1 }));
  check(`1.1. ${year}`, () => assert.deepEqual(phaseFor(year, 1, 1), { phase: "neujahr", year }));
  check(`6.1. ${year}`, () => assert.deepEqual(phaseFor(year, 1, 6), { phase: "neujahr", year }));
  check(`7.1. ${year}`, () => assert.equal(phaseFor(year, 1, 7), null));
  check(`Sommer ${year}`, () => assert.equal(phaseFor(year, 7, 15), null));
  check(`26.11. ${year}`, () => assert.equal(phaseFor(year, 11, 26), null));
}

// Zeitzone: maßgeblich ist Österreich (MEZ = UTC+1 im Winter)
const at = (iso) => { const t = viennaToday(new Date(iso)); return phaseFor(t.y, t.m, t.d); };
check("19.12. 23:30 UTC = 20.12. Wien", () => assert.equal(at("2026-12-19T23:30:00Z").phase, "weihnachten"));
check("6.1. 22:59 UTC = 6.1. 23:59 Wien", () => assert.equal(at("2027-01-06T22:59:00Z").phase, "neujahr"));
check("6.1. 23:00 UTC = 7.1. Wien", () => assert.equal(at("2027-01-06T23:00:00Z"), null));
check("28.11.2026 23:00 UTC = 1. Advent Wien", () => assert.equal(at("2026-11-28T23:00:00Z").phase, "advent"));

console.log(`test-season: ${passed} Prüfungen bestanden.`);
