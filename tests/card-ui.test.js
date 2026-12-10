// @vitest-environment happy-dom
// Мелкие исправления карточки: ошибка unknown, сообщение о пропавшей сущности,
// доступность с клавиатуры, alt у изображений, язык из hass.

import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/landroid-card';
import '../src/elements/lc-sub-element-editor';
import { getLanguage, setLanguageFromHass } from '../src/localize';
import { makeHass, makeState, withState } from './helpers/fake-hass';

const MOWER = 'lawn_mower.m';

// Заглушка карточки HA, которую карточка создаёт для всплывающих списков
if (!customElements.get('hui-entities-card')) {
  customElements.define(
    'hui-entities-card',
    class extends HTMLElement {
      setConfig() {}
    },
  );
}

function hassWithError(errorState) {
  return makeHass({
    states: {
      [MOWER]: makeState(MOWER, 'docked', { friendly_name: 'Mower', supported_features: 15 }),
      'sensor.m_error': makeState('sensor.m_error', errorState),
      'sensor.m_battery': makeState('sensor.m_battery', '80', { device_class: 'battery' }),
    },
    entities: {
      [MOWER]: { entity_id: MOWER, device_id: 'dev1' },
      'sensor.m_error': { entity_id: 'sensor.m_error', device_id: 'dev1', translation_key: 'error' },
      'sensor.m_battery': { entity_id: 'sensor.m_battery', device_id: 'dev1', translation_key: 'battery' },
    },
  });
}

async function mount(config, hass) {
  const card = document.createElement('landroid-card');
  card.setConfig({ entity: MOWER, image: 'default', ...config });
  card.hass = hass;
  document.body.appendChild(card);
  await card.updateComplete;
  return card;
}

afterEach(() => {
  document.body.innerHTML = '';
  setLanguageFromHass({ locale: { language: 'en' } });
});

describe('error sensor', () => {
  it.each(['unknown', 'unavailable', 'no_error'])('does not highlight `%s`', async (s) => {
    const card = await mount({}, hassWithError(s));
    const status = card.shadowRoot.querySelector('.status-text');
    expect(status.classList.contains('status-error')).toBe(false);
    expect(status.textContent).not.toContain(s === 'no_error' ? 'no_error' : s);
  });

  it('highlights a real error', async () => {
    const card = await mount({}, hassWithError('blade_motor_blocked'));
    const status = card.shadowRoot.querySelector('.status-text');
    expect(status.classList.contains('status-error')).toBe(true);
    expect(status.textContent).toContain('blade_motor_blocked');
  });
});

describe('missing entity', () => {
  it('names the entity that was not found', async () => {
    const card = await mount({ entity: 'lawn_mower.gone' }, hassWithError('no_error'));
    const text = card.shadowRoot.textContent;
    expect(text).toContain('Entity not found: lawn_mower.gone');
    expect(text).not.toContain('Specifying entity is required');
  });
});

describe('keyboard accessibility', () => {
  it('makes tips and the name block focusable buttons', async () => {
    const card = await mount({}, hassWithError('no_error'));
    const root = card.shadowRoot;
    const tip = root.querySelector('.tips .tip');
    const meta = root.querySelector('.metadata');
    for (const el of [tip, meta]) {
      expect(el.getAttribute('role')).toBe('button');
      expect(el.getAttribute('tabindex')).toBe('0');
    }
    expect(tip.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggles a tip card with Enter and Space', async () => {
    const card = await mount({}, hassWithError('no_error'));
    const tip = card.shadowRoot.querySelector('.tips .tip');
    tip.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await card.updateComplete;
    expect(card._activeCard).toBe(tip.dataset.cardType);
    tip.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await card.updateComplete;
    expect(card._activeCard).toBeNull();
  });

  it('opens more-info from the name block with Enter', async () => {
    const card = await mount({}, hassWithError('no_error'));
    const spy = vi.fn();
    card.addEventListener('hass-more-info', (e) => spy(e.detail.entityId));
    const meta = card.shadowRoot.querySelector('.metadata');
    meta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    meta.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(MOWER);
  });

  it('makes stats blocks with an entity focusable', async () => {
    const hass = withState(hassWithError('no_error'), 'sensor.km', '10');
    const card = await mount(
      { stats: { default: [{ entity: 'sensor.km', name: 'Km' }, { template: '{{ 1 }}' }] } },
      hass,
    );
    const stats = card.shadowRoot.querySelector('lc-stats');
    await stats.updateComplete;
    const blocks = stats.shadowRoot.querySelectorAll('.stats-block');
    expect(blocks[0].getAttribute('role')).toBe('button');
    expect(blocks[0].getAttribute('tabindex')).toBe('0');
    expect(blocks[1].hasAttribute('role')).toBe(false);
    expect(blocks[1].hasAttribute('tabindex')).toBe(false);

    const spy = vi.fn();
    stats.addEventListener('hass-more-info', (e) => spy(e.detail.entityId));
    blocks[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(spy).toHaveBeenCalledWith('sensor.km');
  });
});

describe('images', () => {
  it('have alt text with the name and state', async () => {
    const card = await mount({}, hassWithError('no_error'));
    const img = card.shadowRoot.querySelector('img.landroid');
    expect(img.getAttribute('alt')).toBe('Mower: docked');
  });
});

describe('language', () => {
  it('follows hass.locale.language, not the browser', async () => {
    const hass = { ...hassWithError('no_error'), locale: { language: 'ru' }, language: 'ru' };
    await mount({}, hass);
    expect(getLanguage()).toBe('ru');
  });
});

describe('stat sub-editor labels', () => {
  it('has no hard-coded Russian text in English', () => {
    const el = document.createElement('landroid-stat-sub-element-editor');
    el.hass = makeHass();
    const labels = ['entity', 'name', 'unit', 'attribute', 'template'].map((name) =>
      el._computeLabelCallback({ name }),
    );
    expect(labels.join(' ')).not.toMatch(/[А-Яа-яЁё]/);
    expect(labels[4]).toBe('Template (optional)');
  });
});
