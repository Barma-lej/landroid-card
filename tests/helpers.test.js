import { describe, expect, it } from 'vitest';

import {
  buildStatTemplate,
  collectEntityIds,
  normalizeAction,
  rowEntityId,
  statKey,
} from '../src/helpers';

describe('rowEntityId', () => {
  it('handles strings and object rows', () => {
    expect(rowEntityId('sensor.a')).toBe('sensor.a');
    expect(rowEntityId({ entity: 'sensor.b' })).toBe('sensor.b');
    expect(rowEntityId({ entity_id: 'sensor.c' })).toBe('sensor.c');
    expect(rowEntityId({ type: 'section' })).toBeUndefined();
    expect(rowEntityId(undefined)).toBeUndefined();
  });
});

describe('buildStatTemplate (#1)', () => {
  it('resolves value on the HA side with states()', () => {
    expect(
      buildStatTemplate({ entity: 'sensor.km', template: '{{ value | float / 1000 }}' }),
    ).toBe('{% set value = states("sensor.km") %}{{ value | float / 1000 }}');
  });

  it('uses state_attr() for attributes', () => {
    expect(
      buildStatTemplate({
        entity: 'lawn_mower.m',
        attribute: 'battery_level',
        template: '{{ value }}%',
      }),
    ).toBe(
      '{% set value = state_attr("lawn_mower.m", "battery_level") %}{{ value }}%',
    );
  });

  it('supports value_template and entity_id aliases', () => {
    expect(
      buildStatTemplate({ entity_id: 'sensor.x', value_template: '{{ value }}' }),
    ).toBe('{% set value = states("sensor.x") %}{{ value }}');
  });

  it('escapes quotes in entity ids and attributes', () => {
    expect(
      buildStatTemplate({ entity: 'sensor."x', attribute: 'a"b', template: 't' }),
    ).toBe('{% set value = state_attr("sensor.\\"x", "a\\"b") %}t');
  });

  it('keeps templates without an entity as is', () => {
    expect(buildStatTemplate({ template: '{{ now() }}' })).toBe('{{ now() }}');
  });

  it('returns null without a template', () => {
    expect(buildStatTemplate({ entity: 'sensor.a' })).toBeNull();
  });
});

describe('statKey (#1)', () => {
  const item = { entity: 'sensor.a', template: '{{ value }}' };

  it('changes when the template, attribute or entity changes', () => {
    const key = statKey('default', 0, item);
    expect(statKey('default', 0, { ...item, template: '{{ value }} km' })).not.toBe(key);
    expect(statKey('default', 0, { ...item, attribute: 'x' })).not.toBe(key);
    expect(statKey('default', 0, { ...item, entity: 'sensor.b' })).not.toBe(key);
    expect(statKey('mowing', 0, item)).not.toBe(key);
    expect(statKey('default', 1, item)).not.toBe(key);
  });

  it('is stable for the same item', () => {
    expect(statKey('default', 0, { ...item })).toBe(statKey('default', 0, item));
  });
});

describe('collectEntityIds (#2)', () => {
  it('collects main entity, device, cards, stats and camera', () => {
    const ids = collectEntityIds(
      {
        entity: 'lawn_mower.m',
        camera: 'camera.garden',
        info_card: ['sensor.custom_error', { entity: 'sensor.obj_row' }],
        battery_card: [{ type: 'attribute', entity: 'lawn_mower.m', attribute: 'battery_level' }],
        statistics_card: [{ type: 'section' }],
        settings_card: ['switch.party'],
        stats: {
          default: [{ entity: 'sensor.blades' }, { template: '{{ now() }}' }],
          mowing: [{ entity_id: 'sensor.yaw' }],
        },
      },
      ['sensor.error', 'select.zone', 'sensor.next_schedule'],
    );

    expect(ids.sort()).toEqual(
      [
        'camera.garden',
        'lawn_mower.m',
        'select.zone',
        'sensor.blades',
        'sensor.custom_error',
        'sensor.error',
        'sensor.next_schedule',
        'sensor.obj_row',
        'sensor.yaw',
        'switch.party',
      ].sort(),
    );
  });

  it('supports the legacy `settings` key and ignores garbage', () => {
    expect(
      collectEntityIds({ entity: 'vacuum.v', settings: ['select.fan', null, 42], stats: [] }),
    ).toEqual(['vacuum.v', 'select.fan']);
  });

  it('returns an empty list without config', () => {
    expect(collectEntityIds(undefined)).toEqual([]);
  });
});

describe('normalizeAction (#4)', () => {
  it('keeps modern actions, including confirmation', () => {
    const action = {
      action: 'perform-action',
      perform_action: 'script.mow',
      confirmation: { text: 'Sure?' },
    };
    expect(normalizeAction(action)).toEqual(action);
    expect(normalizeAction({ action: 'toggle' })).toEqual({ action: 'toggle' });
    expect(normalizeAction({ action: 'assist', pipeline_id: 'last_used' })).toEqual({
      action: 'assist',
      pipeline_id: 'last_used',
    });
  });

  it('converts the legacy service format', () => {
    expect(
      normalizeAction({
        service: 'landroid_cloud.setzone',
        service_data: { entity_id: 'lawn_mower.m', zone: '1' },
      }),
    ).toEqual({
      action: 'perform-action',
      perform_action: 'landroid_cloud.setzone',
      target: { entity_id: 'lawn_mower.m' },
      data: { zone: '1' },
    });
  });

  it('converts call-service and perform-action with `service`', () => {
    expect(
      normalizeAction({ action: 'call-service', service: 'script.a', data: { x: 1 } }),
    ).toEqual({ action: 'perform-action', perform_action: 'script.a', data: { x: 1 } });
    expect(normalizeAction({ action: 'perform-action', service: 'script.b' })).toEqual({
      action: 'perform-action',
      perform_action: 'script.b',
    });
  });

  it('returns null for empty or invalid input', () => {
    expect(normalizeAction(undefined)).toBeNull();
    expect(normalizeAction({})).toBeNull();
    expect(normalizeAction('script.a')).toBeNull();
  });
});
