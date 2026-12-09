/*
 * Einwilligungsmanagement (CookieConsent v3, MIT, lokal unter js/vendor/ – kein externes CDN).
 *
 * Rechtsrahmen: § 165 Abs. 3 TKG 2021, Art. 6 Abs. 1 lit. a und Art. 7 DSGVO; Praxis von
 * Datenschutzbehörde und BVwG (u. a. ORF-Verfahren): „Alle ablehnen“ gleichwertig auf der ersten Ebene,
 * nichts vorausgewählt, Widerruf jederzeit über „Cookie-Einstellungen“ im Footer.
 *
 * Kategorien:
 *   necessary – immer aktiv (Speicherung der Entscheidung, ausgeblendete Hinweise)
 *   analytics – PostHog Cloud EU (js/analytics.js)
 *   external  – Google Maps (Kartenansicht, js/script.js)
 *
 * Bei Änderungen an Kategorien/Diensten REVISION erhöhen → alle Besucher werden neu gefragt.
 * Statistik an/aus: allein über die Netlify-Variable POSTHOG_PROJECT_KEY. Ohne Schlüssel bietet das Banner
 * keine Statistik an (und die Datenschutzerklärung sagt „keine Webanalyse“, siehe scripts/build.mjs);
 * beim Ein- oder Ausschalten werden alle Besucher automatisch neu gefragt.
 */
