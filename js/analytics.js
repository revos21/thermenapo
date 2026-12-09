/*
 * Statistik mit PostHog Cloud EU (Server in Frankfurt) – lädt NUR nach Einwilligung
 * in die Kategorie „Statistik“ (js/consent.js ruft TAAnalytics.enable()/disable()).
 *
 * - Anfragen laufen über den eigenen Proxy /ingest (netlify.toml) → keine Drittanbieter-Requests,
 *   CSP bleibt 'self'.
 * - Keine Sitzungsaufzeichnungen, keine Formularinhalte, keine Personenprofile.
 * - IP-Adressen: im PostHog-Projekt „Discard client IP data“ aktivieren (siehe README).
 * - Der Projekt-Schlüssel wird beim Build aus POSTHOG_PROJECT_KEY eingesetzt; ohne Schlüssel bleibt alles aus.
 *
 * Eigene Events:
 *   anruf_klick, email_klick, route_klick, nachtdienst_klick, shop_klick, karte_geladen,
 *   promo_aktion, gruss_geschlossen, kontaktformular_gesendet, ki_besuch
 * Eigene Eigenschaften:
 *   ki_quelle (Sitzung), ki_erstquelle (erster Besuch über einen KI-Assistenten)
 */
(function (w, d) {
  'use strict';

  var KEY = '__POSTHOG_PROJECT_KEY__';
  var CONFIGURED = /^phc_/.test(KEY);
  var started = false;

  // Bekannte KI-Assistenten (Referrer-Host oder utm_source)
  var AI_SOURCES = [
    ['chatgpt', /(^|\.)(chatgpt\.com|chat\.openai\.com)$/],
    ['perplexity', /(^|\.)perplexity\.ai$/],
    ['gemini', /(^|\.)(gemini\.google\.com|bard\.google\.com)$/],
    ['copilot', /(^|\.)(copilot\.microsoft\.com|copilot\.cloud\.microsoft)$/],
    ['claude', /(^|\.)claude\.ai$/],
    ['mistral', /(^|\.)chat\.mistral\.ai$/],
    ['deepseek', /(^|\.)chat\.deepseek\.com$/],
    ['grok', /(^|\.)grok\.com$/],
    ['meta_ai', /(^|\.)meta\.ai$/],
    ['you', /(^|\.)you\.com$/]
  ];

  function detectAiSource() {
    var candidates = [];
    try {
      var utm = new URLSearchParams(w.location.search).get('utm_source');
      if (utm) candidates.push(utm.toLowerCase().replace(/^https?:\/\//, '').split('/')[0]);
    } catch (e) { /* ignorieren */ }
    try {
      if (d.referrer) {
        var host = new URL(d.referrer).hostname.toLowerCase();
        if (host !== w.location.hostname) candidates.push(host);
      }
    } catch (e) { /* ignorieren */ }
    for (var i = 0; i < candidates.length; i++) {
      for (var j = 0; j < AI_SOURCES.length; j++) {
        if (AI_SOURCES[j][1].test(candidates[i]) || candidates[i] === AI_SOURCES[j][0]) return AI_SOURCES[j][0];
      }
    }
    return null;
  }

  // Offizieller PostHog-Ladeschnipsel (als Datei statt inline → CSP-konform).
  // Legt einen Stub an, der Aufrufe puffert, bis /ingest/static/array.js geladen ist.
  function installStub() {
    var ph = w.posthog = w.posthog || [];
    if (ph.__SV) return ph;
    ph._i = [];
    ph.init = function (key, config, name) {
      function stub(target, method) {
        var parts = method.split('.');
        if (parts.length === 2) { target = target[parts[0]]; method = parts[1]; }
        target[method] = function () { target.push([method].concat(Array.prototype.slice.call(arguments, 0))); };
      }
      var script = d.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = config.api_host + '/static/array.js';
      d.head.appendChild(script);

      var instance = ph;
      if (name !== undefined) { instance = ph[name] = []; } else { name = 'posthog'; }
      instance.people = instance.people || [];
      instance.toString = function (noStub) {
        var s = 'posthog';
        if (name !== 'posthog') s += '.' + name;
        if (!noStub) s += ' (stub)';
        return s;
      };
      instance.people.toString = function () { return instance.toString(1) + '.people (stub)'; };
      var methods = ('capture register register_once register_for_session unregister unregister_for_session ' +
        'identify reset get_distinct_id get_session_id set_config opt_in_capturing opt_out_capturing ' +
        'has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing on loadToolbar debug').split(' ');
      for (var i = 0; i < methods.length; i++) stub(instance, methods[i]);
      ph._i.push([key, config, name]);
    };
    ph.__SV = 1;
    return ph;
  }

  function capture(event, props) {
    if (!started || !w.posthog || typeof w.posthog.capture !== 'function') return;
    w.posthog.capture(event, props || {});
  }

  // Letzte Sicherung: PostHog prüft jedes Ereignis (auch automatische wie Seitenwechsel, Klicks,
  // Heatmap, „Seite verlassen“) unmittelbar vor dem Erfassen gegen die AKTUELL gespeicherte
  // Einwilligung (Prüffunktion aus js/consent.js). Greift auch dann, wenn diese Seite vom Widerruf
  // nichts mitbekommen hat – z. B. in einem anderen Tab oder nach dem Zurück-Button (bfcache).
  var consentCheck = null;
  function beforeSend(event) {
    if (!consentCheck || consentCheck()) return event;
    w.setTimeout(disable, 0);
    return null;
  }

  function enable() {
    if (!CONFIGURED) return;
    if (started) {
      // erneute Zustimmung auf derselben Seite (nach Widerruf)
      if (w.posthog && w.posthog.set_config) w.posthog.set_config({ disable_persistence: false, autocapture: true, capture_pageleave: true });
      if (w.posthog && w.posthog.opt_in_capturing) w.posthog.opt_in_capturing();
      return;
    }
    started = true;
    installStub().init(KEY, {
      api_host: '/ingest',
      ui_host: 'https://eu.posthog.com',
      person_profiles: 'identified_only',
      persistence: 'localStorage+cookie',
      cookie_expiration: 182,
      secure_cookie: w.location.protocol === 'https:',
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      enable_heatmaps: true,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_feature_flags: true,
      mask_all_text: false,
      before_send: beforeSend
    });

    var source = detectAiSource();
    if (source) {
      w.posthog.register_for_session({ ki_quelle: source });
      w.posthog.register_once({ ki_erstquelle: source });
      capture('ki_besuch', { ki_quelle: source, landeseite: w.location.pathname });
    }
    if (/^\/kontakt\/danke\/?$/.test(w.location.pathname)) capture('kontaktformular_gesendet');
  }

  // Entfernt PostHog-Cookies (alle Domain-Varianten) und Browser-Speicher-Einträge.
  // keepOptOut: Die Opt-out-Markierung bleibt bis zum nächsten Seitenaufruf stehen, damit die
  // bereits geladene PostHog-Instanz auf dieser Seite nichts mehr sendet (auch kein $pageleave).
  function purgeStorage(keepOptOut) {
    var isPh = function (name) { return /^(ph_|__ph_)/.test(name) && !(keepOptOut && /^__ph_opt_in_out_/.test(name)); };
    var host = w.location.hostname;
    var domains = [''];
    var parts = host.split('.');
    for (var i = 0; i < parts.length - 1; i++) {
      var dom = parts.slice(i).join('.');
      domains.push('; domain=' + dom, '; domain=.' + dom);
    }
    d.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (!name || !isPh(name)) return;
      domains.forEach(function (domain) {
        d.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domain + '; SameSite=Lax';
      });
    });
    [w.localStorage, w.sessionStorage].forEach(function (store) {
      try {
        for (var k = store.length - 1; k >= 0; k--) {
          var key = store.key(k);
          if (key && isPh(key)) store.removeItem(key);
        }
      } catch (e) { /* Speicher nicht verfügbar */ }
    });
  }

  // Wird bei Widerruf UND bei jedem Seitenaufruf ohne Statistik-Einwilligung aufgerufen (js/consent.js).
  function disable() {
    if (started && w.posthog) {
      if (w.posthog.opt_out_capturing) w.posthog.opt_out_capturing();
      // Persistenz abschalten: PostHog löscht seine Cookies/Speicher und legt keine neuen an
      if (w.posthog.set_config) w.posthog.set_config({ disable_persistence: true, autocapture: false, capture_pageleave: false });
      purgeStorage(true);
      return;
    }
    purgeStorage(false);
  }

  // ---- Klick-Auswertung (ein zentraler Listener, ohne Formularinhalte) ----
  function areaOf(el) {
    if (el.closest('header')) return 'header';
    if (el.closest('footer')) return 'footer';
    if (el.closest('.promo-modal')) return 'popup';
    var section = el.closest('section');
    if (section && section.id) return section.id;
    return 'inhalt';
  }

  d.addEventListener('click', function (e) {
    if (!started) return;
    var el = e.target instanceof Element ? e.target.closest('a, button') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var props = { bereich: areaOf(el), text: (el.textContent || '').trim().slice(0, 60) };

    if (href.indexOf('tel:') === 0) capture('anruf_klick', props);
    else if (href.indexOf('mailto:') === 0) capture('email_klick', props);
    else if (/apothekerkammer\.at\/apothekensuche/.test(href)) capture('nachtdienst_klick', props);
    else if (/google\.[a-z.]+\/maps|maps\.apple\.com/.test(href)) capture('route_klick', props);
    else if (el.hasAttribute('data-map-open')) { props.anbieter = el.getAttribute('data-map-open'); capture('route_klick', props); }
    else if (el.hasAttribute('data-map-load')) capture('karte_geladen', props);
    else if (el.classList.contains('partner-shop-btn') || el.classList.contains('health-card-shop') || /\/webshop\/?$/.test(href)) capture('shop_klick', props);
    else if (el.hasAttribute('data-promo-dismiss')) capture('promo_aktion', props);
  }, true);

  // Events anderer Skripte (z. B. Saisongruß): document.dispatchEvent(new CustomEvent('ta:track', { detail: { event, props } }))
  d.addEventListener('ta:track', function (e) {
    if (e.detail && e.detail.event) capture(e.detail.event, e.detail.props);
  });

  w.TAAnalytics = {
    enable: enable,
    disable: disable,
    capture: capture,
    isConfigured: function () { return CONFIGURED; },
    setConsentCheck: function (fn) { consentCheck = typeof fn === 'function' ? fn : null; },
    isActive: function () { return started; }
  };
})(window, document);
