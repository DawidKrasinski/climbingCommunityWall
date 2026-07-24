/**
 * Route line drawing on rock photos — normalized 0..1 coordinates, SVG path output.
 *
 * Used by `RouteDrawingEditor` in the atlas feature.
 */

/** Normalized point on route photo (0..1). */
export type RoutePoint = { x: number; y: number };

export function validateRoutePoints(points: RoutePoint[]): { ok: true } | { ok: false; reason: string } {
  if (points.length < 2) return { ok: false, reason: 'At least 2 points required for a route line' };
  for (const p of points) {
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
      return { ok: false, reason: 'Points must be normalized between 0 and 1' };
    }
  }
  return { ok: true };
}

/** Smooth cubic-bezier path through normalized points (SVG d attribute). */
export function buildSmoothCurvePath(points: RoutePoint[], width: number, height: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = toPx(points[0], width, height);
    return `M ${p.x} ${p.y}`;
  }

  const px = points.map((p) => toPx(p, width, height));
  let d = `M ${px[0].x} ${px[0].y}`;

  for (let i = 0; i < px.length - 1; i++) {
    const p0 = px[Math.max(i - 1, 0)];
    const p1 = px[i];
    const p2 = px[i + 1];
    const p3 = px[Math.min(i + 2, px.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function toPx(p: RoutePoint, width: number, height: number) {
  return { x: p.x * width, y: p.y * height };
}

export function nextRouteVersionNumber(existing: number[]): number {
  if (existing.length === 0) return 1;
  return Math.max(...existing) + 1;
}

export function canPublishRouteVersion(
  points: RoutePoint[],
  photoUrl: string | null,
): { ok: true } | { ok: false; reason: string } {
  if (!photoUrl?.trim()) return { ok: false, reason: 'Route photo is required' };
  return validateRoutePoints(points);
}

/** Route must belong to a rock — no orphan routes. */
export function validateRouteHierarchy(rockId: string | null | undefined): { ok: true } | { ok: false; reason: string } {
  if (!rockId) return { ok: false, reason: 'Select or create a rock before adding a route' };
  return { ok: true };
}
