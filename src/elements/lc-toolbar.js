import { LitElement, html, nothing, css } from 'lit';
import * as consts from '../constants';
import { supportsFeature } from '../helpers';
import localize from '../localize';
import './lc-button';
import './lc-linear-progress';

class LandroidToolbar extends LitElement {
  static get styles() {
    return css`
      :host {
        display: contents;
      }

      .toolbar {
        min-height: 30px;
        display: flex;
        flex-direction: row;
        flex-flow: row wrap;
        flex-wrap: wrap;
        justify-content: space-evenly;
        padding: 5px;
        background: var(--_lc-toolbar-background, transparent);
        border-top: var(--_lc-toolbar-border, 1px solid var(--_lc-divider-color));
      }

      .toolbar ha-icon-button {
        color: var(--_lc-toolbar-text-color);
        flex-direction: column;
      }

      .toolbar ha-icon-button ha-icon {
        display: flex;
        align-items: center;
      }

      .toolbar ha-button {
        color: var(--_lc-toolbar-text-color);
        display: flex;
        align-items: center;
        margin-right: 5px;
      }

      .toolbar ha-button ha-icon {
        margin-right: 5px;
        color: var(--_lc-toolbar-icon-color);
      }

      .toolbar ha-button span {
        color: var(--_lc-toolbar-text-color);
        display: flex;
        align-items: center;
      }

      .toolbar ha-icon,
      .toolbar ha-icon-button ha-icon {
        color: var(--_lc-toolbar-icon-color);
        display: flex;
      }

      .fill-gap {
        flex-grow: 1;
      }

      .toolbar {
        position: relative;
      }

      .selector-button[aria-expanded='true'] ha-icon {
        color: var(--primary-color);
      }

      .selector-menu {
        position: absolute;
        bottom: calc(100% - 4px);
        z-index: 8;
        min-width: 160px;
        max-width: calc(100% - 8px);
        overflow-y: auto;
        box-sizing: border-box;
        padding: 4px 0;
        background: var(--card-background-color, var(--ha-card-background, #fff));
        color: var(--primary-text-color);
        border-radius: var(--ha-card-border-radius, 12px);
        box-shadow:
          0 4px 12px rgba(0, 0, 0, 0.25),
          0 1px 3px rgba(0, 0, 0, 0.2);
        border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
        text-align: start;
      }

      .selector-menu .menu-title {
        padding: 6px 16px 4px;
        font-size: 0.75rem;
        font-weight: 500;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
      }

      .selector-menu .menu-item {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-height: 36px;
        padding: 0 16px;
        box-sizing: border-box;
        border: none;
        background: none;
        color: inherit;
        font: inherit;
        font-size: 0.875rem;
        text-align: start;
        cursor: pointer;
      }

      .selector-menu .menu-item:hover,
      .selector-menu .menu-item:focus-visible {
        background: var(--secondary-background-color, rgba(127, 127, 127, 0.12));
        outline: none;
      }

      .selector-menu .menu-item ha-icon {
        --mdc-icon-size: 20px;
        width: 20px;
        color: var(--primary-color);
        flex: none;
      }

      .selector-menu .menu-item[aria-selected='true'] {
        color: var(--primary-color);
        font-weight: 500;
      }

      .selector-menu .menu-item span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `;
  }

  connectedCallback() {
    super.connectedCallback();
    this.style.display = 'contents';
  }

  static get properties() {
    return {
      hass: { type: Object },
      state: { type: String },
      domain: { type: String },
      supportedFeatures: { type: Number },
      entityId: { type: String },
      edgecutEntityId: { type: String },
      showEdgecut: { type: Boolean },
      showToolbar: { type: Boolean },
      settingsEntity: { type: Object },
      showConfigCard: { type: Boolean },
      shortcuts: { type: Array },
      dailyProgress: { type: Object },
      selectors: { type: Array },
      _openSelector: { type: String, state: true },
    };
  }

  /**
   * Проверяет supported_features для текущего домена.
   * Если битмаска не задана (0/undefined — старые интеграции),
   * кнопки не скрываем (обратная совместимость).
   */
  _can(feature) {
    return supportsFeature(this.domain, this.supportedFeatures, feature);
  }

