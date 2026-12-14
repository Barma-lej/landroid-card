import { LitElement, html } from 'lit';
import localize, { getLanguage, setLanguageFromHass } from './localize';
import styles from './styles';
import { version } from '../package.json';
import './landroid-card-editor';
import {
  ZONE_ENTITY_DOMAINS,
  buildToolbarSelectors,
  clickOnActivationKey,
  collectEntityIds,
  getEntityDomain,
  isSupportedEntity,
} from './helpers';
import * as consts from './constants';
import { defaultConfig } from './defaults';
import LandroidCardEditor from './landroid-card-editor';
import { ActionsMixin } from './card/actions-mixin';
import { DiscoveryMixin } from './card/discovery-mixin';
import { ImageMixin } from './card/image-mixin';
import {
  renderCardName,
  renderCardStatus,
  renderTipButton,
} from './card/card-templates';
import './elements/lc-linear-progress';
import './elements/lc-toolbar';
import './elements/lc-stats';

const editorName = 'landroid-card-editor';
customElements.define(editorName, LandroidCardEditor);

console.info(
  `%c LANDROID-CARD %c ${version}`,
  'color: white; background: #ec6a36; font-weight: 700; border: 1px #ec6a36 solid; border-radius: 4px 0px 0px 4px;',
  'color: #ec6a36; background: white; font-weight: 700; border: 1px #ec6a36 solid; border-radius: 0px 4px 4px 0px;',
);

class LandroidCard extends ActionsMixin(DiscoveryMixin(ImageMixin(LitElement))) {

  /**
   * Properties of the LandroidCard element
   *
   * @prop {Object} hass - The Home Assistant instance
   * @prop {Object} config - The user configuration for the card
   * @prop {Boolean} requestInProgress - If a request to the API is currently in progress
   * @prop {Boolean} showSettingsCard - If the card should display a configuration button at the top
   */
  static get properties() {
    return {
      hass: Object,
      config: Object,
      requestInProgress: Boolean,
      showSettingsCard: Boolean,
      preview: { type: Boolean },
      _activeCard: String,
      _resolvedImage: { type: String, state: true },
      _haStateImageReady: Boolean,
    };
  }

  /**
   * The styles for the LandroidCard element
   *
   * @return {CSSResult} The styles for the LandroidCard element
   */
  static get styles() {
    return styles;
  }

  /**
   * Returns a custom element for editing the user configuration.
   * Home Assistant will display this element in the card editor in the dashboard.
   *
   * @return {Element} Custom element for editing the user configuration
   */
  static async getConfigElement() {
    return document.createElement(editorName);
  }

  /**
   * Generates a default stub configuration when adding the card in the UI.
   *
   * @param {Object} hass - Home Assistant instance.
   * @param {Array<string>} entities - Entities present on the current dashboard view.
   * @return {Object} The initial card configuration.
   */
  static getStubConfig(hass, entities = []) {
    // 1. Сначала ищем среди сущностей текущего дашборда
    let found = entities.find(isSupportedEntity);

    // 2. Если на текущем виде косилки нет, ищем по всей системе Home Assistant
    if (!found && hass?.states) {
      found = Object.keys(hass.states).find(isSupportedEntity);
    }

    return {
      entity: found || '',
    };
  }

  /**
   * Returns the entity object from the Home Assistant state based on the provided configuration entity.
   *
   * @return {object|undefined} The entity object from the Home Assistant state, or undefined if the entity does not exist.
   */
  get entity() {
    return this.hass?.states?.[this.config?.entity] || undefined;
  }

  /**
   * Домен основной сущности: 'lawn_mower' или 'vacuum'.
   */
  get entityDomain() {
    return getEntityDomain(this.config?.entity);
  }

  /**
   * Returns the user's selected language code as a string.
   *
   * @return {string} The user's selected language code as a string.
   * @example 'en' for English, 'nl' for Dutch, etc.
   */
  get lang() {
    setLanguageFromHass(this.hass);
    return getLanguage();
  }

