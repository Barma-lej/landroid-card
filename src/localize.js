// Borrowed from:
// https://github.com/custom-cards/boilerplate-card/blob/master/src/localize/localize.ts

// Sorted alphabetically
import * as ar from './translations/ar.json';
import * as cs from './translations/cs.json';
import * as da from './translations/da.json';
import * as de from './translations/de.json';
import * as en from './translations/en.json';
import * as et from './translations/et.json';
import * as es from './translations/es.json';
import * as fr from './translations/fr.json';
import * as hu from './translations/hu.json';
import * as it from './translations/it.json';
import * as nl from './translations/nl.json';
import * as pl from './translations/pl.json';
import * as ru from './translations/ru.json';
import * as sl from './translations/sl.json';
import * as sv from './translations/sv.json';

import { DEFAULT_LANG } from './defaults';

var languages = { ar, cs, da, de, en, et, es, fr, hu, it, nl, pl, ru, sl, sv };

let currentLanguage = null;

/**
 * Normalises a language code to one of the bundled translations.
 * 'de-DE' → 'de', '"en-US"' → 'en' (Vivaldi stores quotes), 'xx' → null.
 *
 * @param {string|undefined|null} raw
 * @return {string|null}
 */
export function normalizeLanguage(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const lang = raw.replace(/['"]+/g, '').split(/[-_]/)[0].toLowerCase();
  return lang in languages ? lang : null;
}

/**
 * Sets the language from Home Assistant (`hass.locale.language`, then
 * `hass.language`). Called by the card and the editor whenever hass changes,
 * so the card follows the user's HA profile, not the browser.
 *
 * @param {Object|undefined} hass
 * @return {void}
 */
export function setLanguageFromHass(hass) {
  const lang =
    normalizeLanguage(hass?.locale?.language) ||
    normalizeLanguage(hass?.language);
  if (lang) currentLanguage = lang;
}

/**
 * Returns the active language code.
 * Order: HA profile (setLanguageFromHass) → localStorage → browser → 'en'.
 *
 * @return {string}
 */
export function getLanguage() {
  if (currentLanguage) return currentLanguage;
  let stored;
  try {
    stored = globalThis.localStorage?.getItem('selectedLanguage');
  } catch {
    // localStorage может быть недоступен (приватный режим, sandbox)
  }
  return (
    normalizeLanguage(stored) ||
    normalizeLanguage(globalThis.navigator?.language) ||
    DEFAULT_LANG
  );
}

function lookup(lang, section, key) {
  const value = languages[lang]?.[section]?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

/**
 * Translates `section.key`. Falls back to English, then to an empty string,
 * so `localize('x.y') || 'Fallback'` works as expected.
 *
 * @param {string} string - Key in the form 'section.key'.
 * @param {string} [search] - Placeholder to replace, e.g. '{entity}'.
 * @param {string} [replace] - Replacement value.
 * @return {string}
 */
export default function localize(string, search, replace) {
  const [section, key] = String(string).toLowerCase().split('.');

  const translated =
    lookup(getLanguage(), section, key) ?? lookup(DEFAULT_LANG, section, key);

  if (translated === undefined) return '';

  if (search !== undefined && replace !== undefined) {
    return translated.replace(search, replace);
  }
  return translated;
}
