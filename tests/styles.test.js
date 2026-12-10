// @vitest-environment happy-dom
// #8: публичные --lc-* задаются темой и не перекрываются значениями по умолчанию.

import { describe, expect, it } from 'vitest';
import styles from '../src/styles';
import '../src/elements/lc-stats';
import '../src/elements/lc-toolbar';
import '../src/elements/lc-button';

const elementStyles = ['lc-stats', 'lc-toolbar', 'lc-button'].map((tag) => {
  const ctor = customElements.get(tag);
  return [tag, [ctor.styles].flat().map((s) => s.cssText).join('\n')];
});
const allCss = [['card', styles.cssText], ...elementStyles];

describe('theme variables', () => {
  it('never assigns public --lc-* variables', () => {
    for (const [name, css] of allCss) {
      expect(css, name).not.toMatch(/(^|[\s;{])--lc-[\w-]+\s*:/);
    }
  });

  it('reads public variables only as fallbacks of private --_lc-* ones', () => {
    const defs = [...styles.cssText.matchAll(/--_lc-([\w-]+)\s*:\s*var\(--lc-([\w-]+)/g)];
    expect(defs.length).toBeGreaterThan(0);
    for (const [, priv, pub] of defs) expect(pub).toBe(priv);

    // вне определений --_lc-* публичные переменные не используются
    for (const [name, css] of allCss) {
      const withoutDefs = css.replace(/--_lc-[\w-]+\s*:[^;]+;/g, '');
      expect(withoutDefs, name).not.toMatch(/var\(--lc-/);
    }
  });

  it('defines every private variable that is used', () => {
    const defined = new Set(
      [...styles.cssText.matchAll(/(--_lc-[\w-]+)\s*:/g)].map((m) => m[1]),
    );
    for (const [name, css] of allCss) {
      for (const [, used] of css.matchAll(/var\((--_lc-[\w-]+)/g)) {
        expect(defined.has(used), `${name}: ${used}`).toBe(true);
      }
    }
  });

  it('documents the 4px spacing default', () => {
    expect(styles.cssText).toMatch(/--_lc-spacing:\s*var\(--lc-spacing,\s*4px\)/);
  });

});