  /**
   * Returns 'rtl' if the user's selected language is a right-to-left language, and 'ltr' otherwise.
   *
   * @return {string} 'rtl' if the user's selected language is a right-to-left language, and 'ltr' otherwise.
   */
  get RTL() {
    const langTranslations =
      this.hass?.translationMetadata?.translations?.[
        this.hass?.locale?.language ?? this.hass?.language
      ];
    return langTranslations?.isRTL ? 'rtl' : 'ltr';
  }

  /**
   * Returns whether or not to show the animation on the card.
   * If the user has not specified the 'show_animation' option in the config,
   * this function returns default value.
   * Otherwise, this function returns the value of the 'show_animation' option.
   *
   * @return {boolean} Whether or not to show the animation on the card.
   */
  get showAnimation() {
    return this.config?.show_animation ?? defaultConfig.show_animation;
  }

  /**
   * Returns whether or not the card should be in compact view mode.
   * If the user has specified 'compact_view: true' in the config,
   * this function returns default value.
   * Otherwise, this function returns false.
   *
   * @return {boolean} Whether or not the card should be in compact view mode.
   */
  get compactView() {
    return this.config?.compact_view ?? defaultConfig.compact_view;
  }

  /**
   * Returns whether or not to show the name of the Landroid on the card.
   * If the user has not specified the 'show_name' option in the config,
   * this function returns default value.
   * Otherwise, this function returns the value of the 'show_name' option.
   *
   * @return {boolean} Whether or not to show the name of the Landroid on the card.
   */
  get showName() {
    return this.config?.show_name ?? defaultConfig.show_name;
  }

  /**
   * Returns whether or not to show the status of the Landroid on the card.
   * If the user has not specified the 'show_status' option in the config,
   * this function returns default value.
   * Otherwise, this function returns the value of the 'show_status' option.
   *
   * @return {boolean} Whether or not to show the status of the Landroid on the card.
   */
  get showStatus() {
    return this.config?.show_status ?? defaultConfig.show_status;
  }

  /**
   * Returns whether or not to show the edgecut button on the card.
   * If the user has not specified the 'show_edgecut' option in the config,
   * this function returns default value.
   * Otherwise, this function returns the value of the 'show_edgecut' option.
   *
   * @return {boolean} Whether or not to show the edgecut button on the card.
   */
  get showEdgecut() {
    return this.config?.show_edgecut ?? defaultConfig.show_edgecut;
  }

  /**
   * Whether to show the zone selector on the toolbar.
   *
   * @return {boolean}
   */
  get showZone() {
    return this.config?.show_zone ?? defaultConfig.show_zone;
  }

  /**
   * Whether to show the fan (suction) speed selector on the toolbar.
   *
   * @return {boolean}
   */
  get showFanSpeed() {
    return this.config?.show_fan_speed ?? defaultConfig.show_fan_speed;
  }

  /**
   * Zone selector entity: `zone_entity` from the config, otherwise the
   * device's select entity with translation_key 'zone' (Landroid Cloud).
   *
   * @return {Object|undefined} State object.
   */
  get zoneEntity() {
    const configured = this.config?.zone_entity;
    if (configured) return this.hass?.states?.[configured];

    const found = this._deviceEntities.find(
      (e) =>
        e.translation_key === consts.TK_SELECT_ZONE &&
        ZONE_ENTITY_DOMAINS.includes(getEntityDomain(e.entity_id)),
    );
    return found ? this.hass.states[found.entity_id] : undefined;
  }

  /**
   * Daily progress entity for the toolbar progress bar: `progress_entity`
   * from the config, otherwise the device's sensor with translation_key
   * 'daily_progress' (Landroid Cloud).
   *
   * @return {Object|undefined} State object.
   */
  get progressEntity() {
    const configured = this.config?.progress_entity;
    if (configured) return this.hass?.states?.[configured];
    return this.getEntityByTranslationKey(consts.TK_SENSOR_DAILY_PROGRESS);
  }