(function (w) {
  'use strict';

  var cc = w.CookieConsent;
  if (!cc) return;

  var d = w.document;
  var REVISION = 1;
  var CONSENT_COOKIE = 'ta_consent';

  function apply() {
    var analytics = w.TAAnalytics;
    if (analytics) {
      if (cc.acceptedCategory('analytics')) analytics.enable();
      else analytics.disable();
    }
    afterDecision();
  }

  /* ---- Entscheidung über Seiten und Tabs hinweg synchron halten ----
     Ändert sich die Entscheidung außerhalb dieser Seite, liefe hier sonst der alte Stand weiter:
     - Zurück-Button: Der Browser holt die vorige Seite samt laufendem PostHog/Karte aus dem
       Zurück-Cache (bfcache), obwohl inzwischen auf einer anderen Seite widerrufen wurde.
     - Zweiter Tab: Widerruf in Tab B, Tab A trackt weiter (z. B. „Seite verlassen“-Event).
     Dann Statistik sofort stoppen und die Seite mit dem aktuellen Stand neu laden – außer der
     Besucher hat gerade etwas in ein Formular eingegeben (Eingaben gehen nicht verloren; der
     Rest wird beim nächsten Seitenaufruf angewendet). */
  var seenConsent = null;
  var channel = null;

  function readConsentCookie() {
    var m = d.cookie.match(new RegExp('(?:^|;\\s*)' + CONSENT_COOKIE + '=([^;]*)'));
    return m ? m[1] : '';
  }

  function cookieAllowsAnalytics(raw) {
    try { return JSON.parse(decodeURIComponent(raw)).categories.indexOf('analytics') !== -1; } catch (e) { return false; }
  }

  function hasFormInput() {
    var fields = d.querySelectorAll('form input:not([type=hidden]):not([name=bot-field]), form textarea');
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if ((f.type === 'checkbox' || f.type === 'radio') ? f.checked !== f.defaultChecked : f.value !== f.defaultValue) return true;
    }
    return false;
  }

  function syncWithStoredDecision() {
    var now = readConsentCookie();
    if (seenConsent === null || now === seenConsent) return;
    seenConsent = now;
    if (!cookieAllowsAnalytics(now) && w.TAAnalytics) w.TAAnalytics.disable();
    if (!hasFormInput()) w.location.reload();
  }

  function afterDecision() {
    var previous = seenConsent;
    seenConsent = readConsentCookie();
    // Andere offene Tabs informieren (nur ein Signal zwischen Tabs, es wird nichts gespeichert)
    if (channel && previous !== null && previous !== seenConsent) {
      try { channel.postMessage('consent-changed'); } catch (e) { /* ignorieren */ }
    }
  }

  // Prüffunktion für PostHog (before_send in js/analytics.js): Statistik nur, solange das
  // gespeicherte Cookie sie erlaubt
  if (w.TAAnalytics && w.TAAnalytics.setConsentCheck) {
    w.TAAnalytics.setConsentCheck(function () { return cookieAllowsAnalytics(readConsentCookie()); });
  }

  // Widerruf von „Externe Medien“: Seite neu laden, damit die Karte verschwindet. Bewusst selbst
  // und leicht verzögert (statt autoClear.reloadPage), damit die Nachricht an andere Tabs vorher
  // sicher zugestellt wird.
  function onChange(detail) {
    apply();
    var changed = (detail && detail.changedCategories) || [];
    if (changed.indexOf('external') !== -1 && !cc.acceptedCategory('external')) {
      w.setTimeout(function () { w.location.reload(); }, 250);
    }
  }

  try {
    channel = new BroadcastChannel('ta-consent');
    channel.onmessage = syncWithStoredDecision;
  } catch (e) { channel = null; }
  w.addEventListener('pageshow', function (e) { if (e.persisted) syncWithStoredDecision(); });
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'visible') syncWithStoredDecision(); });

  var statsConfigured = !!(w.TAAnalytics && w.TAAnalytics.isConfigured());

  var config = {
    // eigene Versionsnummer je Kombination aus REVISION und Statistik an/aus → Umschalten fragt alle neu
    revision: REVISION * 2 + (statsConfigured ? 1 : 0),
    hideFromBots: true,
    disablePageInteraction: false,
    autoClearCookies: true,
    manageScriptTags: false,

    cookie: {
      name: 'ta_consent',
      expiresAfterDays: 182,
      sameSite: 'Lax'
    },

    guiOptions: {
      consentModal: {
        layout: 'box wide',
        position: 'bottom left',
        equalWeightButtons: true,
        flipButtons: false
      },
      preferencesModal: {
        layout: 'box',
        equalWeightButtons: true,
        flipButtons: false
      }
    },

    categories: {
      necessary: {
        enabled: true,
        readOnly: true
      },
      analytics: {
        autoClear: {
          cookies: [{ name: /^ph_/ }],
          reloadPage: false
        },
        services: {
          posthog: { label: 'PostHog – Statistik (Server in Frankfurt, EU)' }
        }
      },
      external: {
        autoClear: {
          cookies: [],
          reloadPage: false // Neuladen übernimmt onChange (verzögert, siehe oben)
        },
        services: {
          googlemaps: { label: 'Google Maps – Kartenansicht' }
        }
      }
    },

    onConsent: apply,
    onChange: onChange,

    language: {
      default: 'de',
      translations: {
        de: {
          consentModal: {
            title: 'Ihre Privatsphäre ist uns wichtig',
            description:
              'Wir verwenden technisch notwendige Speicherungen, damit diese Website funktioniert. ' +
              (statsConfigured
                ? 'Mit Ihrer Einwilligung nutzen wir zusätzlich eine <strong>Statistik</strong> (PostHog, Server in der EU), ' +
                  'um zu verstehen, welche Inhalte hilfreich sind, und laden <strong>Google Maps</strong> für die Kartenansicht. '
                : 'Mit Ihrer Einwilligung laden wir zusätzlich <strong>Google Maps</strong> für die Kartenansicht. ') +
              'Sie können Ihre Entscheidung jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern.',
            acceptAllBtn: 'Alle akzeptieren',
            acceptNecessaryBtn: 'Alle ablehnen',
            showPreferencesBtn: 'Einstellungen',
            footer: '<a href="/datenschutz/">Datenschutz</a><a href="/impressum/">Impressum</a>'
          },
          preferencesModal: {
            title: 'Cookie- und Datenschutzeinstellungen',
            acceptAllBtn: 'Alle akzeptieren',
            acceptNecessaryBtn: 'Alle ablehnen',
            savePreferencesBtn: 'Auswahl speichern',
            closeIconLabel: 'Schließen',
            serviceCounterLabel: 'Dienst|Dienste',
            sections: [
              {
                title: 'Ihre Wahl',
                description:
                  'Hier entscheiden Sie, welche optionalen Dienste wir verwenden dürfen. Die Einwilligung ist freiwillig, ' +
                  'die Website funktioniert auch ohne. Sie können sie jederzeit mit Wirkung für die Zukunft widerrufen.'
              },
              {
                title: 'Technisch notwendig <span class="pm__badge">Immer aktiv</span>',
                description:
                  'Speichern Ihre Einwilligungsentscheidung sowie Einstellungen, die Sie selbst auslösen ' +
                  '(z. B. ausgeblendete Hinweise). Diese Speicherungen sind für den Betrieb der Website erforderlich.',
                linkedCategory: 'necessary',
                cookieTable: {
                  caption: 'Gespeicherte Informationen',
                  headers: { name: 'Name', zweck: 'Zweck', dauer: 'Dauer' },
                  body: [
                    { name: 'ta_consent (Cookie)', zweck: 'Speichert Ihre Einwilligungsentscheidung', dauer: '6 Monate' },
                    { name: 'season-dismissed-… (lokaler Speicher)', zweck: 'Merkt sich, dass Sie den Saisongruß ausgeblendet haben', dauer: 'bis zur Löschung im Browser' },
                    { name: 'promo-… (lokaler Speicher)', zweck: 'Merkt sich, dass Sie einen Hinweis geschlossen haben', dauer: 'bis zur Löschung im Browser' },
                    { name: '__ph_opt_in_out_… (lokaler Speicher)', zweck: 'Nur nach einem Widerruf: verhindert, dass die gerade geöffnete Seite noch Statistikdaten sendet; enthält keine Kennung', dauer: 'bis zum nächsten Seitenaufruf' }
                  ]
                }
              },
              {
                title: 'Statistik',
                description:
                  'Mit PostHog (PostHog, Inc., USA; Datenverarbeitung auf Servern in Frankfurt am Main, EU) erfassen wir pseudonymisiert, ' +
                  'welche Seiten aufgerufen und welche Elemente angeklickt werden (z. B. „Anrufen“ oder „Route planen“) und über welche ' +
                  'Quelle Besucherinnen und Besucher kommen – auch über KI-Assistenten wie ChatGPT. Es werden keine Formularinhalte ' +
                  'und keine Sitzungsaufzeichnungen erfasst, IP-Adressen werden nicht gespeichert.',
                linkedCategory: 'analytics',
                cookieTable: {
                  caption: 'Gespeicherte Informationen',
                  headers: { name: 'Name', zweck: 'Zweck', dauer: 'Dauer' },
                  body: [
                    { name: 'ph_…_posthog (Cookie und lokaler Speicher)', zweck: 'Pseudonyme Kennung für Besuch und Sitzung', dauer: '6 Monate' },
                    { name: 'ph_…_window_id, ph_…_primary_window_exists (Sitzungsspeicher)', zweck: 'Zuordnung von Seitenaufrufen zu einem Browserfenster', dauer: 'bis zum Schließen des Tabs' }
                  ]
                }
              },
              {
                title: 'Externe Medien',
                description:
                  'Lädt die eingebettete Karte von Google Maps (Google Ireland Limited, Irland; Google LLC, USA). ' +
                  'Dabei werden Daten wie Ihre IP-Adresse an Google übermittelt, Google kann eigene Cookies setzen.',
                linkedCategory: 'external'
              },
              {
                title: 'Weitere Informationen',
                description:
                  'Details finden Sie in unserer <a href="/datenschutz/">Datenschutzerklärung</a>. ' +
                  'Fragen richten Sie bitte an <a href="mailto:office@thermen-apo.at">office@thermen-apo.at</a>.'
              }
            ]
          }
        }
      }
    }
  };

  // Statistik nicht eingerichtet (kein Schlüssel): Kategorie, Abschnitt und Tabellenzeile weglassen –
  // es wird nur um Einwilligung für Dienste gebeten, die tatsächlich eingesetzt werden.
  if (!statsConfigured) {
    delete config.categories.analytics;
    var prefs = config.language.translations.de.preferencesModal;
    prefs.sections = prefs.sections.filter(function (s) { return s.linkedCategory !== 'analytics'; });
    prefs.sections.forEach(function (s) {
      if (s.cookieTable) s.cookieTable.body = s.cookieTable.body.filter(function (r) { return r.name.indexOf('__ph_') !== 0; });
    });
  }

  cc.run(config);

  // Stand beim Laden merken (auch „noch keine Entscheidung“), falls onConsent nicht ausgelöst wurde
  if (seenConsent === null) seenConsent = readConsentCookie();
})(window);
