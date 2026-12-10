// Тесты визуального редактора actions (src/helpers.js)

import { describe, expect, it } from 'vitest';

import { cleanActionsConfig, getOverridableActions } from '../src/helpers';

describe('getOverridableActions', () => {
  it('lists lawn_mower buttons from supported features', () => {
    expect(
      getOverridableActions({ domain: 'lawn_mower', features: 1 | 2 | 4, edgecut: true }),
    ).toEqual(['start_mowing', 'pause', 'dock', 'edgecut']);
  });

  it('shows all lawn_mower buttons without a bitmask', () => {
    expect(getOverridableActions({ domain: 'lawn_mower' })).toEqual([
      'start_mowing',
      'pause',
      'dock',
      'stop',
    ]);
  });

  it('offers turn_on only when the vacuum cannot START', () => {
    const legacy = getOverridableActions({ domain: 'vacuum', features: 1 | 16 });
    expect(legacy).toEqual(['turn_on', 'dock']);

    const modern = getOverridableActions({
      domain: 'vacuum',
      features: 8192 | 1 | 4 | 512 | 1024,
    });
    expect(modern).toEqual(['start_mowing', 'pause', 'locate', 'clean_spot']);
  });

  it('always keeps keys already present in the config', () => {
    expect(
      getOverridableActions({
        domain: 'lawn_mower',
        features: 1,
        actions: { dock: { action: 'none' }, edgecut: { action: 'none' } },
      }),
    ).toEqual(['start_mowing', 'dock', 'edgecut']);
  });
});

describe('cleanActionsConfig', () => {
  it('drops empty overrides', () => {
    expect(
      cleanActionsConfig({
        start_mowing: { action: 'perform-action', perform_action: 'script.mow' },
        pause: undefined,
        dock: {},
      }),
    ).toEqual({
      start_mowing: { action: 'perform-action', perform_action: 'script.mow' },
    });
  });

  it('returns undefined when nothing is left', () => {
    expect(cleanActionsConfig({ pause: undefined })).toBeUndefined();
    expect(cleanActionsConfig(undefined)).toBeUndefined();
  });
});