  /**
   * Zone and fan speed selectors for the toolbar.
   *
   * @return {Array<Object>}
   */
  get toolbarSelectors() {
    const hass = this.hass;
    return buildToolbarSelectors({
      zoneEntity: this.zoneEntity,
      mainEntity: this.entity,
      showZone: this.showZone,
      showFanSpeed: this.showFanSpeed,
      labels: {
        zone: localize('attr.zone'),
        fan_speed: localize('action.set_fan_speed'),
      },
      formatZone: (stateObj, option) =>
        hass?.formatEntityState?.(stateObj, option) || option,
      formatFanSpeed: (stateObj, speed) =>
        hass?.formatEntityAttributeValue?.(stateObj, 'fan_speed', speed) ||
        speed,
    });
  }

  /**
   * Returns whether or not to show the toolbar on the card.
   * If the user has not specified the 'show_toolbar' option in the config,
   * this function returns default value.
   * Otherwise, this function returns the value of the 'show_toolbar' option.
   *
   * @return {boolean} Whether or not to show the toolbar on the card.
   */
  get showToolbar() {
    return this.config?.show_toolbar ?? defaultConfig.show_toolbar;
  }

  /**
   * How the card behaves when the main entity is unavailable:
   * 'message' — short "Robot is not available" notice (default);
   * 'winter' — full layout, greyed-out image, disabled controls;
   * 'hidden' — the card is hidden on the dashboard.
   *
   * @return {string}
   */
  get unavailableMode() {
    const mode = this.config?.unavailable_mode;
    return consts.UNAVAILABLE_MODES.includes(mode)
      ? mode
      : defaultConfig.unavailable_mode;
  }

  /**
   * True when the main entity is unavailable.
   *
   * @return {boolean}
   */
  get isUnavailable() {
    return this.entity?.state === consts.STATE_UNAVAILABLE;
  }

  /**
   * True when the card shows the winter storage layout
   * (`unavailable_mode: winter` and the entity is unavailable).
   *
   * @return {boolean}
   */
  get isWinter() {
    return (
      this.isUnavailable &&
      this.unavailableMode === consts.UNAVAILABLE_MODE_WINTER
    );
  }

  /**
   * Entity ids whose state changes must re-render the card.
   * Не зависит от доступности сущностей: сенсор, недоступный при первом
   * рендере (например, после перезапуска HA), всё равно отслеживается.
   * Кешируется по реестру сущностей и конфигу.
   *
   * @return {string[]}
   */
  get trackedEntityIds() {
    const registry = this.hass?.entities;
    if (
      this.__trackedCache?.registry === registry &&
      this.__trackedCache?.config === this.config
    ) {
      return this.__trackedCache.result;
    }

    const result = collectEntityIds(
      this.config,
      this._deviceEntities.map((e) => e.entity_id),
    );
    this.__trackedCache = { registry, config: this.config, result };
    return result;
  }

  /**
   * Sets the configuration for the component.
   *
   * @param {Object} config - The configuration object to be set.
   * @throws {Error} If the configuration does not contain an 'entity' key.
   * @throws {Error} If the configuration contains an 'actions' key with an array value.
   *                 The 'actions' key should be an object, not an array.
   * @return {void} This function does not return anything.
   */
  setConfig(config) {
    this._huiCardCache?.clear?.();

    const actions = config.actions;
    if (actions && Array.isArray(actions)) {
      console.warn(localize('warning.actions_array'));
    }

    this.config = { ...config };

    this._activeCard = null;
    this._huiCardCache = new Map();
  }

  /**
   * Returns the size of the card in number of columns.
   * The size depends on the compactView property.
   *
   * @return {number} The size of the card.
   */
  getCardSize() {
    return this.compactView ? 3 : 7;
  }

