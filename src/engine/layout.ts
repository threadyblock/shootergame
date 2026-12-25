export interface Rect { left: number; top: number; right: number; bottom: number }
/** Width divided by height. */
export interface Aspects { min: number; max: number }
export interface Placement { x: number; y: number; width: number; height: number }

function fit(area: Rect, { min, max }: Aspects): Placement {
  const areaWidth = Math.max(0, area.right - area.left);
  const areaHeight = Math.max(1, area.bottom - area.top);
  const aspect = Math.min(max, Math.max(min, areaWidth / areaHeight));
  const width = Math.max(0, Math.min(areaWidth, areaHeight * aspect));
  const height = width / aspect;
  return {
    x: area.left + (areaWidth - width) / 2,
    y: area.top + (areaHeight - height) / 2,
    width,
    height,
  };
}

/**
 * Largest placement of the game in `area`, in whichever allowed shape fills it best, that keeps clear of an obstacle in the
 * bottom-right corner, by moving to its left or above it only when they would overlap.
 */
export function placeGame(area: Rect, aspects: Aspects, obstacle?: Rect): Placement {
  const full = fit(area, aspects);
  if (!obstacle || full.x + full.width <= obstacle.left || full.y + full.height <= obstacle.top) return full;
  const beside = fit({ ...area, right: Math.min(area.right, obstacle.left) }, aspects);
  const above = fit({ ...area, bottom: Math.min(area.bottom, obstacle.top) }, aspects);
  return beside.width >= above.width ? beside : above;
}
