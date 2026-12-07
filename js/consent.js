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
 */
(function (w) {
  'use strict';

  var cc = w.CookieConsent;
  if (!cc) return;

  var REVISION = 1;

  function apply() {
    var analytics = w.TAAnalytics;
    if (!analytics) return;
    if (cc.acceptedCategory('analytics')) analytics.enable();
    else analytics.disable();
  }

  var statsConfigured = !!(w.TAAnalytics && w.TAAnalytics.isConfigured());

  cc.run({
    revision: REVISION,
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
          reloadPage: true
        },
        services: {
          googlemaps: { label: 'Google Maps – Kartenansicht' }
        }
      }
    },

    onConsent: apply,
    onChange: apply,

    language: {
      default: 'de',
      translations: {
        de: {
          consentModal: {
            title: 'Ihre Privatsphäre ist uns wichtig',
            description:
              'Wir verwenden technisch notwendige Speicherungen, damit diese Website funktioniert. ' +
              'Mit Ihrer Einwilligung nutzen wir zusätzlich eine <strong>Statistik</strong> (PostHog, Server in der EU), ' +
              'um zu verstehen, welche Inhalte hilfreich sind, und laden <strong>Google Maps</strong> für die Kartenansicht. ' +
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
                    { name: 'promo-… (lokaler Speicher)', zweck: 'Merkt sich, dass Sie einen Hinweis geschlossen haben', dauer: 'bis zur Löschung im Browser' }
                  ]
                }
              },
              {
                title: 'Statistik',
                description:
                  'Mit PostHog (PostHog, Inc., USA; Datenverarbeitung auf Servern in Frankfurt am Main, EU) erfassen wir pseudonymisiert, ' +
                  'welche Seiten aufgerufen und welche Elemente angeklickt werden (z. B. „Anrufen“ oder „Route planen“) und über welche ' +
                  'Quelle Besucherinnen und Besucher kommen – auch über KI-Assistenten wie ChatGPT. Es werden keine Formularinhalte ' +
                  'und keine Sitzungsaufzeichnungen erfasst, IP-Adressen werden nicht gespeichert.' +
                  (statsConfigured ? '' : ' <em>(derzeit nicht aktiv)</em>'),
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
  });
})(window);
