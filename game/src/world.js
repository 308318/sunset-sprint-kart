// The race itself: the countdown, the laps, the checkpoints, the positions,
// and the finish. The world owns the rules and the state; drawing lives in
// render.js and driving lives in kart.js, ai.js and items.js.
import { LAPS, STEP, COUNTDOWN_SECONDS } from './config.js';
import { RACERS } from './config.js';
import { createKart, separateKarts, stepKart } from './kart.js';
import { createItemField, checkPickups, stepItems, useItem } from './items.js';
import { driveAI } from './ai.js';
import { createRandom } from './random.js';
import {
  CHECKPOINTS, TRACK_LENGTH, distanceOfSample, gridSlots, nearestSample,
} from './track.js';

export const EVENT_NONE = 0;
export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_PICKUP = 4;
export const EVENT_HIT = 8;

export function createWorld(seed) {
  const random = createRandom(seed);
  const slots = gridSlots();
  const karts = RACERS.map((racer, i) => createKart(racer, slots[i]));
  const field = createItemField(random);
  const state = {
    karts,
    field,
    phase: 'title',
    countdown: COUNTDOWN_SECONDS,
    elapsed: 0,
    bestMs: 0,
    message: '',
    messageTimer: 0,
    results: [],
    raceMs: 0,
  };

  function reset() {
    const fresh = gridSlots();
    for (let i = 0; i < karts.length; i += 1) {
      const kart = karts[i];
      kart.x = fresh[i].x;
      kart.y = fresh[i].y;
      kart.angle = fresh[i].angle;
      kart.speed = 0;
      kart.progress = fresh[i].progress;
      kart.drift = false;
      kart.driftCharge = 0;
      kart.boost = 0;
      kart.spin = 0;
      kart.shield = 0;
      kart.item = null;
      kart.lap = 1;
      kart.checkpoint = 0;
      kart.finished = false;
      kart.finishMs = 0;
      kart.offRoad = false;
    }
    field.boxes.forEach((box) => { box.active = true; box.respawn = 0; });
    field.rockets.length = 0;
    field.bananas.length = 0;
    state.phase = 'countdown';
    state.countdown = COUNTDOWN_SECONDS;
    state.elapsed = 0;
    state.results = [];
    state.message = '';
    state.messageTimer = 0;
  }

  /** Progress along the lap, kept continuous across the start line. */
  function advanceProgress(kart) {
    const sample = nearestSample(kart.x, kart.y);
    const here = distanceOfSample(sample.index);
    const prev = ((kart.progress % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
    let delta = here - prev;
    if (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
    if (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
    kart.progress += delta;
    const lapFloat = kart.progress / TRACK_LENGTH;
    kart.lap = Math.min(LAPS, Math.max(1, Math.floor(lapFloat) + 1));
    kart.checkpoint = Math.min(
      CHECKPOINTS - 1,
      Math.max(0, Math.floor(((lapFloat % 1) + 1) % 1 * CHECKPOINTS)),
    );
    if (!kart.finished && kart.progress >= LAPS * TRACK_LENGTH) {
      kart.finished = true;
      kart.finishMs = state.elapsed * 1000;
      state.results.push(kart);
      return true;
    }
    return false;
  }

  /** Standings: finished karts by finish time, then everyone by progress. */
  function standings() {
    return [...karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishMs - b.finishMs;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  function step(dt, playerControl) {
    let events = EVENT_NONE;
    if (state.phase === 'countdown') {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.phase = 'race';
        state.message = 'GO!';
        state.messageTimer = 1;
      }
      return events;
    }
    if (state.phase !== 'race') return events;

    state.elapsed += dt;
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }

    const leader = Math.max(...karts.map((k) => k.progress));
    for (let i = 0; i < karts.length; i += 1) {
      const kart = karts[i];
      if (kart.finished) continue;
      const control = kart.racer.player
        ? playerControl
        : driveAI(kart, field, leader, dt);
      const beforeLap = kart.lap;
      stepKart(kart, dt, control);
      if (kart.racer.player && playerControl.useItem) useItem(field, kart);
      if (advanceProgress(kart)) {
        events |= EVENT_FINISH;
        if (kart.racer.player) {
          state.message = 'FINISH!';
          state.messageTimer = 2;
        }
      } else if (kart.lap > beforeLap && kart.racer.player) {
        events |= EVENT_LAP;
        state.message = kart.lap >= LAPS ? `FINAL LAP!` : `LAP ${kart.lap}/${LAPS}`;
        state.messageTimer = 1.4;
      }
    }
    for (let i = 0; i < karts.length; i += 1) {
      for (let j = i + 1; j < karts.length; j += 1) separateKarts(karts[i], karts[j]);
    }
    if (checkPickups(field, karts)) events |= EVENT_PICKUP;
    const hits = stepItems(field, karts, dt);
    if (hits.length > 0) events |= EVENT_HIT;

    const player = karts[0];
    if (player.finished && state.phase === 'race') {
      // Let the rivals finish behind, then show the results.
      const done = karts.filter((k) => k.finished).length;
      if (done === karts.length || state.elapsed - player.finishMs / 1000 > 12) {
        state.phase = 'results';
        state.raceMs = player.finishMs;
      }
    }
    return events;
  }

  return { state, reset, step, standings };
}
