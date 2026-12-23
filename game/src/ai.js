// The three rival drivers: each follows the centreline, aims a little ahead,
// brakes for tight corners, and uses its item when the moment is right.
// A better racer is faster and steers cleaner; a struggling one gets a small
// rubber-band push so the race stays close to the end.
import { TRACK_LENGTH, angleAt, distanceOfSample, nearestSample, pointAt } from './track.js';
import { useItem } from './items.js';

function angleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * One AI decision for a kart: throttle, steering and drift, plus item use.
 * `leaderProgress` is the furthest progress of any kart, for rubber-banding.
 */
export function driveAI(kart, field, leaderProgress, dt) {
  const sample = nearestSample(kart.x, kart.y);
  const here = distanceOfSample(sample.index);
  // Aim ahead: further on straights, closer in corners. Each kart aims at
  // its own lane across the road, so the pack spreads instead of stacking.
  const lookahead = 70 + Math.abs(kart.speed) * 0.28;
  const aimDist = here + lookahead + kart.racer.skill * 30;
  const target = pointAt(aimDist);
  const aimAngle = angleAt(aimDist);
  const tx = target[0] - Math.sin(aimAngle) * (kart.lane || 0);
  const ty = target[1] + Math.cos(aimAngle) * (kart.lane || 0);
  const wanted = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleDiff(wanted, kart.angle);

  const control = { throttle: 1, steer: 0, drift: false, useItem: false };
  control.steer = Math.max(-1, Math.min(1, diff * 2.4));
  // Brake hard into a corner we are facing badly.
  if (Math.abs(diff) > 0.9 && Math.abs(kart.speed) > 200) control.throttle = -0.4;
  // Drift the long corners when up to speed.
  if (Math.abs(diff) > 0.35 && Math.abs(kart.speed) > 210) control.drift = true;

  // Rubber-band: a kart a long way back gets a nudge, the leader gets none.
  const gap = leaderProgress - kart.progress;
  if (gap > 500) control.throttle = 1.06;
  else if (gap < -400) control.throttle = 0.94;

  // Spend items with intent: turbo on a straight, rocket at the kart ahead.
  // The banana drop uses a deterministic hash of progress, never Math.random,
  // so a seeded race always plays the same way.
  const bananaRoll = ((Math.sin(kart.progress * 0.013) * 43758.5453) % 1 + 1) % 1;
  if (kart.item === 'turbo' && Math.abs(diff) < 0.25) control.useItem = true;
  else if (kart.item === 'rocket' && gap < 420 && gap > -60) control.useItem = true;
  else if (kart.item === 'banana' && bananaRoll < dt * 0.5) control.useItem = true;
  else if (kart.item === 'shield' && kart.spin > 0) control.useItem = true;
  if (control.useItem) useItem(field, kart);

  return control;
}

/** A simple autopilot for the player kart, used only by the screenshot scenes. */
export function autopilot(kart, field, dt) {
  const control = driveAI(kart, field, kart.progress, dt);
  // The screenshot pilot is a confident driver: full throttle, clean lines.
  control.throttle = 1;
  return control;
}
