// Действия карты: вызовы сервисов HA, пользовательские actions, more-info.
// Миксин: `this` — экземпляр карты (LitElement).

import { fireEvent } from 'custom-card-helpers';
import * as consts from '../constants';
import {
  buildSelectOptionCall,
  normalizeAction,
  resolveService,
} from '../helpers';
import { version } from '../../package.json';

/**
 * Через сколько миллисекунд индикатор запроса гаснет сам, если состояние
 * сущности так и не изменилось (например, интеграция не ответила).
 */
export const REQUEST_TIMEOUT_MS = 30000;

export const ActionsMixin = (superClass) =>
  class extends superClass {
    /**
     * Включает/выключает индикатор запроса. При включении запускает таймаут,
     * который выключит индикатор, если обновление состояния не придёт.
     *
     * @param {boolean} value
     */
    setRequestInProgress(value) {
      clearTimeout(this._requestTimeout);
      this._requestTimeout = undefined;

      if (value) {
        this._requestTimeout = setTimeout(() => {
          this._requestTimeout = undefined;
          this.requestInProgress = false;
        }, REQUEST_TIMEOUT_MS);
      }

      if (this.requestInProgress !== value) {
        this.requestInProgress = value;
      }
    }

    /**
     * Handles the "More Info" action for a given entity.
     * If the `entityId` is an instance of an Event, it retrieves the `entityId`
     * from the `dataset` of the event's current target.
     *
     * @param {string|Event} [entityId=this.entity?.entity_id] - The ID of the entity.
     * @returns {void}
     */
    handleMore(entityId = this.entity?.entity_id) {
      // Если вызвано из обработчика клика (Lit передаёт Event)
      if (entityId instanceof Event) {
        entityId =
          entityId.currentTarget?.dataset?.entityId ?? this.entity?.entity_id;
      }

      if (!entityId) {
        console.error('handleMore: entityId is null or undefined');
        return;
      }

      fireEvent(
        this,
        'hass-more-info',
        { entityId },
        { bubbles: false, composed: true },
      );
    }

    _handleCustomEvent(e) {
      this.handleMore(e.detail?.entityId);
    }

    /**
     * Calls a HA service and handles errors gracefully.
     * Дефолтные сервисы заданы для lawn_mower — ремапим под домен сущности.
     * Пользовательские сервисы (actions:/shortcuts:) идут через callAction.
     *
     * @param {Event} e
     * @param {string} service - e.g. 'lawn_mower.start_mowing'
     * @param {Object} serviceData
     */
    async callService(e, service, serviceData = {}) {
      let [domain, name] = service.split('.');

      if (
        domain === consts.LAWNMOWER_SERVICE &&
        this.entityDomain !== consts.LAWNMOWER_SERVICE
      ) {
        name = resolveService(this.entityDomain, name);
        domain = this.entityDomain;
      }

      const { isRequest = false, ...service_data } = serviceData;

      // Флаг ставим ДО вызова: состояние может смениться раньше,
      // чем придёт ответ, и тогда updated() его уже снимет.
      if (isRequest) {
        this.setRequestInProgress(true);
      }

      try {
        await this.hass.callService(domain, name, service_data);
      } catch (err) {
        console.error(
          `%c LANDROID-CARD %c ${version} `,
          'color: white; background: #ec6a36; font-weight: 700;',
          'color: #ec6a36; background: white; font-weight: 700;',
          `Service call ${service} failed:`,
          err,
        );
        this.setRequestInProgress(false);
      }
    }

    /**
     * Calls a service based on the action parameter and the actions config object.
     *
     * @param {string} action - e.g. `start_mowing`, `edgecut`, `pause`, `dock`.
     * @param {Object} [params] - An object of options.
     * @param {string} [params.defaultService] - Service to call if the action
     *   is not found in the actions config object.
     */
    async handleAction(e, action, params = {}) {
      try {
        const actions = this.config.actions || {};
        const { defaultService = action, ...service_data } = params;
        delete service_data.action;
        actions[action]
          ? await this.callAction(actions[action])
          : await this.callService(e, defaultService, service_data);
      } catch (err) {
        console.error('LANDROID-CARD: handleAction failed:', err);
        fireEvent(this, 'hass-notification', {
          message: `Landroid Card: ${err?.message ?? String(err)}`,
        });
      }
    }

    /**
     * Handles a choice from a toolbar selector (`lc-select` event).
     * - zone      → `select.select_option` / `input_select.select_option`;
     * - fan_speed → `vacuum.set_fan_speed`.
     * Не переопределяется через `actions:` — выбранное значение
     * всё равно нельзя передать в пользовательское действие.
     *
     * @param {CustomEvent} e - detail: { key, option }.
     * @return {Promise<void>}
     */
    async handleSelect(e) {
      const { key, option } = e.detail ?? {};
      if (option == null) return;

      if (key === 'zone') {
        const entityId = this.zoneEntity?.entity_id;
        const call = entityId && buildSelectOptionCall(entityId, option);
        if (!call) return;
        await this.callService(e, call.service, call.data);
      } else if (key === 'fan_speed') {
        await this.callService(
          e,
          `${consts.VACUUM_SERVICE}.${consts.ACTION_FAN_SPEED}`,
          { entity_id: this.config.entity, fan_speed: option },
        );
      }
    }

    /**
     * Executes a Home Assistant action object (`actions:` overrides, `shortcuts`).
     * Выполнение отдаётся самому HA через событие `hass-action` (HA 2023.7+):
     * так работают все стандартные действия (`perform-action`, `navigate`,
     * `url`, `more-info`, `toggle`, `assist`, `fire-dom-event`…) и `confirmation`.
     * Старый формат (`service:` / `call-service`) приводится к `perform-action`.
     *
     * @param {Object} action - The action object.
     * @return {boolean} true if the action was dispatched.
     */
    callAction(action) {
      const tapAction = normalizeAction(action);
      if (!tapAction || tapAction.action === 'none') return false;

      fireEvent(
        this,
        'hass-action',
        {
          config: {
            entity: tapAction.entity ?? this.config?.entity,
            tap_action: tapAction,
          },
          action: 'tap',
        },
        { bubbles: true, composed: true },
      );
      return true;
    }
  };
