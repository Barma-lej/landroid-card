// Helpers file

import * as consts from './constants';

/**
 * Checks if a value is an object.
 * @param {*} value The value to check.
 * @return {boolean} Whether the value is an object.
 */
export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Convert WiFi signal strength (dBm) to WiFi Quality (%)
 * @param {number} rssi - WiFi signal strength in dBm
 * @return {string} WiFi quality as a percentage
 */
export function wifiStrengthToQuality(rssi) {
  const normalizedRssi = rssi > 0 ? -rssi : rssi; // Превращаем 62 в -62
  const rssiNum = parseFloat(normalizedRssi);

  if (isNaN(rssiNum)) return `0 %`;
  if (rssiNum >= -30) return `100 %`;
  if (rssiNum <= -100) return `1 %`;

  return `${Math.round((rssiNum + 100) / 0.7)} %`;
}

/**
 * Resolves the image rendering mode from the `image` config value.
 *
 * @param {string|undefined} imageConfig - Raw `image` config value.
 * @return {'ha'|'bundled'|'url'} Rendering mode:
 *   'ha'      — standard animated HA status element (default),
 *   'bundled' — bundled landroid.svg,
 *   'url'     — user image URL or media-source:// link.
 */
export function resolveImageMode(imageConfig) {
  const image = imageConfig ?? consts.IMAGE_HA;
  if (image === consts.IMAGE_HA) return 'ha';
  if (image === consts.IMAGE_DEFAULT) return 'bundled';
  return 'url';
}

/**
 * Picks the HA status image element tag for the entity domain.
 *
 * @param {string|undefined} entityId - Main entity id.
 * @return {string} Custom element tag.
 */
export function resolveHaStateImageTag(entityId) {
  const domain = (entityId || '').split('.')[0];
  return (
    consts.HA_STATE_IMAGE_TAGS[domain] ||
    consts.HA_STATE_IMAGE_TAGS.lawn_mower
  );
}

// ─── Domain layer (lawn_mower / vacuum) ─────────────────────────────────────

/**
 * Returns the domain of an entity id.
 *
 * @param {string|undefined} entityId - e.g. 'vacuum.roborock'.
 * @return {string} The domain, e.g. 'vacuum'. Empty string for empty input.
 */
export function getEntityDomain(entityId) {
  return (entityId || '').split('.')[0];
}

/**
 * Checks whether an entity id belongs to a domain supported by the card.
 *
 * @param {string|undefined} entityId
 * @return {boolean}
 */
export function isSupportedEntity(entityId) {
  return consts.SUPPORTED_DOMAINS.includes(getEntityDomain(entityId));
}

/**
 * Resolves a canonical card action ('start_mowing', 'pause', 'dock', 'stop'…)
 * to the actual HA service name for the given domain.
 * Unknown actions/domains fall through unchanged.
 *
 * @param {string} domain - 'lawn_mower' or 'vacuum'.
 * @param {string} action - Canonical action key.
 * @return {string} Service name, e.g. 'return_to_base'.
 */
export function resolveService(domain, action) {
  return consts.DOMAIN_SERVICE_MAP[domain]?.[action] ?? action;
}

/**
 * Checks a supported_features bitmask for a domain feature flag.
 *
 * Rules:
 * - bitmask empty/undefined (legacy integrations) → true (don't hide buttons);
 * - unknown domain → true;
 * - flag not present in the domain model → false (feature doesn't exist there);
 * - otherwise → bit check.
 *
 * @param {string} domain - 'lawn_mower' or 'vacuum'.
 * @param {number|undefined|null} features - supported_features attribute.
 * @param {string} flag - Feature key from DOMAIN_FEATURES, e.g. 'PAUSE'.
 * @return {boolean}
 */
export function supportsFeature(domain, features, flag) {
  const domainFeatures = consts.DOMAIN_FEATURES[domain];
  if (!domainFeatures) return true;     // неизвестный домен — не скрываем
  const bit = domainFeatures[flag];
  if (bit === undefined) return false;  // фичи нет в домене — скрываем даже без битмаски
  if (!features) return true;           // нет битмаски — обратная совместимость
  return (features & bit) !== 0;
}

