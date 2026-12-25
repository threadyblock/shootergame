export interface Rect { left: number; top: number; right: number; bottom: number }
export interface Placement { x: number; y: number; width: number; height: number }

function fit(area: Rect, aspect: number): Placement {
  const areaWidth = area.right - area.left;
  const areaHeight = area.bottom - area.top;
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
 * Largest placement of the game in `area` that keeps clear of an obstacle in the
 * bottom-right corner, by moving to its left or above it only when they would overlap.
 */
export function placeGame(area: Rect, aspect: number, obstacle?: Rect): Placement {
  const full = fit(area, aspect);
  if (!obstacle || full.x + full.width <= obstacle.left || full.y + full.height <= obstacle.top) return full;
  const beside = fit({ ...area, right: Math.min(area.right, obstacle.left) }, aspect);
  const above = fit({ ...area, bottom: Math.min(area.bottom, obstacle.top) }, aspect);
  return beside.width >= above.width ? beside : above;
}
