// Локализация: пустая строка для отсутствующего ключа, язык из hass.

import { afterEach, describe, expect, it, vi } from 'vitest';
import localize, {
  getLanguage,
  normalizeLanguage,
  setLanguageFromHass,
} from '../src/localize';

// Неполный перевод: в чешском файле нет attr.battery, чтобы проверить откат на английский
vi.mock('../src/translations/cs.json', () => ({ attr: {} }));

afterEach(() => setLanguageFromHass({ locale: { language: 'en' } }));

describe('localize', () => {
  it('returns an empty string for a missing key so `||` fallbacks work', () => {
    expect(localize('editor.no_such_key')).toBe('');
    expect(localize('editor.no_such_key') || 'Fallback').toBe('Fallback');
    expect(localize('state.mowing')).toBe('');
  });

  it('has the battery label used by the battery fallback row', () => {
    expect(localize('attr.battery')).toBe('Battery');
  });

  it('replaces placeholders', () => {
    expect(localize('error.entity_not_found', '{entity}', 'lawn_mower.x')).toBe(
      'Entity not found: lawn_mower.x',
    );
  });

  it('takes the language from hass.locale.language', () => {
    setLanguageFromHass({ locale: { language: 'ru' }, language: 'de' });
    expect(getLanguage()).toBe('ru');
    expect(localize('attr.battery')).toBe('Батарея');
  });

  it('falls back to hass.language and to English for missing keys', () => {
    setLanguageFromHass({ language: 'de-DE' });
    expect(getLanguage()).toBe('de');
    expect(localize('attr.battery')).toBe('Akku');
    // ключа нет в (замоканном) чешском файле — берётся английский
    setLanguageFromHass({ locale: { language: 'cs' } });
    expect(localize('attr.battery')).toBe('Battery');
  });

  it('ignores unsupported languages', () => {
    setLanguageFromHass({ locale: { language: 'ja' } });
    expect(getLanguage()).toBe('en');
  });

  it('normalizes language codes', () => {
    expect(normalizeLanguage('"en-US"')).toBe('en');
    expect(normalizeLanguage('pt_BR')).toBeNull();
    expect(normalizeLanguage('SV')).toBe('sv');
    expect(normalizeLanguage(undefined)).toBeNull();
  });
});
