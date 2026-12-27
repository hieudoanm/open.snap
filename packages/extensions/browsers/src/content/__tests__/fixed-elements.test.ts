import { afterEach, describe, expect, it, vi } from 'vitest';
import { FixedElementHider } from '../fixed-elements';

describe('FixedElementHider', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  function setup() {
    document.body.innerHTML = '';
    return new FixedElementHider();
  }

  it('returns 0 with no body', () => {
    const hider = new FixedElementHider();
    // jsdom always has a body; empty body yields no elements
    expect(hider.hide(1000, 1000)).toBe(0);
  });

  it('hides fixed and sticky elements below the area cap', () => {
    const hider = setup();
    const fixed = document.createElement('div');
    fixed.dataset.position = 'fixed';
    fixed.getBoundingClientRect = () =>
      ({
        width: 100,
        height: 50,
        top: 0,
        left: 0,
        right: 100,
        bottom: 50,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(fixed);

    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      position: 'fixed',
      display: 'block',
      visibility: 'visible',
    } as CSSStyleDeclaration);

    expect(hider.hide(1000, 1000)).toBe(1);
    expect(fixed.style.getPropertyValue('visibility')).toBe('hidden');
    expect(fixed.style.getPropertyPriority('visibility')).toBe('important');
    expect(hider.hiddenCount).toBe(1);
  });

  it('is idempotent while elements are hidden', () => {
    const hider = setup();
    const fixed = document.createElement('div');
    fixed.dataset.position = 'fixed';
    fixed.getBoundingClientRect = () =>
      ({
        width: 10,
        height: 10,
        top: 0,
        left: 0,
        right: 10,
        bottom: 10,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(fixed);
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      position: 'fixed',
      display: 'block',
      visibility: 'visible',
    } as CSSStyleDeclaration);

    expect(hider.hide(100, 100)).toBe(1);
    expect(hider.hide(100, 100)).toBe(1);
  });

  it('skips non-fixed, hidden, zero-size and huge elements', () => {
    const hider = setup();
    const mk = (position: string, w: number, h: number, display = 'block') => {
      const node = document.createElement('div');
      node.getBoundingClientRect = () =>
        ({
          width: w,
          height: h,
          top: 0,
          left: 0,
          right: w,
          bottom: h,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect;
      document.body.appendChild(node);
      return node;
    };
    const staticEl = mk('static', 10, 10);
    const noneEl = mk('fixed', 10, 10, 'none');
    const zeroEl = mk('fixed', 0, 10);
    const hugeEl = mk('fixed', 1000, 1000); // ratio 1 > 0.85 of 100x100? use big viewport
    const hiddenVis = mk('sticky', 10, 10);

    const styles = new Map<Element, Partial<CSSStyleDeclaration>>([
      [
        staticEl,
        { position: 'static', display: 'block', visibility: 'visible' },
      ],
      [noneEl, { position: 'fixed', display: 'none', visibility: 'visible' }],
      [zeroEl, { position: 'fixed', display: 'block', visibility: 'visible' }],
      [hugeEl, { position: 'fixed', display: 'block', visibility: 'visible' }],
      [
        hiddenVis,
        { position: 'sticky', display: 'block', visibility: 'hidden' },
      ],
    ]);
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
      (node) => styles.get(node as Element) as CSSStyleDeclaration
    );

    // viewport 100x100 => hugeEl (1000x1000, ratio huge) skipped
    expect(hider.hide(100, 100)).toBe(0);
    expect(hider.hiddenCount).toBe(0);
  });

  it('hides a sticky element and restores it', () => {
    const hider = setup();
    const sticky = document.createElement('div');
    sticky.style.visibility = 'collapse';
    sticky.style.setProperty('visibility', 'collapse', 'important');
    sticky.getBoundingClientRect = () =>
      ({
        width: 10,
        height: 10,
        top: 0,
        left: 0,
        right: 10,
        bottom: 10,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(sticky);
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      position: 'sticky',
      display: 'block',
      visibility: 'visible',
    } as CSSStyleDeclaration);

    expect(hider.hide(500, 500)).toBe(1);
    hider.restore();
    expect(hider.hiddenCount).toBe(0);
    expect(sticky.style.getPropertyValue('visibility')).toBe('collapse');
    expect(sticky.style.getPropertyPriority('visibility')).toBe('important');
  });

  it('restores inline visibility when no priority was set', () => {
    const hider = setup();
    const fixed = document.createElement('div');
    fixed.style.visibility = 'visible';
    fixed.getBoundingClientRect = () =>
      ({
        width: 10,
        height: 10,
        top: 0,
        left: 0,
        right: 10,
        bottom: 10,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(fixed);
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      position: 'fixed',
      display: 'block',
      visibility: 'visible',
    } as CSSStyleDeclaration);

    expect(hider.hide(500, 500)).toBe(1);
    hider.restore();
    expect(fixed.style.visibility).toBe('visible');
    expect(hider.hiddenCount).toBe(0);
  });
});
