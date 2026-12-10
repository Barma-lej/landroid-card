// Минимальная заглушка объекта hass для тестов карточки.

export function makeState(entityId, state, attributes = {}) {
  return { entity_id: entityId, state, attributes, last_changed: '', last_updated: '' };
}

/**
 * @param {Object} opts
 * @param {Object<string, Object>} opts.states - entity_id → state object.
 * @param {Object<string, Object>} [opts.entities] - entity registry.
 * @return {Object} hass
 */
export function makeHass({ states = {}, entities = {} } = {}) {
  return {
    states,
    entities,
    themes: {},
    selectedTheme: null,
    language: 'en',
    locale: { language: 'en' },
    translationMetadata: { translations: {} },
    localize: () => '',
    formatEntityState: (stateObj) => stateObj?.state ?? '',
    callService: async () => {},
    callWS: async () => ({}),
    connection: {
      subscribeMessage: async () => () => {},
    },
  };
}

/**
 * Возвращает копию hass, где у одной сущности новое состояние
 * (новые объекты states, как это делает HA).
 */
export function withState(hass, entityId, state, attributes) {
  const old = hass.states[entityId];
  return {
    ...hass,
    states: {
      ...hass.states,
      [entityId]: makeState(entityId, state, attributes ?? old?.attributes ?? {}),
    },
  };
}
