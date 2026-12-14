// @vitest-environment happy-dom
// Поведение карточки: #2 отслеживание сущностей, #3 индикатор запроса,
// #4 действия через hass-action, #5 работа без hass, #7 ha-spinner.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/landroid-card';
import { REQUEST_TIMEOUT_MS } from '../src/card/actions-mixin';
import { makeHass, makeState, withState } from './helpers/fake-hass';

const MOWER = 'lawn_mower.m';

function deviceHass(extraStates = {}) {
  const reg = (entity_id, translation_key) => ({
    entity_id,
    device_id: 'dev1',
    translation_key,
  });
  return makeHass({
    states: {
      [MOWER]: makeState(MOWER, 'docked', { friendly_name: 'Mower', supported_features: 15 }),
      'sensor.m_error': makeState('sensor.m_error', 'no_error'),
      'sensor.m_battery': makeState('sensor.m_battery', '80', { device_class: 'battery' }),
      'sensor.km': makeState('sensor.km', '10'),
      'sensor.other': makeState('sensor.other', '1'),
      ...extraStates,
    },
    entities: {
      [MOWER]: reg(MOWER),
      'sensor.m_error': reg('sensor.m_error', 'error'),
      'sensor.m_battery': reg('sensor.m_battery', 'battery'),
      'sensor.m_late': reg('sensor.m_late', 'rssi'),
    },
  });
}

function makeCard(config, hass) {
  const card = document.createElement('landroid-card');
  card.setConfig({ entity: MOWER, ...config });
  if (hass) card.hass = hass;
  return card;
}

/** Повторяет вызов shouldUpdate, который делает Lit при смене hass. */
function shouldUpdateOnHass(card, newHass) {
  const oldHass = card.hass;
  card.hass = newHass;
  return card.shouldUpdate(new Map([['hass', oldHass]]));
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('entity tracking (#2)', () => {
  it('re-renders when a stats sensor changes', () => {
    const hass = deviceHass();
    const card = makeCard({ stats: { default: [{ entity: 'sensor.km' }] } }, hass);
    expect(shouldUpdateOnHass(card, withState(hass, 'sensor.km', '20'))).toBe(true);
  });

  it('re-renders when the error sensor changes with a custom info_card', () => {
    const hass = deviceHass();
    const card = makeCard({ info_card: ['sensor.other'] }, hass);
    expect(shouldUpdateOnHass(card, withState(hass, 'sensor.m_error', 'trapped'))).toBe(true);
  });

  it('re-renders for object rows `{entity: …}`', () => {
    const hass = deviceHass({ 'sensor.ext': makeState('sensor.ext', '1') });
    const card = makeCard({ statistics_card: [{ entity: 'sensor.ext', name: 'Ext' }] }, hass);
    expect(shouldUpdateOnHass(card, withState(hass, 'sensor.ext', '2'))).toBe(true);
  });

  it('re-renders when a device sensor unavailable at first render comes back', () => {
    const hass = deviceHass({
      'sensor.m_late': makeState('sensor.m_late', 'unavailable'),
    });
    const card = makeCard({}, hass);
    // первый рендер: сенсор недоступен
    card.trackedEntityIds;
    expect(shouldUpdateOnHass(card, withState(hass, 'sensor.m_late', '-60'))).toBe(true);
  });

  it('ignores unrelated entities', () => {
    const hass = deviceHass();
    const card = makeCard({}, hass);
    expect(shouldUpdateOnHass(card, withState(hass, 'sensor.other', '2'))).toBe(false);
  });

  it('tracks the camera', () => {
    const hass = deviceHass({ 'camera.c': makeState('camera.c', 'idle') });
    const card = makeCard({ camera: 'camera.c' }, hass);
    expect(shouldUpdateOnHass(card, withState(hass, 'camera.c', 'streaming'))).toBe(true);
  });
});

describe('request indicator (#3)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('is set before the service call resolves', async () => {
    const hass = deviceHass();
    let seenDuringCall;
    const card = makeCard({}, hass);
    hass.callService = async () => {
      seenDuringCall = card.requestInProgress;
    };
    await card.callService(null, 'lawn_mower.start_mowing', { entity_id: MOWER, isRequest: true });
    expect(seenDuringCall).toBe(true);
  });

  it('is cleared when the state changes before the call returns', async () => {
    const hass = deviceHass();
    const card = makeCard({}, hass);
    document.body.appendChild(card);
    await card.updateComplete;

    let resolveCall;
    hass.callService = () => new Promise((r) => (resolveCall = r));
    const pending = card.callService(null, 'lawn_mower.start_mowing', {
      entity_id: MOWER,
      isRequest: true,
    });
    await card.updateComplete;
    expect(card.requestInProgress).toBe(true);

    // HA прислал новое состояние раньше ответа на вызов
    card.hass = withState(hass, MOWER, 'mowing');
    await card.updateComplete;
    resolveCall();
    await pending;
    await card.updateComplete;

    expect(card.requestInProgress).toBe(false);
  });

  it('clears the indicator in the same render as the state change', async () => {
    const hass = deviceHass();
    const card = makeCard({}, hass);
    document.body.appendChild(card);
    await card.updateComplete;

    card.setRequestInProgress(true);
    await card.updateComplete;

    const renderSpy = vi.spyOn(card, 'render');
    card.hass = withState(hass, MOWER, 'mowing');
    await card.updateComplete;

    expect(card.requestInProgress).toBe(false);
    expect(card.isUpdatePending).toBe(false);
    expect(renderSpy).toHaveBeenCalledTimes(1);
  });

  it('times out if the state never changes', async () => {
    const hass = deviceHass();
    const card = makeCard({}, hass);
    await card.callService(null, 'lawn_mower.start_mowing', { entity_id: MOWER, isRequest: true });
    expect(card.requestInProgress).toBe(true);

    vi.advanceTimersByTime(REQUEST_TIMEOUT_MS);
    expect(card.requestInProgress).toBe(false);
  });

  it('is cleared when the service call fails', async () => {
    const hass = deviceHass();
    hass.callService = async () => {
      throw new Error('boom');
    };
    const card = makeCard({}, hass);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await card.callService(null, 'lawn_mower.start_mowing', { entity_id: MOWER, isRequest: true });
    expect(card.requestInProgress).toBe(false);
  });
});