  /**
   * Grid size of the card in the sections view (HA 2024.11+).
   * Высота карточки зависит от содержимого (всплывающие списки, тулбар),
   * поэтому строки — 'auto'; ширина по умолчанию — вся секция,
   * в компактном виде — половина.
   *
   * @return {Object} Grid options.
   */
  getGridOptions() {
    return {
      columns: this.compactView ? 6 : 12,
      rows: 'auto',
      min_columns: 6,
      min_rows: this.compactView ? 2 : 4,
    };
  }

  /**
   * Indicates if the component should update.
   *
   * @param {Map} changedProps - Map of changed properties.
   * @return {boolean} True if the component should update, false otherwise.
   */
  shouldUpdate(changedProps) {
    // 1. Внутренние реактивные свойства карточки и конфиг
    if (
      changedProps.has('config') ||
      changedProps.has('_activeCard') ||
      changedProps.has('showSettingsCard') ||
      changedProps.has('preview') ||
      changedProps.has('requestInProgress') ||
      changedProps.has('_resolvedImage') ||
      changedProps.has('_haStateImageReady')
    ) {
      return true;
    }

    // 2. Если hass не менялся (или изменились любые другие свойства, кроме hass)
    if (!changedProps.has('hass')) {
      return false;
    }

    const oldHass = changedProps.get('hass');
    if (!oldHass) return true;

    // 3. Реакция на смену темы оформления
    if (
      oldHass.themes !== this.hass.themes ||
      oldHass.selectedTheme !== this.hass.selectedTheme
    ) {
      return true;
    }

    // 4. Реакция на смену языка и локали (форматы дат/чисел, тексты)
    if (
      oldHass.language !== this.hass.language ||
      oldHass.locale !== this.hass.locale
    ) {
      return true;
    }

    // 5. Изменение состояния основной сущности
    const entityId = this.config?.entity;
    if (entityId && oldHass.states[entityId] !== this.hass.states[entityId]) {
      return true;
    }

    // 6. Изменение вспомогательных сущностей (сенсоры устройства, stats,
    //    камера, строки *_card / settings_card). Список пересчитывается
    //    для текущего hass, а не берётся с первого рендера.
    if (
      this.trackedEntityIds.some(
        (id) => oldHass.states[id] !== this.hass.states[id],
      )
    ) {
      return true;
    }

    // 7. Изменился реестр сущностей (добавлены/удалены сущности устройства)
    if (oldHass.entities !== this.hass.entities) {
      return true;
    }

    return false;
  }

  /**
   * Lifecycle method called after the first render.
   * Preloads the standard HA status image element when `image: 'ha'`.
   *
   * @param {Map} changedProps - Map of changed properties.
   * @return {void}
   */
  firstUpdated(changedProps) {
    if (super.firstUpdated) {
      super.firstUpdated(changedProps);
    }
    if (this.imageMode === 'ha') {
      this._preloadHaStateImage();
    }
  }

  /**
   * Lifecycle method to update the component when its properties change.
   *
   * @param {Map} changedProps - Map of changed properties.
   * @return {void} This function does not return anything.
   */
  updated(changedProps) {
    if (super.updated) {
      super.updated(changedProps);
    }

    // Превью в пикере карточек: hass может ещё не быть
    if (!this.hass) return;

    // Пауза/возобновление анимаций HA-изображения согласно show_animation
    this._syncHaAnimations();
  }

  /**
   * Гасит индикатор запроса, когда пришло новое состояние основной сущности
   * или одной из отслеживаемых. Вызывается из willUpdate (до рендера), чтобы
   * смена requestInProgress попала в текущий рендер, а не планировала новый.
   *
   * @param {Map} changedProps - Map of changed properties.
   * @return {void}
   */
  _clearRequestOnStateChange(changedProps) {
    const oldHass = changedProps.get('hass');
    if (!oldHass || !this.hass) return;

    const entityId = this.config?.entity;
    const oldEntityState = oldHass.states?.[entityId]?.state;
    const newEntityState = this.hass.states?.[entityId]?.state;

    if (
      oldEntityState !== newEntityState ||
      this.settingsCardEntitiesChanged(changedProps)
    ) {
      this.setRequestInProgress(false);
    }
  }

