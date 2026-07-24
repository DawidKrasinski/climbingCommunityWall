import { describe, expect, it } from 'vitest';
import {
  buildSmoothCurvePath,
  nextRouteVersionNumber,
  validateRouteHierarchy,
  validateRoutePoints,
} from './routeDrawing';

describe('validateRoutePoints', () => {
  it('requires at least 2 in-bounds points', () => {
    expect(validateRoutePoints([{ x: 0.5, y: 0.5 }]).ok).toBe(false);
    expect(validateRoutePoints([
      { x: 0.2, y: 0.3 },
      { x: 0.8, y: 0.7 },
    ]).ok).toBe(true);
  });
});

describe('buildSmoothCurvePath', () => {
  it('returns SVG path starting with M', () => {
    const d = buildSmoothCurvePath(
      [
        { x: 0.1, y: 0.2 },
        { x: 0.5, y: 0.5 },
        { x: 0.9, y: 0.8 },
      ],
      100,
      200,
    );
    expect(d.startsWith('M 10 40')).toBe(true);
    expect(d).toContain('C');
  });
});

describe('nextRouteVersionNumber', () => {
  it('increments max version', () => {
    expect(nextRouteVersionNumber([1, 3, 2])).toBe(4);
    expect(nextRouteVersionNumber([])).toBe(1);
  });
});

describe('validateRouteHierarchy', () => {
  it('requires rock_id', () => {
    expect(validateRouteHierarchy(null).ok).toBe(false);
    expect(validateRouteHierarchy('rock-1').ok).toBe(true);
  });
});