// ─── Entities ────────────────────────────────────────────────────────────────

/**
 * Entity id of an entities-card row: plain string or `{ entity: … }` object.
 *
 * @param {string|Object} row
 * @return {string|undefined}
 */
export function rowEntityId(row) {
  if (typeof row === 'string') return row || undefined;
  return row?.entity || row?.entity_id || undefined;
}

/**
 * All entity ids whose state the card renders, independent of availability.
 * Used by shouldUpdate() to decide whether a hass update is relevant.
 *
 * Includes: main entity, all entities of the device (autodetected tips,
 * error/zone/schedule/party/lock sensors, settings), user-configured
 * `*_card` / `settings_card` rows (strings and `{entity}` objects),
 * `stats` entities of all state groups and the camera.
 *
 * @param {Object} config - Card config.
 * @param {string[]} [deviceEntityIds] - Entity ids of the main entity's device.
 * @return {string[]} Unique entity ids.
 */
export function collectEntityIds(config, deviceEntityIds = []) {
  if (!config) return [];
  const ids = new Set();
  const add = (id) => {
    if (typeof id === 'string' && id) ids.add(id);
  };

  add(config.entity);
  add(config.camera);
  add(config.zone_entity);
  add(config.progress_entity);
  deviceEntityIds.forEach(add);

  const rowLists = [
    config.settings_card,
    config.settings,
    ...Object.keys(consts.CARD_MAP).map((type) => config[`${type}_card`]),
  ];
  rowLists.forEach((rows) => {
    if (Array.isArray(rows)) rows.forEach((row) => add(rowEntityId(row)));
  });

  if (isObject(config.stats)) {
    Object.values(config.stats).forEach((items) => {
      if (Array.isArray(items)) items.forEach((item) => add(rowEntityId(item)));
    });
  }

  return [...ids];
}

// ─── Stats templates ─────────────────────────────────────────────────────────

/**
 * Builds the Jinja template sent to `render_template` for a stats item.
 * `value` is resolved on the HA side (`states()` / `state_attr()`), so HA
 * tracks the entity and pushes a new result when it changes.
 *
 * @param {Object} item - Stats item: { entity, attribute, template, ... }.
 * @return {string|null} Template string, or null if the item has no template.
 */
export function buildStatTemplate(item) {
  const template = item?.template || item?.value_template;
  if (!template) return null;

  const entityId = rowEntityId(item);
  if (!entityId) return template;

  const id = JSON.stringify(entityId);
  const src = item.attribute
    ? `state_attr(${id}, ${JSON.stringify(item.attribute)})`
    : `states(${id})`;
  return `{% set value = ${src} %}${template}`;
}

/**
 * Subscription / render key of a stats item. Contains everything the
 * rendered result depends on, so editing the template, attribute or entity
 * creates a new subscription instead of reusing the stale one.
 *
 * @param {string} group - Active stats group ('default', 'mowing', …).
 * @param {number} index - Item index inside the group.
 * @param {Object} item - Stats item.
 * @return {string}
 */
export function statKey(group, index, item) {
  return JSON.stringify([
    group,
    index,
    rowEntityId(item) ?? null,
    item?.attribute ?? null,
    item?.template || item?.value_template || null,
  ]);
}

// ─── Actions ─────────────────────────────────────────────────────────────────

/**
 * Normalizes an action config for Home Assistant's `hass-action` handler.
 * Converts legacy formats:
 * - `{ service, service_data }` without `action` → `perform-action`;
 * - `action: call-service` → `perform-action`;
 * - `service` → `perform_action`, `service_data` → `data`.
 * Other keys (`confirmation`, `target`, `entity`, …) are kept as is.
 *
 * @param {Object} action
 * @return {Object|null} Normalized action, or null if nothing to do.
 */
