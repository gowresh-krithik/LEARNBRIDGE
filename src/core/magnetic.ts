export interface Point {
  x: number;
  y: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MagneticOptions {
  /** Multiplier applied when the pointer is pressed down (0..1). */
  pressDamp?: number;
  /** Whether the pointer is currently pressed down on the element. */
  pressed?: boolean;
}

export interface MagneticProfile {
  strength: number;
  maxOffsetX: number;
  maxOffsetY: number;
}

/**
 * Returns false for oversized layout containers (full-page backdrops, huge cards)
 * or degenerate zero-sized elements so magnetic motion stays tactile and refined.
 */
export function isMagneticEligible(width: number, height: number): boolean {
  if (width < 12 || height < 12) return false;
  if (width > 540 || height > 180) return false;
  if (width * height > 90000) return false;
  return true;
}

/**
 * Chooses gentle pull parameters scaled to button dimensions so compact buttons
 * feel lively while wider action cards/tiles move with subtle poise.
 */
export function getMagneticProfile(width: number, height: number): MagneticProfile {
  if (width <= 260 && height <= 64) {
    return { strength: 0.22, maxOffsetX: 5.5, maxOffsetY: 4 };
  }
  return { strength: 0.12, maxOffsetX: 4, maxOffsetY: 3 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes target magnetic translation offset for a pointer relative to a button's
 * RESTING bounding rect (with any active magnetic offset already subtracted).
 */
export function computeMagneticOffset(
  pointer: Point,
  restingRect: RectLike,
  options: MagneticOptions = {}
): Point {
  if (!isMagneticEligible(restingRect.width, restingRect.height)) {
    return { x: 0, y: 0 };
  }

  const profile = getMagneticProfile(restingRect.width, restingRect.height);
  const centerX = restingRect.left + restingRect.width / 2;
  const centerY = restingRect.top + restingRect.height / 2;

  const damp = options.pressed ? (options.pressDamp ?? 0.55) : 1;
  const rawX = (pointer.x - centerX) * profile.strength * damp;
  const rawY = (pointer.y - centerY) * profile.strength * damp;

  const x = clamp(rawX, -profile.maxOffsetX, profile.maxOffsetX);
  const y = clamp(rawY, -profile.maxOffsetY, profile.maxOffsetY);

  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}
