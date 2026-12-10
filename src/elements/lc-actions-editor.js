import { LitElement, html, css, nothing } from 'lit';
import { fireEvent } from 'custom-card-helpers';
import localize from '../localize';
import {
  cleanActionsConfig,
  getEntityDomain,
  getOverridableActions,
} from '../helpers';
import { LAWNMOWER_SERVICE } from '../constants';

/**
 * Визуальный редактор `actions:` — переопределение стандартных кнопок тулбара.
 * Для каждой кнопки — селектор HA `ui_action`; «Действие по умолчанию»
 * убирает переопределение. Изменения отдаются событием `actions-changed`.
 */
export class LandroidActionsEditor extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      config: { type: Object },
    };
  }

  static get styles() {
    return css`
      :host {
        display: block;
      }
      .note {
        color: var(--secondary-text-color);
        margin: 0 0 8px;
      }
    `;
  }

  _keys() {
    const entityId = this.config?.entity;
    const domain = getEntityDomain(entityId);
    const stateObj = entityId ? this.hass?.states?.[entityId] : undefined;
    return getOverridableActions({
      domain,
      features: stateObj?.attributes?.supported_features,
      edgecut: domain === LAWNMOWER_SERVICE || Boolean(this.config?.show_edgecut),
      actions: this.config?.actions,
    });
  }

  _computeLabel = (schema) => localize(`action.${schema.name}`) || schema.name;

  _valueChanged(ev) {
    ev.stopPropagation();
    fireEvent(this, 'actions-changed', {
      value: cleanActionsConfig(ev.detail.value),
    });
  }

  render() {
    if (!this.hass || !this.config) return nothing;

    const schema = this._keys().map((name) => ({
      name,
      selector: { ui_action: {} },
    }));

    return html`
      <p class="note">${localize('editor.actions_note')}</p>
      <ha-form
        .hass=${this.hass}
        .data=${this.config.actions || {}}
        .schema=${schema}
        .computeLabel=${this._computeLabel}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }
}

if (!customElements.get('lc-actions-editor')) {
  customElements.define('lc-actions-editor', LandroidActionsEditor);
}