  /**
   * Checks if any of the entities specified in the settings card have changed.
   * This is used to determine if the component should update when its properties change.
   *
   * @param {Map} changedProperties - Map of changed properties.
   * @return {boolean} True if any of the entities specified in the settings card have changed, false otherwise.
   */
  settingsCardEntitiesChanged(changedProperties) {
    const oldHass = changedProperties.get('hass');
    if (!oldHass || !this.hass) return false;

    return this.trackedEntityIds.some(
      (entityId) =>
        oldHass.states[entityId]?.state !== this.hass.states[entityId]?.state,
    );
  }

  /**
   * Lifecycle method to update the component when it is connected to the DOM.
   *
   * @return {void} This function does not return anything.
   */
  connectedCallback() {
    super.connectedCallback();
  }

  /**
   * Lifecycle method to clean up when the component is disconnected from the DOM.
   *
   * @return {void} This function does not return anything.
   */
  disconnectedCallback() {
    super.disconnectedCallback();
    this.setRequestInProgress(false);
  }

  /**
   * Hides/shows the host element for `unavailable_mode: hidden`.
   * HA (hui-card) убирает пустую ячейку в секциях по атрибуту hidden.
   *
   * @param {boolean} hide
   * @return {void}
   */
  _setHiddenWhenUnavailable(hide) {
    if (this.hidden === hide) return;
    this.hidden = hide;
    this.style.display = hide ? 'none' : '';
    this.dispatchEvent(
      new CustomEvent('card-visibility-changed', {
        detail: { value: !hide },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Toggles the visibility of the given card type and updates the component to reflect the change.
   *
   * @param {Event} e - The event object.
   * @param {string} cardType - The type of card to toggle.
   * @return {void} This function does not return anything.
   */
  _toggleCardVisibility(e) {
    const cardType = e.currentTarget.dataset.cardType;
    if (cardType) {
      this._activeCard = this._activeCard === cardType ? null : cardType;
    }
  }

  /**
   * Renders a tip button for a given card.
   * label = 0; // none: 0, left: 1 or right: 2
   *
   * @param {string} cardType - The card type.
   * @return {TemplateResult|nothing} The rendered tip button or nothing if the card type is not valid.
   */
  renderTipButton(cardType) {
    return renderTipButton(this, cardType);
  }

  /**
   * Renders the name of the mower.
   *
   * @return {TemplateResult} The rendered name as a lit-html TemplateResult or nothing.
   */
  renderName() {
    return renderCardName(this);
  }

  /**
   * Renders the status of the mower.
   *
   * @return {TemplateResult} The rendered status as a lit-html TemplateResult or nothing.
   */
  renderStatus() {
    return renderCardStatus(this);
  }

  async willUpdate(changedProps) {
    if (super.willUpdate) {
      super.willUpdate(changedProps);
    }
    if (changedProps.has('hass')) {
      setLanguageFromHass(this.hass);
      this._clearRequestOnStateChange(changedProps);
    }
    await this._resolveMediaImage(changedProps);
  }

  /**
   * Renders the HTML template for the component.
   *
   * @return {TemplateResult} The rendered HTML template.
   */
  render() {
    // Режим превью — hass ещё не доступен
    if (!this.hass || !this.config?.entity) {
      return html`
        <ha-card>
          <div class="preview">
            <div class="landroid-wrapper">
              <img
                style="height: ${this.imageSize}px;"
                class="landroid docked"
                src="${this.image}"
                alt=""
              />
            </div>
            <div class="metadata">
              <div class="landroid-name">
                ${this.hass?.localize('component.lawn_mower.entity_component._.name') ?? 'Lawn mower'}
              </div>
            </div>
          </div>
        </ha-card>
      `;
    }

    if (!this.entity) {
      return html`
        <ha-card>
          <div style="padding: 16px; text-align: center; color: var(--secondary-text-color);">
            ${localize('error.entity_not_found', '{entity}', this.config.entity)}
          </div>
        </ha-card>
      `;
    }

    // Скрываем карточку целиком (в редакторе оставляем сообщение)
    this._setHiddenWhenUnavailable(
      this.isUnavailable &&
        this.unavailableMode === consts.UNAVAILABLE_MODE_HIDDEN &&
        !this.preview,
    );

    if (this.isUnavailable && this.unavailableMode !== consts.UNAVAILABLE_MODE_WINTER) {
      return html`
        <ha-card>
          <div class="preview not-available">
            <div class="metadata">
              <div class="not-available">
                ${localize('common.not_available')}
              </div>
            </div>
          </div>
        </ha-card>
      `;
    }

    const state = this.entity?.attributes?.state || this.entity?.state || '-';
    const winter = this.isUnavailable;

    return html`
      <ha-card class=${winter ? 'unavailable' : ''}>
        <div class="tips">
          ${this.renderTipButton(consts.INFOCARD)}
          ${this.renderTipButton(consts.STATISTICSCARD)}
          ${this.renderTipButton(consts.BATTERYCARD)}
        </div>
        ${Object.entries(this.cardEntities).map(([cardType, card]) =>
          this.renderEntitiesCard(card.entities, this._activeCard === cardType),
        )}
        <div class="preview">
          ${this.renderCameraOrImage(state)}
          <div
            class="metadata"
            role="button"
            tabindex="0"
            @click=${this.handleMore}
            @keydown=${clickOnActivationKey}
          >
            <ha-ripple></ha-ripple>
            ${this.renderName()} ${this.renderStatus()}
          </div>
          <lc-stats
            style="display: contents;"
            .hass=${this.hass}
            .stats=${this.config.stats}
            .state=${this.entity?.state}
            @action=${this._handleAction}
          ></lc-stats>
          <lc-toolbar
            ?inert=${winter}
            aria-disabled=${winter ? 'true' : 'false'}
            .hass=${this.hass}
            .state=${state}
            .domain=${this.entityDomain}
            .supportedFeatures=${this.entity?.attributes?.supported_features}
            .entityId=${this.config.entity}
            .edgecutEntityId="${this.getEntityByTranslationKey(
              consts.TK_BUTTON_EDGECUT,
            )?.entity_id}"
            .showEdgecut=${this.showEdgecut && this.entityDomain === consts.LAWNMOWER_SERVICE}
            .showToolbar="${this.showToolbar}"
            .settingsEntity="${this.settingsCardEntities}"
            .showSettingsCard="${this.showSettingsCard}"
            .shortcuts="${this.config.shortcuts ?? []}"
            .dailyProgress="${this.progressEntity || null}"
            @lc-action="${(e) =>
              this.handleAction(e, e.detail.action, e.detail)}"
            .selectors=${this.toolbarSelectors}
            @lc-select=${this.handleSelect}
            @lc-shortcut="${(e) => this.callAction(e.detail.action)}"
            @lc-toggle-config="${() =>
              (this.showSettingsCard = !this.showSettingsCard)}"
          ></lc-toolbar>
        </div>
        ${this.renderEntitiesCard(
          this.settingsCardEntities,
          this.showSettingsCard,
        )}
      </ha-card>
    `;
  }
}

customElements.define('landroid-card', LandroidCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'landroid-card',
  name: localize('common.name'),
  preview: true,
  description: localize('common.description'),
  documentationURL: 'https://github.com/Barma-lej/landroid-card',
  // Landroid card suggestions in the card picker based on entity domain and/or integration
  getEntitySuggestion: (hass, entityId) => {
    if (!isSupportedEntity(entityId)) return null;

    return {
      config: { type: "custom:landroid-card", entity: entityId },
    };
  },
});
