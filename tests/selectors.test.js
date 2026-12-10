// Тесты выбора зоны и мощности всасывания (src/helpers.js)

import { describe, expect, it } from 'vitest';

import {
  buildSelectOptionCall,
  buildToolbarSelectors,
  collectEntityIds,
  getFanSpeedList,
  getSelectOptions,
} from '../src/helpers';

const zone = (state = '1', options = ['1', '2', '3']) => ({
  entity_id: 'select.mower_zone',
  state,
  attributes: { options },
});

const vacuum = (attrs = {}) => ({
  entity_id: 'vacuum.robot',
  state: 'docked',
  attributes: {
    supported_features: 32 | 8192,
    fan_speed: 'balanced',
    fan_speed_list: ['quiet', 'balanced', 'turbo'],
    ...attrs,
  },
});

describe('getSelectOptions', () => {
  it('returns options as strings', () => {
    expect(getSelectOptions(zone('1', [1, 2]))).toEqual(['1', '2']);
  });

  it('returns an empty list without options', () => {
    expect(getSelectOptions(undefined)).toEqual([]);
    expect(getSelectOptions({ attributes: {} })).toEqual([]);
  });
});

describe('buildSelectOptionCall', () => {
  it('builds select / input_select calls', () => {
    expect(buildSelectOptionCall('select.zone', '2')).toEqual({
      service: 'select.select_option',
      data: { entity_id: 'select.zone', option: '2' },
    });
    expect(buildSelectOptionCall('input_select.zone', 'a').service).toBe(
      'input_select.select_option',
    );
  });

  it('rejects other domains', () => {
    expect(buildSelectOptionCall('sensor.zone', '2')).toBeNull();
  });
});

describe('getFanSpeedList', () => {
  it('returns speeds for a vacuum with FAN_SPEED', () => {
    expect(getFanSpeedList(vacuum())).toEqual(['quiet', 'balanced', 'turbo']);
  });

  it('is empty when FAN_SPEED is not supported', () => {
    expect(getFanSpeedList(vacuum({ supported_features: 8192 }))).toEqual([]);
  });

  it('is empty for lawn mowers and missing lists', () => {
    expect(
      getFanSpeedList({ entity_id: 'lawn_mower.m', attributes: {} }),
    ).toEqual([]);
    expect(getFanSpeedList(vacuum({ fan_speed_list: undefined }))).toEqual([]);
  });
});

describe('buildToolbarSelectors', () => {
  it('builds zone and fan speed selectors', () => {
    const result = buildToolbarSelectors({
      zoneEntity: zone('2'),
      mainEntity: vacuum(),
      labels: { zone: 'Zone', fan_speed: 'Fan' },
      formatFanSpeed: (_s, v) => v.toUpperCase(),
    });
    expect(result.map((s) => s.key)).toEqual(['zone', 'fan_speed']);
    expect(result[0]).toMatchObject({
      entityId: 'select.mower_zone',
      value: '2',
      label: 'Zone',
    });
    expect(result[1]).toMatchObject({
      value: 'balanced',
      valueLabel: 'BALANCED',
      label: 'Fan',
    });
    expect(result[1].options[2]).toEqual({ value: 'turbo', label: 'TURBO' });
  });

  it('respects show flags', () => {
    const result = buildToolbarSelectors({
      zoneEntity: zone(),
      mainEntity: vacuum(),
      showZone: false,
      showFanSpeed: false,
    });
    expect(result).toEqual([]);
  });

  it('skips selectors with fewer than two options or unavailable entities', () => {
    expect(
      buildToolbarSelectors({ zoneEntity: zone('1', ['1']) }),
    ).toEqual([]);
    expect(
      buildToolbarSelectors({ zoneEntity: { ...zone(), state: 'unavailable' } }),
    ).toEqual([]);
    expect(
      buildToolbarSelectors({ mainEntity: { ...vacuum(), state: 'unavailable' } }),
    ).toEqual([]);
  });
});

describe('collectEntityIds', () => {
  it('tracks a configured zone_entity', () => {
    expect(
      collectEntityIds({ entity: 'lawn_mower.m', zone_entity: 'input_select.z' }),
    ).toContain('input_select.z');
  });

  it('tracks a configured progress_entity', () => {
    expect(
      collectEntityIds({ entity: 'lawn_mower.m', progress_entity: 'sensor.p' }),
    ).toContain('sensor.p');
  });
});