  _renderButtonsForState() {
    const { state, domain, showEdgecut } = this;
    const S = consts.DOMAIN_STATES[domain] || consts.COMMON_STATES;


    const startBtn = (label) =>
      this._can('START')
        ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_START}></lc-button>`
        : this._can('TURN_ON')
          ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_TURN_ON}></lc-button>`
          : nothing;
    const pauseBtn = (label) =>
      this._can('PAUSE')
        ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_PAUSE}></lc-button>`
        : nothing;
    const dockBtn = (label) =>
      this._can('DOCK')
        ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_DOCK}></lc-button>`
        : nothing;
    const stopBtn = (label) =>
      this._can('STOP')
      ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_STOP}></lc-button>`
      : nothing;
    const locateBtn = (label) =>
      this._can('LOCATE')
        ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_LOCATE}></lc-button>`
        : nothing;
    const cleanSpotBtn = (label) =>
      this._can('CLEAN_SPOT')
        ? html`<lc-button .label=${label} .entityId=${this.entityId} action=${consts.ACTION_CLEAN_SPOT}></lc-button>`
        : nothing;
    const edgecutBtn = (label) =>
      showEdgecut && this.edgecutEntityId
        ? html`<lc-button .label=${label} .entityId=${this.edgecutEntityId} action=${consts.ACTION_EDGECUT}></lc-button>`
        : nothing;

    switch (state) {
      case S.MOWING:
      case S.EDGECUT:
      case S.SEARCHING_ZONE:
      case S.STARTING:
      case S.ZONING:
      case S.ON:
      case S.CLEANING:
        return html`${pauseBtn(true)}${stopBtn(true)}${dockBtn(true)}${locateBtn(true)}`;

      case S.PAUSED:
        return html`${startBtn(false)}${edgecutBtn(false)}${stopBtn(false)}${dockBtn(false)}${locateBtn(false)}${cleanSpotBtn(false)}`;

      case S.RETURNING:
        return html`${pauseBtn(false)}${stopBtn(false)}${locateBtn(false)}`;

      case S.ERROR:
      case S.ESCAPED_DIGITAL_FENCE:
        return html`${dockBtn(false)}${stopBtn(false)}${locateBtn(false)}`;

      default: // S.DOCKED, S.IDLE, S.RAINDELAY:
        return html`${startBtn(false)}${edgecutBtn(false)}
        ${ S.IDLE === state ? dockBtn(false) : nothing }
        ${locateBtn(false)}${cleanSpotBtn(false)}`;
    }
  }

  /**
   * Кнопки выбора (зона, мощность всасывания) — такие же иконки, как
   * остальные кнопки тулбара. Текущее значение — в подсказке, список
   * вариантов — во всплывающем меню над кнопкой.
   *
   * selectors: [{ key, icon, label, value, valueLabel, options: [{ value, label }] }]
   */
  _renderSelectorButtons() {
    return (this.selectors ?? []).map((sel) => {
      const open = this._openSelector === sel.key;
      const title = `${sel.label}: ${sel.valueLabel ?? sel.value ?? '-'}`;
      return html`
        <ha-icon-button
          class="selector-button"
          data-selector=${sel.key}
          label=${title}
          title=${title}
          aria-haspopup="listbox"
          aria-expanded=${open ? 'true' : 'false'}
          @click=${(e) => this._toggleSelector(sel.key, e)}
        >
          <ha-icon icon=${sel.icon}></ha-icon>
        </ha-icon-button>
      `;
    });
  }

  _renderSelectorMenu() {
    const sel = (this.selectors ?? []).find(
      (s) => s.key === this._openSelector,
    );
    if (!sel) return nothing;

    return html`
      <div
        class="selector-menu"
        role="listbox"
        aria-label=${sel.label}
        @keydown=${this._onMenuKeydown}
      >
        <div class="menu-title">${sel.label}</div>
        ${sel.options.map(({ value, label }) => {
          const selected = value === sel.value;
          return html`
            <button
              class="menu-item"
              role="option"
              aria-selected=${selected ? 'true' : 'false'}
              @click=${() => this._choose(sel.key, value, selected)}
            >
              ${selected
                ? html`<ha-icon icon="mdi:check"></ha-icon>`
                : html`<ha-icon></ha-icon>`}
              <span>${label}</span>
            </button>
          `;
        })}
      </div>
    `;
  }

  _toggleSelector(key, e) {
    e?.stopPropagation();
    this._openSelector = this._openSelector === key ? undefined : key;
  }

  _closeSelector() {
    this._openSelector = undefined;
  }

  _choose(key, option, selected) {
    this._closeSelector();
    if (selected) return;
    this.dispatchEvent(
      new CustomEvent('lc-select', {
        detail: { key, option },
        bubbles: true,
        composed: true,
      }),
    );
  }

  _onMenuKeydown(e) {
    const items = [...this.renderRoot.querySelectorAll('.menu-item')];
    const idx = items.indexOf(this.renderRoot.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      this._closeSelector();
      this.renderRoot
        .querySelector(`.selector-button[data-selector="${this._lastOpened}"]`)
        ?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      items[(idx + step + items.length) % items.length]?.focus();
    }
  }

  _onDocumentClick = (e) => {
    if (!this._openSelector) return;
    // Клики по меню и по кнопкам выбора обрабатывают они сами
    const inside = e
      .composedPath()
      .some(
        (el) =>
          el.classList?.contains('selector-menu') ||
          el.classList?.contains('selector-button'),
      );
    if (!inside) this._closeSelector();
  };

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('click', this._onDocumentClick, true);
  }

  updated(changedProps) {
    super.updated?.(changedProps);
    if (!changedProps.has('_openSelector')) return;

    if (this._openSelector) {
      this._lastOpened = this._openSelector;
      document.addEventListener('click', this._onDocumentClick, true);
      this._positionMenu();
      const menu = this.renderRoot.querySelector('.selector-menu');
      (
        menu?.querySelector('.menu-item[aria-selected="true"]') ??
        menu?.querySelector('.menu-item')
      )?.focus({ preventScroll: true });
    } else {
      document.removeEventListener('click', this._onDocumentClick, true);
    }
  }

  /**
   * Ставит меню над кнопкой (по центру), не выходя за края тулбара,
   * и ограничивает высоту местом над тулбаром внутри карточки
   * (ha-card обрезает всё, что выходит за неё).
   */
  _positionMenu() {
    const toolbar = this.renderRoot.querySelector('.toolbar');
    const menu = this.renderRoot.querySelector('.selector-menu');
    const button = this.renderRoot.querySelector(
      `.selector-button[data-selector="${this._openSelector}"]`,
    );
    if (!toolbar || !menu || !button) return;

    const tb = toolbar.getBoundingClientRect();
    const btn = button.getBoundingClientRect();

    const card = this.getRootNode()?.host?.shadowRoot?.querySelector('ha-card');
    const top = card ? card.getBoundingClientRect().top : 0;
    menu.style.maxHeight = `${Math.max(120, tb.top - top - 8)}px`;

    const width = menu.offsetWidth;
    const center = btn.left - tb.left + btn.width / 2;
    const left = Math.min(
      Math.max(4, center - width / 2),
      Math.max(4, tb.width - width - 4),
    );
    menu.style.left = `${left}px`;
  }

  _renderShortcuts() {
    const shortcuts = this.shortcuts ?? [];
    return shortcuts.map(({ name, icon, action, service, service_data }) => {
      // Обратная совместимость: старый формат → новый
      const resolvedAction =
        action ??
        (service
          ? {
              action: 'perform-action',
              perform_action: service,
              target: service_data?.entity_id
                ? { entity_id: service_data.entity_id }
                : undefined,
              data: Object.fromEntries(
                Object.entries(service_data ?? {}).filter(
                  ([k]) => k !== 'entity_id',
                ),
              ),
            }
          : null);

      if (!resolvedAction) return nothing;

      return html`
        <ha-icon-button
          label="${name}"
          @click="${() =>
            this.dispatchEvent(
              new CustomEvent('lc-shortcut', {
                detail: { action: resolvedAction },
                bubbles: true,
                composed: true,
              }),
            )}"
        >
          <ha-icon icon="${icon}"></ha-icon>
        </ha-icon-button>
      `;
    });
  }

  render() {
    if (!this.showToolbar) return nothing;

    const dp = this.dailyProgress;

    return html`
      <div class="toolbar">
        ${this._renderButtonsForState()}
        ${this._renderSelectorButtons()}
        <div class="fill-gap"></div>
        ${this._renderShortcuts()}
        ${this.settingsEntity
          ? html`
              <ha-icon-button
                label="${localize('action.config')}"
                @click="${() =>
                  this.dispatchEvent(
                    new CustomEvent('lc-toggle-config', {
                      bubbles: true,
                      composed: true,
                    }),
                  )}"
              >
                <ha-icon icon="mdi:tools"></ha-icon>
              </ha-icon-button>
            `
          : nothing}
        ${this._renderSelectorMenu()}
        ${dp
          ? html`
              <lc-linear-progress
                title="${dp.attributes
                  .friendly_name}: ${this.hass.formatEntityState(dp)}"
                aria-hidden="true"
                role="progressbar"
                progress="${dp.state || 0}"
              ></lc-linear-progress>
            `
          : nothing}
      </div>
    `;
  }
}

customElements.define('lc-toolbar', LandroidToolbar);
export default LandroidToolbar;