export function normalizeAction(action) {
  if (!isObject(action)) return null;

  const { service, service_data, ...rest } = action;
  const result = { ...rest };

  if (!result.action && service) result.action = 'perform-action';
  if (result.action === 'call-service') result.action = 'perform-action';

  if (result.action === 'perform-action') {
    if (!result.perform_action && service) result.perform_action = service;
    if (service_data && result.data === undefined) {
      const { entity_id, ...data } = service_data;
      result.data = data;
      if (entity_id && !result.target) result.target = { entity_id };
    }
  }

  return result.action ? result : null;
}

// ─── Accessibility ───────────────────────────────────────────────────────────

/**
 * Keydown handler for clickable non-button elements (`role="button"`).
 * Enter or Space triggers the element's own click handler, so mouse and
 * keyboard share one code path.
 *
 * @param {KeyboardEvent} ev
 * @return {void}
 */
export function clickOnActivationKey(ev) {
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  if (ev.target !== ev.currentTarget) return;
  ev.preventDefault();
  ev.currentTarget.click();
}

// ─── Zone / fan speed selectors ──────────────────────────────────────────────

/** Domains whose entities can act as a zone selector. */
export const ZONE_ENTITY_DOMAINS = ['select', 'input_select'];

/**
 * Options of a select / input_select entity.
 *
 * @param {Object|undefined} stateObj
 * @return {string[]} Options, or an empty list if there are none.
 */
export function getSelectOptions(stateObj) {
  const options = stateObj?.attributes?.options;
  return Array.isArray(options) ? options.map(String) : [];
}

/**
 * Service call that switches a zone selector to the given option.
 * Works for `select.*` and `input_select.*` entities.
 *
 * @param {string} entityId - e.g. 'select.mower_zone'.
 * @param {string} option - Option to select.
 * @return {{service: string, data: Object}|null} null for unsupported domains.
 */
export function buildSelectOptionCall(entityId, option) {
  const domain = getEntityDomain(entityId);
  if (!ZONE_ENTITY_DOMAINS.includes(domain)) return null;
  return {
    service: `${domain}.select_option`,
    data: { entity_id: entityId, option },
  };
}

/**
 * Fan (suction) speeds a vacuum offers.
 * Empty unless the entity is a vacuum that supports FAN_SPEED and exposes
 * a non-empty `fan_speed_list`.
 *
 * @param {Object|undefined} stateObj - Main entity state.
 * @return {string[]}
 */
export function getFanSpeedList(stateObj) {
  if (getEntityDomain(stateObj?.entity_id) !== consts.VACUUM_SERVICE) return [];
  const features = stateObj?.attributes?.supported_features;
  if (!supportsFeature(consts.VACUUM_SERVICE, features, 'FAN_SPEED')) return [];
  const list = stateObj?.attributes?.fan_speed_list;
  return Array.isArray(list) ? list.map(String) : [];
}

/**
 * Builds the toolbar selector descriptors (zone, fan speed).
 * A selector is shown only when it has at least two options to choose from.
 *
 * @param {Object} params
 * @param {Object} [params.zoneEntity] - select / input_select state object.
 * @param {Object} [params.mainEntity] - Main (vacuum / lawn_mower) state object.
 * @param {boolean} [params.showZone=true]
 * @param {boolean} [params.showFanSpeed=true]
 * @param {Object} [params.labels] - { zone, fan_speed } labels.
 * @param {Function} [params.formatZone] - (stateObj, option) => display text.
 * @param {Function} [params.formatFanSpeed] - (stateObj, speed) => display text.
 * @return {Array<{key: string, icon: string, label: string, value: string,
 *   valueLabel: string, entityId: string, options: Array<{value: string, label: string}>}>}
 */
