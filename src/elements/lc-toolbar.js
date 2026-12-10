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

      .selector-value {
        max-width: 10em;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .selector-options {
        flex-basis: 100%;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 4px;
        padding: 4px 0;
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
   * Кнопки выбора (зона, скорость всасывания). Каждая кнопка показывает
   * текущее значение и раскрывает под тулбаром список вариантов.
   *
   * selectors: [{ key, icon, label, value, valueLabel, options: [{ value, label }] }]
   */
  _renderSelectorButtons() {
    return (this.selectors ?? []).map((sel) => {
      const open = this._openSelector === sel.key;
      const title = `${sel.label}: ${sel.valueLabel ?? sel.value ?? ''}`;
      return html`
        <ha-button
          appearance="plain"
          class="selector-button"
          data-selector=${sel.key}
          title=${title}
          aria-label=${title}
          aria-haspopup="listbox"
          aria-expanded=${open ? 'true' : 'false'}
          @click=${() => this._toggleSelector(sel.key)}
        >
          <ha-icon icon=${sel.icon}></ha-icon>
          <span class="selector-value">${sel.valueLabel ?? sel.value ?? '-'}</span>
        </ha-button>
      `;
    });
  }

  _renderSelectorOptions() {
    const sel = (this.selectors ?? []).find(
      (s) => s.key === this._openSelector,
    );
    if (!sel) return nothing;

    return html`
      <div class="selector-options" role="listbox" aria-label=${sel.label}>
        ${sel.options.map(({ value, label }) => {
          const selected = value === sel.value;
          return html`
            <ha-button
              role="option"
              aria-selected=${selected ? 'true' : 'false'}
              appearance=${selected ? 'filled' : 'plain'}
              size="small"
              @click=${() => this._choose(sel.key, value, selected)}
            >
              ${label}
            </ha-button>
          `;
        })}
      </div>
    `;
  }

  _toggleSelector(key) {
    this._openSelector = this._openSelector === key ? undefined : key;
  }

  _choose(key, option, selected) {
    this._openSelector = undefined;
    if (selected) return;
    this.dispatchEvent(
      new CustomEvent('lc-select', {
        detail: { key, option },
        bubbles: true,
        composed: true,
      }),
    );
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
        ${this._renderSelectorOptions()}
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
