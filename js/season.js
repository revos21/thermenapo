/*
 * Saisongruß – Advent, Weihnachten, Neujahr. Läuft jedes Jahr automatisch, ohne Wartung.
 *
 *   Advent       1. Adventsonntag (Sonntag zwischen 27.11. und 3.12.) bis 19.12.
 *   Weihnachten  20.12. bis 28.12.
 *   Neujahr      29.12. bis 6.1. (einschließlich)
 *
 * Maßgeblich ist das Datum in Österreich (Europe/Vienna), unabhängig von der Zeitzone des Geräts.
 * Einbindung: direkt nach </header> als synchrones <script>. Das Band wird vor dem ersten
 * Rendern eingefügt (kein Layout-Sprung) und steht nicht im statischen HTML (keine Indexierung
 * von „Frohe Weihnachten“ im Sommer).
 *
 * Vorschau/Test:  ?saison=advent | weihnachten | neujahr | aus
 *                 ?saison-datum=2027-12-24
 * Texte ändern:   nur im Objekt CONFIG unten.
 */
(function (root) {
  'use strict';

  var CONFIG = {
    phases: {
      advent: {
        title: 'Eine besinnliche Adventszeit',
        text: 'wünscht Ihnen Ihr Team der Thermen Apotheke'
      },
      weihnachten: {
        title: 'Frohe Weihnachten',
        text: 'und erholsame Feiertage wünscht Ihnen Ihr Team der Thermen Apotheke'
      },
      neujahr: {
        title: 'Happy New Year!',
        //   = geschütztes Leerzeichen: „für 2027 –“ bleibt beim Zeilenumbruch zusammen
        text: 'Alles Gute und vor allem Gesundheit für {jahr} – Ihr Team der Thermen Apotheke'
      }
    },
    /* Optional: Hinweis auf Feiertags-Öffnungszeiten, z. B.
       holidayNote: { label: 'Öffnungszeiten an den Feiertagen', href: '/kontakt/#oeffnungszeiten' } */
    holidayNote: null
  };

  /* ---------- reine Datumslogik (auch in Node testbar) ---------- */

  function firstAdventDay(year) {
    // 1. Adventsonntag = erster Sonntag ab dem 27. November
    var weekday = new Date(Date.UTC(year, 10, 27)).getUTCDay(); // 0 = Sonntag
    return 27 + ((7 - weekday) % 7); // Tag im November (27..30) oder >30 = Dezember
  }

  // month: 1-12. Liefert { phase, year } oder null. year = Jahr für den Neujahrsgruß.
  function phaseFor(year, month, day) {
    var key = month * 100 + day;
    var adventDay = firstAdventDay(year);
    var adventKey = adventDay <= 30 ? 1100 + adventDay : 1200 + (adventDay - 30);

    if (key >= adventKey && key <= 1219) return { phase: 'advent', year: year };
    if (key >= 1220 && key <= 1228) return { phase: 'weihnachten', year: year };
    if (key >= 1229 && key <= 1231) return { phase: 'neujahr', year: year + 1 };
    if (key >= 101 && key <= 106) return { phase: 'neujahr', year: year };
    return null;
  }

  function viennaToday(now) {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(now);
      var get = function (type) {
        for (var i = 0; i < parts.length; i++) if (parts[i].type === type) return Number(parts[i].value);
        return NaN;
      };
      var y = get('year'), m = get('month'), d = get('day');
      if (y && m && d) return { y: y, m: m, d: d };
    } catch (e) { /* ältere Browser: lokales Datum */ }
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { phaseFor: phaseFor, firstAdventDay: firstAdventDay, viennaToday: viennaToday, CONFIG: CONFIG };
    return;
  }

  /* ---------- Browser ---------- */

  var doc = root.document;
  var script = doc.currentScript;
  if (!script || !script.parentNode) return;

  var params;
  try { params = new URLSearchParams(root.location.search); } catch (e) { params = null; }
  var forcedPhase = params && params.get('saison');
  var forcedDate = params && params.get('saison-datum');
  var isPreview = !!(forcedPhase || forcedDate);

  var today = viennaToday(new Date());
  if (forcedDate && /^\d{4}-\d{2}-\d{2}$/.test(forcedDate)) {
    var p = forcedDate.split('-');
    today = { y: Number(p[0]), m: Number(p[1]), d: Number(p[2]) };
  }

  var current = phaseFor(today.y, today.m, today.d);
  if (forcedPhase === 'aus') current = null;
  else if (forcedPhase && CONFIG.phases[forcedPhase]) {
    current = { phase: forcedPhase, year: forcedPhase === 'neujahr' && today.m === 12 ? today.y + 1 : today.y };
  }
  if (!current) return;

  var storageKey = 'season-dismissed-' + current.phase + '-' + current.year;
  if (!isPreview) {
    try { if (root.localStorage.getItem(storageKey) === '1') return; } catch (e) { /* privater Modus */ }
  }

  var copy = CONFIG.phases[current.phase];
  var sub = copy.text.replace('{jahr}', String(current.year));

  var STAR = 'M0-6C.5-1.6 1.6-.5 6 0 1.6.5.5 1.6 0 6-.5 1.6-1.6.5-6 0-1.6-.5-.5-1.6 0-6Z';

  // Sternanis: acht Fruchtblätter mit leicht unregelmäßiger Länge (wirkt gezeichnet statt konstruiert)
  function aniseSvg() {
    var lengths = [17.5, 18.6, 17.2, 18.2, 17.8, 16.9, 18.4, 17.4];
    var tilt = [0, 2, -1.5, 1, -2, 1.5, -1, 2.5];
    var g = '';
    for (var i = 0; i < 8; i++) {
      var l = lengths[i];
      var w = 4.1;
      g += '<g transform="rotate(' + (i * 45 + tilt[i]) + ')">' +
        '<path d="M0 -2.6C' + w + ' -6 ' + (w - 0.4) + ' ' + (-l + 5) + ' 0 ' + (-l) +
        'C' + (-(w - 0.4)) + ' ' + (-l + 5) + ' ' + (-w) + ' -6 0 -2.6Z"/>' +
        '<ellipse cx="0" cy="' + (-(l * 0.52)).toFixed(1) + '" rx="1.25" ry="2.3" class="season-anise-seed"/>' +
        '</g>';
    }
    return '<svg class="season-ornament season-anise" viewBox="-21 -21 42 42" aria-hidden="true" focusable="false">' +
      '<g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round">' + g +
      '<circle r="2.1"/></g></svg>';
  }

  function starsSvg() {
    return '<svg class="season-ornament season-stars" viewBox="0 0 46 28" aria-hidden="true" focusable="false">' +
      '<path class="season-star" transform="translate(9 17) scale(1.05)" d="' + STAR + '"/>' +
      '<path class="season-star" transform="translate(26 8) scale(.7)" d="' + STAR + '"/>' +
      '<path class="season-star" transform="translate(39 20) scale(.55)" d="' + STAR + '"/>' +
      '</svg>';
  }

  var note = '';
  if (CONFIG.holidayNote && CONFIG.holidayNote.href) {
    note = '<a class="season-ribbon-link" href="' + CONFIG.holidayNote.href + '">' + CONFIG.holidayNote.label + '</a>';
  }

  var ribbon = doc.createElement('aside');
  ribbon.className = 'season-ribbon season-ribbon--' + current.phase;
  ribbon.setAttribute('aria-label', 'Saisongruß');
  ribbon.innerHTML =
    '<div class="season-ribbon-inner">' +
      aniseSvg() +
      '<p class="season-ribbon-text">' +
        '<span class="season-ribbon-title"></span>' +
        '<span class="season-ribbon-sub"></span>' +
      '</p>' +
      starsSvg() +
      note +
      '<button type="button" class="season-ribbon-close" aria-label="Gruß ausblenden">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><path d="M18 6L6 18M6 6l12 12"/></svg>' +
      '</button>' +
    '</div>';
  // Texte als textContent setzen (kein HTML aus der Konfiguration interpretieren)
  ribbon.querySelector('.season-ribbon-title').textContent = copy.title;
  ribbon.querySelector('.season-ribbon-sub').textContent = sub;

  script.parentNode.insertBefore(ribbon, script);

  var closeBtn = ribbon.querySelector('.season-ribbon-close');
  closeBtn.addEventListener('click', function () {
    try { root.localStorage.setItem(storageKey, '1'); } catch (e) { /* ignorieren */ }
    try {
      doc.dispatchEvent(new CustomEvent('ta:track', { detail: { event: 'gruss_geschlossen', props: { phase: current.phase } } }));
    } catch (e) { /* ignorieren */ }

    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var main = doc.querySelector('main');
    function remove() {
      if (ribbon.parentNode) ribbon.parentNode.removeChild(ribbon);
      if (main) {
        // <main> hat für den Skip-Link bereits tabindex="-1" → nur entfernen, was hier gesetzt wurde
        var addedTabindex = !main.hasAttribute('tabindex');
        if (addedTabindex) main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
        if (addedTabindex) {
          main.addEventListener('blur', function () { main.removeAttribute('tabindex'); }, { once: true });
        }
      }
    }
    if (reduce) { remove(); return; }
    ribbon.style.maxHeight = ribbon.offsetHeight + 'px';
    // Reflow erzwingen, dann zuklappen
    void ribbon.offsetHeight;
    ribbon.classList.add('is-closing');
    root.setTimeout(remove, 380);
  });
})(this);