export function buildToolbarSelectors({
  zoneEntity,
  mainEntity,
  showZone = true,
  showFanSpeed = true,
  labels = {},
  formatZone = (_s, v) => v,
  formatFanSpeed = (_s, v) => v,
} = {}) {
  const selectors = [];
  const usable = (s) =>
    !!s && s.state !== consts.STATE_UNAVAILABLE && s.state !== consts.STATE_UNKNOWN;

  if (showZone && usable(zoneEntity)) {
    const options = getSelectOptions(zoneEntity);
    if (options.length > 1) {
      selectors.push({
        key: 'zone',
        icon: consts.ACTION_BUTTONS[consts.ACTION_SELECT_ZONE].icon,
        label: labels.zone ?? 'Zone',
        entityId: zoneEntity.entity_id,
        value: zoneEntity.state,
        valueLabel: formatZone(zoneEntity, zoneEntity.state),
        options: options.map((o) => ({
          value: o,
          label: formatZone(zoneEntity, o),
        })),
      });
    }
  }

  if (showFanSpeed && usable(mainEntity)) {
    const speeds = getFanSpeedList(mainEntity);
    if (speeds.length > 1) {
      const current = mainEntity.attributes?.fan_speed;
      selectors.push({
        key: 'fan_speed',
        icon: consts.ACTION_BUTTONS[consts.ACTION_FAN_SPEED].icon,
        label: labels.fan_speed ?? 'Fan speed',
        entityId: mainEntity.entity_id,
        value: current == null ? undefined : String(current),
        valueLabel: current == null ? '-' : formatFanSpeed(mainEntity, String(current)),
        options: speeds.map((s) => ({
          value: s,
          label: formatFanSpeed(mainEntity, s),
        })),
      });
    }
  }

  return selectors;
}

// ─── Actions editor ──────────────────────────────────────────────────────────

/** Toolbar buttons whose behaviour can be overridden via `actions:`, with feature flag. */
const OVERRIDABLE_ACTIONS = [
  [consts.ACTION_START, 'START'],
  [consts.ACTION_TURN_ON, 'TURN_ON'],
  [consts.ACTION_PAUSE, 'PAUSE'],
  [consts.ACTION_DOCK, 'DOCK'],
  [consts.ACTION_STOP, 'STOP'],
  [consts.ACTION_LOCATE, 'LOCATE'],
  [consts.ACTION_CLEAN_SPOT, 'CLEAN_SPOT'],
  [consts.ACTION_EDGECUT, null],
];

/**
 * Keys of `actions:` the visual editor should offer for an entity.
 * Показываем только кнопки, которые карта реально может отрисовать для
 * домена/фич сущности, плюс любые ключи, уже заданные в конфиге.
 *
 * @param {Object} params
 * @param {string} [params.domain] - Entity domain (lawn_mower / vacuum).
 * @param {number} [params.features] - supported_features bitmask.
 * @param {boolean} [params.edgecut] - Whether the Edgecut button applies.
 * @param {Object} [params.actions] - Current `actions:` config.
 * @return {string[]}
 */
export function getOverridableActions({
  domain,
  features,
  edgecut = false,
  actions = {},
} = {}) {
  const configured = isObject(actions) ? Object.keys(actions) : [];
  const canStart = supportsFeature(domain, features, 'START');
  return OVERRIDABLE_ACTIONS.filter(([key, flag]) => {
    if (configured.includes(key)) return true;
    if (key === consts.ACTION_EDGECUT) return edgecut;
    // turn_on — запасной вариант старта, если START не поддерживается
    if (key === consts.ACTION_TURN_ON && canStart) return false;
    return supportsFeature(domain, features, flag);
  }).map(([key]) => key);
}

/**
 * Removes empty overrides from an `actions:` object.
 * Пустое значение (ui_action «Действие по умолчанию») = вернуть кнопке
 * стандартное поведение, поэтому ключ удаляется.
 *
 * @param {Object} actions
 * @return {Object|undefined} Cleaned object, or undefined if nothing is left.
 */
export function cleanActionsConfig(actions) {
  if (!isObject(actions)) return undefined;
  const cleaned = Object.fromEntries(
    Object.entries(actions).filter(
      ([, v]) => isObject(v) && Object.keys(v).length > 0,
    ),
  );
  return Object.keys(cleaned).length ? cleaned : undefined;
}
