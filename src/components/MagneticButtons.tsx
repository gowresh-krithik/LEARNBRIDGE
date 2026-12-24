import { useEffect } from 'react';
import { computeMagneticOffset, isMagneticEligible } from '../core/magnetic';
import { useLearnBridge } from '../context/LearnBridgeContext';

interface SpringState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  active: boolean;
}

const MAGNETIC_SELECTOR = 'button, [role="button"], [role="switch"], a[data-magnetic="true"]';

function canApplyMagnetic(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.dataset.magnetic === 'false') return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;

  // Preserve positioning for React Flow nodes, handles, edges, and overlay backdrops
  if (el.closest('.react-flow__node, .react-flow__handle, .react-flow__edge')) return false;

  const style = window.getComputedStyle(el);
  if (style.position === 'fixed') {
    const rect = el.getBoundingClientRect();
    if (rect.width >= window.innerWidth * 0.5 && rect.height >= window.innerHeight * 0.5) {
      return false;
    }
  }

  const rect = el.getBoundingClientRect();
  return isMagneticEligible(rect.width, rect.height);
}

/**
 * Global site-wide magnetic button controller.
 * Uses the individual CSS `translate` property driven by a damped spring loop so it
 * composes cleanly with Tailwind color transitions and Framer Motion `transform` animations.
 */
export function MagneticButtons() {
  const { state } = useLearnBridge();
  const reducedMotion = Boolean(state.accessibility.reducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (reducedMotion || prefersReduced.matches || !finePointer.matches) {
      return;
    }

    const springs = new Map<HTMLElement, SpringState>();
    let hoveredEl: HTMLElement | null = null;
    let isPressed = false;
    let lastPointer = { x: 0, y: 0 };
    let rafId: number | null = null;

    const ensureLoop = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(step);
    };

    const resetElement = (el: HTMLElement) => {
      const s = springs.get(el);
      if (!s) return;
      s.tx = 0;
      s.ty = 0;
      s.active = false;
      ensureLoop();
    };

    const clearAllImmediately = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      springs.forEach((_, el) => {
        el.style.translate = '';
        el.style.willChange = '';
      });
      springs.clear();
      hoveredEl = null;
      isPressed = false;
    };

    const step = () => {
      rafId = null;

      springs.forEach((s, el) => {
        if (!el.isConnected) {
          springs.delete(el);
          return;
        }

        // Crisp follow when tracking cursor; elastic snapback when releasing
        const stiffness = s.active ? 0.28 : 0.16;
        const damping = s.active ? 0.72 : 0.62;

        s.vx = (s.vx + (s.tx - s.x) * stiffness) * damping;
        s.vy = (s.vy + (s.ty - s.y) * stiffness) * damping;
        s.x += s.vx;
        s.y += s.vy;

        const settled =
          !s.active &&
          Math.abs(s.x) < 0.05 &&
          Math.abs(s.y) < 0.05 &&
          Math.abs(s.vx) < 0.05 &&
          Math.abs(s.vy) < 0.05;

        if (settled) {
          el.style.translate = '';
          el.style.willChange = '';
          springs.delete(el);
        } else {
          el.style.willChange = 'translate';
          el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
        }
      });

      if (springs.size > 0) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const updateTarget = (el: HTMLElement, px: number, py: number) => {
      const existing = springs.get(el) ?? {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        active: true,
      };

      const rawRect = el.getBoundingClientRect();
      // Subtract current active spring offset so calculations use resting geometry (no oscillation)
      const restingRect = {
        left: rawRect.left - existing.x,
        top: rawRect.top - existing.y,
        width: rawRect.width,
        height: rawRect.height,
      };

      const next = computeMagneticOffset({ x: px, y: py }, restingRect, {
        pressed: isPressed,
      });

      existing.tx = next.x;
      existing.ty = next.y;
      existing.active = true;
      springs.set(el, existing);
      ensureLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      lastPointer = { x: e.clientX, y: e.clientY };

      const target = e.target instanceof Element ? e.target.closest(MAGNETIC_SELECTOR) : null;
      const eligible = target && canApplyMagnetic(target) ? target : null;

      if (hoveredEl && hoveredEl !== eligible) {
        resetElement(hoveredEl);
      }

      hoveredEl = eligible;
      if (hoveredEl) {
        updateTarget(hoveredEl, e.clientX, e.clientY);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      isPressed = true;
      if (hoveredEl) {
        updateTarget(hoveredEl, e.clientX, e.clientY);
      }
    };

    const onPointerUp = () => {
      isPressed = false;
      if (hoveredEl) {
        updateTarget(hoveredEl, lastPointer.x, lastPointer.y);
      }
    };

    const onPointerLeaveWindow = () => {
      isPressed = false;
      if (hoveredEl) {
        resetElement(hoveredEl);
        hoveredEl = null;
      }
    };

    const onScroll = () => {
      if (hoveredEl) {
        resetElement(hoveredEl);
        hoveredEl = null;
      }
    };

    const onReducedMotionChange = () => {
      if (prefersReduced.matches) clearAllImmediately();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerLeaveWindow, { passive: true });
    window.addEventListener('blur', onPointerLeaveWindow);
    document.addEventListener('mouseleave', onPointerLeaveWindow);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    prefersReduced.addEventListener?.('change', onReducedMotionChange);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerLeaveWindow);
      window.removeEventListener('blur', onPointerLeaveWindow);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
      window.removeEventListener('scroll', onScroll, { capture: true });
      prefersReduced.removeEventListener?.('change', onReducedMotionChange);
      clearAllImmediately();
    };
  }, [reducedMotion]);

  return null;
}
