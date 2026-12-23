// One kart's driving: arcade physics with acceleration, steering that bites
// harder the slower you go, a drift that trades grip for a boost on release,
// off-road drag, and a spin that takes the wheel away for a second.
// No drawing and no race rules here — only how a kart moves.
import { KART } from './config.js';
import { isOffRoad } from './track.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createKart(racer, slot) {
  return {
    racer,
    x: slot.x,
    y: slot.y,
    angle: slot.angle,
    speed: 0,
    progress: slot.progress,
    drift: false,
    driftCharge: 0,
    driftDir: 0,
    boost: 0,
    spin: 0,
    spinDir: 1,
    shield: 0,
    item: null,
    lap: 1,
    checkpoint: 0,
    lane: racer.lane || 0,
    finished: false,
    finishMs: 0,
    offRoad: false,
    smoke: 0,
  };
}

/**
 * One fixed step. `control` is { throttle (-1..1), steer (-1..1), drift, useItem }.
 * Returns nothing; the world reads the kart's new position and progress.
 */
export function stepKart(kart, dt, control) {
  if (kart.spin > 0) {
    kart.spin = Math.max(0, kart.spin - dt);
    kart.angle += kart.spinDir * 6.5 * dt;
    kart.speed = Math.max(0, kart.speed - 500 * dt);
    kart.x += Math.cos(kart.angle) * kart.speed * dt;
    kart.y += Math.sin(kart.angle) * kart.speed * dt;
    return;
  }

  const offRoad = isOffRoad(kart.x, kart.y);
  kart.offRoad = offRoad;
  let maxSpeed = KART.maxSpeed;
  if (offRoad) maxSpeed = KART.offRoadMax;
  if (kart.boost > 0) {
    kart.boost = Math.max(0, kart.boost - dt);
    maxSpeed = KART.boostSpeed;
  }
  if (kart.shield > 0) kart.shield = Math.max(0, kart.shield - dt);

  // Throttle: up accelerates, down brakes then reverses.
  if (control.throttle > 0) kart.speed += KART.accel * control.throttle * dt;
  else if (control.throttle < 0) {
    if (kart.speed > 5) kart.speed -= KART.brake * dt;
    else kart.speed = Math.max(-KART.reverseMax, kart.speed + KART.accel * 0.6 * dt);
  } else {
    kart.speed -= Math.sign(kart.speed) * Math.min(Math.abs(kart.speed), 180 * dt);
  }
  kart.speed = clamp(kart.speed, -KART.reverseMax, maxSpeed);

  // Steering: sharper when slow, and sharper still while drifting.
  const speedFactor = clamp(Math.abs(kart.speed) / KART.maxSpeed, 0, 1);
  const steerAuthority = 1.15 - 0.75 * speedFactor;
  const turnRate = (control.drift ? KART.driftTurn : KART.turnRate) * steerAuthority;
  const direction = kart.speed < 0 ? -1 : 1;
  kart.angle += control.steer * turnRate * direction * dt * (control.drift ? 1 : 1);

  // Drift: hold it through a corner to charge, release for a boost.
  if (control.drift && Math.abs(kart.speed) > 120 && control.steer !== 0) {
    if (!kart.drift) {
      kart.drift = true;
      kart.driftDir = control.steer;
      kart.driftCharge = 0;
    }
    kart.driftCharge = Math.min(1.2, kart.driftCharge + dt);
    kart.smoke = 0.12;
    // A drifting kart slides sideways a touch, which is the feel of it.
    const slide = kart.driftDir * 26 * dt;
    kart.x += -Math.sin(kart.angle) * slide;
    kart.y += Math.cos(kart.angle) * slide;
  } else if (kart.drift) {
    kart.drift = false;
    if (kart.driftCharge > 0.55) kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.55);
    kart.driftCharge = 0;
  }
  if (kart.smoke > 0) kart.smoke = Math.max(0, kart.smoke - dt);

  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;

  // Stay inside the field; the fences push back, they do not stop the race.
  kart.x = clamp(kart.x, 24, 1256);
  kart.y = clamp(kart.y, 24, 696);
}

/** Spin a kart out (banana, rocket) unless its shield is up. Returns true on a hit. */
export function spinKart(kart, seconds) {
  if (kart.shield > 0 || kart.spin > 0 || kart.finished) return false;
  kart.spin = seconds;
  // Deterministic spin direction, so a seeded race always plays the same way.
  kart.spinDir = Math.floor(kart.progress / 97) % 2 === 0 ? 1 : -1;
  kart.boost = 0;
  kart.drift = false;
  kart.driftCharge = 0;
  return true;
}

/** Push two karts apart so they cannot drive through each other. */
export function separateKarts(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = 30;
  if (dist === 0 || dist >= min) return;
  const push = (min - dist) / 2;
  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
}