describe('actions via hass-action (#4)', () => {
  function captureActions(card) {
    const events = [];
    card.addEventListener('hass-action', (e) => events.push(e));
    return events;
  }

  it('dispatches shortcuts as hass-action with confirmation kept', () => {
    const card = makeCard({}, deviceHass());
    const events = captureActions(card);
    const action = {
      action: 'perform-action',
      perform_action: 'script.mow',
      confirmation: { text: 'Mow now?' },
    };

    card.callAction(action);

    expect(events).toHaveLength(1);
    expect(events[0].bubbles).toBe(true);
    expect(events[0].composed).toBe(true);
    expect(events[0].detail).toEqual({
      config: { entity: MOWER, tap_action: action },
      action: 'tap',
    });
  });

  it.each([
    [{ action: 'toggle' }],
    [{ action: 'assist', pipeline_id: 'last_used' }],
    [{ action: 'navigate', navigation_path: '/lovelace/garden' }],
    [{ action: 'more-info', entity: 'sensor.km' }],
  ])('passes %o to Home Assistant', (action) => {
    const card = makeCard({}, deviceHass());
    const events = captureActions(card);
    card.callAction(action);
    expect(events[0].detail.config.tap_action).toEqual(action);
  });

  it('uses the action entity for more-info', () => {
    const card = makeCard({}, deviceHass());
    const events = captureActions(card);
    card.callAction({ action: 'more-info', entity: 'sensor.km' });
    expect(events[0].detail.config.entity).toBe('sensor.km');
  });

  it('runs the legacy `service:` format from `actions`', async () => {
    const hass = deviceHass();
    hass.callService = vi.fn();
    const card = makeCard(
      {
        actions: {
          start_mowing: {
            service: 'script.mow_zone_2',
            service_data: { entity_id: MOWER, speed: 1 },
          },
        },
      },
      hass,
    );
    const events = captureActions(card);

    await card.handleAction(null, 'start_mowing', { defaultService: 'lawn_mower.start_mowing' });

    expect(hass.callService).not.toHaveBeenCalled();
    expect(events[0].detail.config.tap_action).toEqual({
      action: 'perform-action',
      perform_action: 'script.mow_zone_2',
      target: { entity_id: MOWER },
      data: { speed: 1 },
    });
  });

  it('does nothing for `none` or empty actions', () => {
    const card = makeCard({}, deviceHass());
    const events = captureActions(card);
    card.callAction({ action: 'none' });
    card.callAction(undefined);
    expect(events).toHaveLength(0);
  });
});

describe('rendering without hass (#5)', () => {
  it('does not throw when hass is not set yet', async () => {
    const card = makeCard({});
    document.body.appendChild(card);
    await expect(card.updateComplete).resolves.toBe(true);
    expect(card.shadowRoot.querySelector('.preview')).not.toBeNull();
  });

  it('shows the preview when no entity is configured', async () => {
    const card = document.createElement('landroid-card');
    card.setConfig({ entity: '' });
    card.hass = deviceHass();
    document.body.appendChild(card);
    await card.updateComplete;
    expect(card.shadowRoot.querySelector('.preview img')).not.toBeNull();
  });

  it('shows the missing entity error for an unknown entity', async () => {
    const card = makeCard({ entity: 'lawn_mower.gone' }, deviceHass());
    document.body.appendChild(card);
    await card.updateComplete;
    expect(card.shadowRoot.querySelector('.preview')).toBeNull();
    expect(card.shadowRoot.textContent.trim()).not.toBe('');
  });
});

describe('status spinner (#7)', () => {
  it('renders ha-spinner only while a request is in progress', async () => {
    const card = makeCard({}, deviceHass());
    document.body.appendChild(card);
    await card.updateComplete;
    const root = card.shadowRoot;
    expect(root.querySelector('ha-circular-progress')).toBeNull();
    expect(root.querySelector('ha-spinner')).toBeNull();

    card.requestInProgress = true;
    await card.updateComplete;
    expect(root.querySelector('.status ha-spinner')).not.toBeNull();
  });
});

describe('progress entity', () => {
  const progressHass = () =>
    makeHass({
      states: {
        [MOWER]: makeState(MOWER, 'mowing', { friendly_name: 'Mower' }),
        'sensor.m_progress': makeState('sensor.m_progress', '40'),
        'sensor.custom_progress': makeState('sensor.custom_progress', '75'),
      },
      entities: {
        [MOWER]: { entity_id: MOWER, device_id: 'dev1' },
        'sensor.m_progress': {
          entity_id: 'sensor.m_progress',
          device_id: 'dev1',
          translation_key: 'daily_progress',
        },
      },
    });

  it('autodetects the daily_progress sensor of the device', () => {
    const card = makeCard({}, progressHass());
    expect(card.progressEntity?.entity_id).toBe('sensor.m_progress');
  });

  it('prefers a configured progress_entity', () => {
    const card = makeCard({ progress_entity: 'sensor.custom_progress' }, progressHass());
    expect(card.progressEntity?.entity_id).toBe('sensor.custom_progress');
  });

  it('is undefined without a progress sensor', () => {
    const card = makeCard({}, deviceHass());
    expect(card.progressEntity).toBeUndefined();
  });
});
