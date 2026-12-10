// @vitest-environment happy-dom
// #1: шаблоны stats не «замерзают» и переподписываются после правок/переподключения.

import { afterEach, describe, expect, it } from 'vitest';
import '../src/elements/lc-stats';
import { makeHass, makeState } from './helpers/fake-hass';

function makeConnection() {
  const subs = [];
  return {
    subs,
    active: () => subs.filter((s) => !s.closed),
    subscribeMessage(callback, msg) {
      const sub = { callback, msg, closed: false };
      subs.push(sub);
      return Promise.resolve(() => {
        sub.closed = true;
      });
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

async function mount(stats, connection) {
  const hass = makeHass({
    states: { 'sensor.km': makeState('sensor.km', '10') },
  });
  hass.connection = connection;
  const el = document.createElement('lc-stats');
  el.hass = hass;
  el.stats = stats;
  el.state = 'docked';
  document.body.appendChild(el);
  await el.updateComplete;
  await flush();
  return el;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('lc-stats templates', () => {
  it('sends a template that reads the entity on the HA side', async () => {
    const conn = makeConnection();
    await mount({ default: [{ entity: 'sensor.km', template: '{{ value }}' }] }, conn);

    expect(conn.subs).toHaveLength(1);
    expect(conn.subs[0].msg.type).toBe('render_template');
    expect(conn.subs[0].msg.template).toBe(
      '{% set value = states("sensor.km") %}{{ value }}',
    );
    // значение больше не замораживается в variables при подписке
    expect(conn.subs[0].msg.variables).not.toHaveProperty('value');
  });

  it('renders every new result pushed by HA', async () => {
    const conn = makeConnection();
    const el = await mount(
      { default: [{ entity: 'sensor.km', template: '{{ value }}' }] },
      conn,
    );

    conn.subs[0].callback({ result: '10' });
    await el.updateComplete;
    expect(el.shadowRoot.querySelector('.stats-value').textContent).toContain('10');

    conn.subs[0].callback({ result: '20' });
    await el.updateComplete;
    expect(el.shadowRoot.querySelector('.stats-value').textContent).toContain('20');
  });

  it('resubscribes when the template is edited', async () => {
    const conn = makeConnection();
    const el = await mount(
      { default: [{ entity: 'sensor.km', template: '{{ value }}' }] },
      conn,
    );

    el.stats = { default: [{ entity: 'sensor.km', template: '{{ value }} km' }] };
    await el.updateComplete;
    await flush();

    expect(conn.subs).toHaveLength(2);
    expect(conn.subs[0].closed).toBe(true);
    expect(conn.active()).toHaveLength(1);
    expect(conn.active()[0].msg.template).toContain('{{ value }} km');
  });

  it('resubscribes after being removed from and re-added to the DOM', async () => {
    const conn = makeConnection();
    const el = await mount(
      { default: [{ entity: 'sensor.km', template: '{{ value }}' }] },
      conn,
    );

    el.remove();
    await flush();
    expect(conn.active()).toHaveLength(0);

    document.body.appendChild(el);
    await flush();
    expect(conn.active()).toHaveLength(1);
  });

  it('does not subscribe twice on unrelated hass updates', async () => {
    const conn = makeConnection();
    const el = await mount(
      { default: [{ entity: 'sensor.km', template: '{{ value }}' }] },
      conn,
    );

    el.hass = { ...el.hass, states: { ...el.hass.states } };
    await el.updateComplete;
    await flush();
    expect(conn.subs).toHaveLength(1);
  });
});
