// The circuit: a closed loop drawn as a Catmull-Rom spline through control
// points, sampled into a dense centreline. Everything about position on the
// track — laps, checkpoints, AI steering, off-road checks — is a distance
// along this line, so the race logic never depends on the screen.
import { ROAD_HALF, VIEW } from './config.js';

/** Control points of the loop, in field coordinates. */
const CONTROL = [
  [225, 215], [520, 140], [860, 150], [1065, 235], [1030, 405],
  [1110, 545], [875, 612], [535, 600], [275, 590], [168, 468], [192, 322],
];

/** Sample one Catmull-Rom segment between p1 and p2. */
function sampleSegment(p0, p1, p2, p3, steps, out) {
  for (let i = 0; i < steps; i += 1) {
    const t = i / steps;
    const t2 = t * t;
    const t3 = t2 * t;
    out.push([
      0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    ]);
  }
}

function buildCentreline() {
  const points = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i += 1) {
    sampleSegment(CONTROL[(i - 1 + n) % n], CONTROL[i], CONTROL[(i + 1) % n], CONTROL[(i + 2) % n], 16, points);
  }
  // Cumulative length along the loop, and the length of each sampled segment.
  const cum = [0];
  for (let i = 1; i <= points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i % points.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { points, cum, total: cum[points.length] };
}

const centreline = buildCentreline();
export const TRACK_POINTS = centreline.points;
export const TRACK_LENGTH = centreline.total;
export const CHECKPOINTS = 8;

/** Point on the centreline `distance` along the loop (wraps around). */
export function pointAt(distance) {
  const d = ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  const pts = centreline.points;
  const cum = centreline.cum;
  let lo = 0;
  let hi = pts.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid + 1] < d) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.min(lo, pts.length - 1);
  const a = pts[i];
  const b = pts[(i + 1) % pts.length];
  const segLen = cum[i + 1] - cum[i] || 1;
  const t = Math.min(1, Math.max(0, (d - cum[i]) / segLen));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Heading of the track at `distance` along the loop, in radians. */
export function angleAt(distance) {
  const a = pointAt(distance);
  const b = pointAt(distance + 6);
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/**
 * Nearest centreline sample to (x, y): the sample index and the distance to it.
 * Brute force over ~176 samples is cheap and exact enough for a kart.
 */
export function nearestSample(x, y) {
  const pts = centreline.points;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const dx = pts[i][0] - x;
    const dy = pts[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestD) };
}

/** Distance along the loop of a centreline sample index. */
export function distanceOfSample(index) {
  return centreline.cum[index];
}

/** True when (x, y) is off the asphalt, i.e. further than the road half-width out. */
export function isOffRoad(x, y) {
  return nearestSample(x, y).distance > ROAD_HALF;
}

/** The four starting-grid slots: two rows of two, just behind the start line. */
export function gridSlots() {
  const line = pointAt(0);
  const angle = angleAt(0);
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const slots = [];
  for (let row = 0; row < 2; row += 1) {
    for (let side = 0; side < 2; side += 1) {
      const back = 34 + row * 46;
      const lateral = side === 0 ? -24 : 24;
      slots.push({
        x: line[0] - dx * back + nx * lateral,
        y: line[1] - dy * back + ny * lateral,
        angle,
        progress: -back,
      });
    }
  }
  return slots;
}

/** Fixed decoration spots outside the road: trees and a pond, chosen by hand. */
export const DECOR = {
  trees: [
    [90, 120], [700, 82], [980, 100], [1150, 150], [1180, 340],
    [1150, 620], [760, 665], [430, 660], [90, 640], [95, 330],
    [380, 330], [860, 470], [480, 470],
  ],
  pond: { x: 640, y: 380, rx: 120, ry: 62 },
  grandstand: { x: 300, y: 48, w: 190, h: 34 },
};

export const FIELD = VIEW;
