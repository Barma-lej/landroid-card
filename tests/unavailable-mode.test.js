// @vitest-environment happy-dom
// Зимний режим (unavailable_mode) и размеры карточки в секциях (getGridOptions).

import { afterEach, describe, expect, it } from 'vitest';
import '../src/landroid-card';
import { setLanguageFromHass } from '../src/localize';
import { makeHass, makeState } from './helpers/fake-hass';

const MOWER = 'lawn_mower.m';

if (!customElements.get('hui-entities-card')) {
  customElements.define(
    'hui-entities-card',
    class extends HTMLElement {
      setConfig() {}
    },
  );
}

function hass(state) {
  return makeHass({
    states: {
      [MOWER]: makeState(MOWER, state, { friendly_name: 'Mower', supported_features: 15 }),
    },
    entities: { [MOWER]: { entity_id: MOWER, device_id: 'dev1' } },
  });
}

async function mount(config, h) {
  const card = document.createElement('landroid-card');
  card.setConfig({ entity: MOWER, image: 'default', ...config });
  card.hass = h;
  document.body.appendChild(card);
  await card.updateComplete;
  return card;
}

afterEach(() => {
  document.body.innerHTML = '';
  setLanguageFromHass({ locale: { language: 'en' } });
});

describe('unavailable_mode', () => {
  it('shows the short message by default', async () => {
    const card = await mount({}, hass('unavailable'));
    const root = card.shadowRoot;
    expect(root.querySelector('.not-available')).not.toBeNull();
    expect(root.querySelector('lc-toolbar')).toBeNull();
    expect(card.hidden).toBe(false);
  });

  it('falls back to the message for an unknown mode', async () => {
    const card = await mount({ unavailable_mode: 'bogus' }, hass('unavailable'));
    expect(card.unavailableMode).toBe('message');
    expect(card.shadowRoot.querySelector('.not-available')).not.toBeNull();
  });

  it('keeps the layout greyed out with a disabled toolbar in winter mode', async () => {
    const card = await mount({ unavailable_mode: 'winter' }, hass('unavailable'));
    const root = card.shadowRoot;
    expect(root.querySelector('.not-available')).toBeNull();
    expect(root.querySelector('ha-card').classList.contains('unavailable')).toBe(true);
    expect(root.querySelector('img.landroid')).not.toBeNull();
    const toolbar = root.querySelector('lc-toolbar');
    expect(toolbar.hasAttribute('inert')).toBe(true);
    expect(toolbar.getAttribute('aria-disabled')).toBe('true');
  });

  it('renders normally in winter mode when the robot is available', async () => {
    const card = await mount({ unavailable_mode: 'winter' }, hass('docked'));
    const root = card.shadowRoot;
    expect(root.querySelector('ha-card').classList.contains('unavailable')).toBe(false);
    expect(root.querySelector('lc-toolbar').hasAttribute('inert')).toBe(false);
  });

  it('hides the card in hidden mode and shows it again when available', async () => {
    const card = await mount({ unavailable_mode: 'hidden' }, hass('unavailable'));
    expect(card.hidden).toBe(true);
    expect(card.style.display).toBe('none');

    card.hass = hass('docked');
    await card.updateComplete;
    expect(card.hidden).toBe(false);
    expect(card.style.display).toBe('');
  });

  it('keeps the card visible in the editor preview', async () => {
    const card = document.createElement('landroid-card');
    card.preview = true;
    card.setConfig({ entity: MOWER, image: 'default', unavailable_mode: 'hidden' });
    card.hass = hass('unavailable');
    document.body.appendChild(card);
    await card.updateComplete;
    expect(card.hidden).toBe(false);
    expect(card.shadowRoot.querySelector('.not-available')).not.toBeNull();
  });
});

describe('winter storage badge and status', () => {
  it('shows a snowflake on the image and the winter storage status', async () => {
    const card = await mount({ unavailable_mode: 'winter' }, hass('unavailable'));
    const root = card.shadowRoot;
    const badge = root.querySelector('.landroid-wrapper .winter-badge');
    expect(badge).not.toBeNull();
    expect(badge.getAttribute('icon')).toBe('mdi:snowflake');
    expect(root.querySelector('.status-text').textContent.trim()).toBe('Winter storage');
  });

  it('uses the translated status text', async () => {
    const h = hass('unavailable');
    h.language = 'ru';
    h.locale = { language: 'ru' };
    const card = await mount({ unavailable_mode: 'winter' }, h);
    expect(card.shadowRoot.querySelector('.status-text').textContent.trim()).toBe(
      'Зимнее хранение',
    );
  });

  it('shows no snowflake when the robot is available', async () => {
    const card = await mount({ unavailable_mode: 'winter' }, hass('docked'));
    const root = card.shadowRoot;
    expect(root.querySelector('.winter-badge')).toBeNull();
    expect(root.querySelector('.status-text').textContent.trim()).toBe('docked');
  });

  it('adds the snowflake to a custom image too', async () => {
    const card = await mount(
      { unavailable_mode: 'winter', image: '/local/robot.png' },
      hass('unavailable'),
    );
    expect(card.shadowRoot.querySelector('.landroid-wrapper .winter-badge')).not.toBeNull();
  });
});

describe('getGridOptions', () => {
  it('uses full width and auto rows by default', async () => {
    const card = await mount({}, hass('docked'));
    expect(card.getGridOptions()).toEqual({
      columns: 12,
      rows: 'auto',
      min_columns: 6,
      min_rows: 4,
    });
  });

  it('uses half width in compact view', async () => {
    const card = await mount({ compact_view: true }, hass('docked'));
    expect(card.getGridOptions()).toMatchObject({ columns: 6, min_rows: 2 });
  });
});
