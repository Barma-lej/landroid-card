// Шаблоны фрагментов карты: чистые функции (card, ...) => TemplateResult.
// `card` — экземпляр LandroidCard. Обработчики событий (@click=${card.handleMore})
// не требуют bind: Lit вызывает слушателя с this = host-компонент.

import { html, nothing } from 'lit';
import * as consts from '../constants';
import {
  clickOnActivationKey,
  isObject,
  wifiStrengthToQuality,
} from '../helpers';
import localize from '../localize';

/**
 * Renders the name of the robot.
 *
 * @param {LandroidCard} card
 * @return {TemplateResult|nothing}
 */
export function renderCardName(card) {
  if (!card.showName || !card.entity) return nothing;

  const name = card.entity.attributes?.friendly_name || card.entity.entity_id;

  return html`
    <div class="landroid-name" title=${name}>
      ${name}
    </div>
  `;
}

/**
 * Renders the status line of the robot.
 * Опциональные Landroid-сенсоры (зона, party mode, lock, rain delay, ошибка)
 * добавляются только если найдены — для vacuum и других интеграций строка
 * остаётся просто локализованным состоянием.
 *
 * @param {LandroidCard} card
 * @return {TemplateResult|nothing}
 */
export function renderCardStatus(card) {
  if (!card.showStatus) return nothing;

  // Зимнее хранение: вместо «Недоступно» — спокойная подпись
  if (card.isWinter) {
    const winterStatus = localize('common.winter_storage');
    return html`
      <div class="status" title=${winterStatus}>
        <span class="status-text status-winter">${winterStatus}</span>
      </div>
    `;
  }

  const state = card.entity?.state;
  const domain = card.domain || card.entity?.entity_id?.split('.')[0];
  const states = consts.DOMAIN_STATES[domain] || consts.COMMON_STATES;

  // Все опциональные сущности — если нет, просто undefined
  const zoneSensor = card.getEntityByTranslationKey(consts.TK_SELECT_ZONE);
  const partyMode = card.getEntityByTranslationKey(consts.TK_SWITCH_PARTY);
  const lockMode = card.getEntityByTranslationKey(consts.TK_SWITCH_LOCK);
  const errorSensor = card.getEntityByTranslationKey(consts.TK_SENSOR_ERROR);

  // unknown/unavailable — нет данных об ошибке, а не ошибка
  const hasError =
    isObject(errorSensor) &&
    !!errorSensor.state &&
    errorSensor.state !== 'no_error' &&
    errorSensor.state !== consts.STATE_UNAVAILABLE &&
    errorSensor.state !== consts.STATE_UNKNOWN;

  let localizedStatus = card.hass.formatEntityState(card.entity) || 'Unknown';

  // rain delay — только если есть сенсор дождя
  if (state === states.RAINDELAY) {
    const rainSensor = card.getEntityByTranslationKey(
      consts.TK_SENSOR_RAINDELAY,
    );
    if (isObject(rainSensor) && rainSensor.state !== consts.STATE_UNAVAILABLE) {
      localizedStatus += ` (${card.hass.formatEntityState(rainSensor)})`;
    }
  }

  // зона — только если есть сенсор зоны
  if (state === states.MOWING && isObject(zoneSensor)) {
    localizedStatus += ` - ${localize('attr.zone')} ${zoneSensor.state}`;
  }

  // расписание — только если есть next_schedule И party mode выключен (или отсутствует)
  if (
    (state === states.DOCKED || state === states.IDLE) &&
    partyMode?.state !== 'on'
  ) {
    const nextScheduledStart = card.getEntityByTranslationKey(
      consts.TK_SENSOR_NEXT_SCHEDULE,
    );
    if (isObject(nextScheduledStart)) {
      const nextDate = new Date(nextScheduledStart.state);
      if (!isNaN(nextDate.getTime()) && Date.now() < nextDate.getTime()) {
        localizedStatus += ` - ${card.getEntityName(
          nextScheduledStart.entity_id,
        )} ${card.hass.formatEntityState(nextScheduledStart)}`;
      }
    }
  }

  // party mode и lock — только если сущность есть и включена
  if (partyMode?.state === 'on') {
    localizedStatus += ` - ${card.getEntityName(partyMode.entity_id)}`;
  }
  if (lockMode?.state === 'on') {
    localizedStatus += ` - ${card.getEntityName(lockMode.entity_id)}`;
  }

  // ошибка — только если есть сенсор ошибки
  if (hasError && state !== states.RAINDELAY) {
    localizedStatus += ` - ${card.hass.formatEntityState(errorSensor)}`;
  }

  return html`
    <div class="status" title=${localizedStatus}>
      <span class="status-text ${hasError ? 'status-error' : ''}"
        >${localizedStatus}</span
      >
      ${card.requestInProgress
        ? html`<ha-spinner size="tiny" aria-busy="true"></ha-spinner>`
        : nothing}
    </div>
  `;
}

/**
 * Renders a tip button for a given card type.
 * labelPosition: none = 0, left = 1, right = 2.
 * entities может содержать объектные строки (type: 'attribute' для battery
 * fallback) — entity_id достаём из обоих форматов, а для attribute-строки
 * показываем значение атрибута, а не состояние.
 *
 * @param {LandroidCard} card
 * @param {string} cardType - The card type ('info' | 'statistics' | 'battery').
 * @return {TemplateResult|nothing}
 */
export function renderTipButton(card, cardType) {
  const cardData = card.cardEntities[cardType];
  if (!cardData) {
    return nothing;
  }

  const first = cardData.entities?.[0];
  const entityId = typeof first === 'string' ? first : first?.entity;
  if (!entityId) {
    return nothing;
  }

  const entity = card.getPatchedStateObj(entityId);
  if (!entity) {
    return nothing;
  }

  const title = card.getEntityName(entityId);

  const isAttrRow = typeof first !== 'string' && first?.type === 'attribute';
  const attrValue = isAttrRow ? entity.attributes?.[first.attribute] : null;

  const translationKey = card.hass.entities?.[entityId]?.translation_key;
  const state =
    translationKey === consts.TK_SENSOR_WIFI
      ? wifiStrengthToQuality(entity.state)
      : isAttrRow && attrValue != null
        ? `${attrValue}${first.suffix ?? ''}`
        : card.hass.formatEntityState(entity);

  const labelContent = html`<div .title="${title}: ${state}">${state}</div>`;

  return html`
    <div
      class="tip"
      role="button"
      tabindex="0"
      aria-label=${`${title}: ${state}`}
      aria-expanded=${card._activeCard === cardType ? 'true' : 'false'}
      @click=${card._toggleCardVisibility}
      @keydown=${clickOnActivationKey}
      data-card-type=${cardType}
    >
      <ha-ripple></ha-ripple>
      ${cardData.labelPosition === 1 ? labelContent : ''}
      <state-badge
        .hass=${card.hass}
        .stateObj=${entity}
        .title=${`${title}: ${state}`}
        .stateColor=${true}
      ></state-badge>
      ${cardData.labelPosition === 2 ? labelContent : ''}
    </div>
  `;
}
