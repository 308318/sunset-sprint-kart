// Pickups and the things they do: item boxes on the track, and the turbo,
// banana, rocket and shield a kart can carry and use. Items are what make a
// lost race winnable, so the boxes sit on the racing line, not off it.
import { ITEM, KART } from './config.js';
import { pickWeighted } from './random.js';
import { pointAt, TRACK_LENGTH } from './track.js';
import { spinKart } from './kart.js';

export const ITEM_DEFS = {
  turbo: { label: 'TURBO', color: '#00e5ff', key: 'T' },
  banana: { label: 'BANANA', color: '#ffd60a', key: 'B' },
  rocket: { label: 'ROCKET', color: '#ff5964', key: 'R' },
  shield: { label: 'SHIELD', color: '#7b61ff', key: 'S' },
};

/** Item-box spots as fractions along the lap, alternating across the road. */
const BOX_SPOTS = [0.1, 0.27, 0.44, 0.6, 0.76, 0.9];

export function createItemField(random) {
  const boxes = BOX_SPOTS.map((u, i) => {
    const p = pointAt(u * TRACK_LENGTH);
    const a = Math.atan2(pointAt(u * TRACK_LENGTH + 6)[1] - p[1], pointAt(u * TRACK_LENGTH + 6)[0] - p[0]);
    const side = i % 2 === 0 ? -22 : 22;
    return {
      x: p[0] - Math.sin(a) * side,
      y: p[1] + Math.cos(a) * side,
      active: true,
      respawn: 0,
      bob: random() * Math.PI * 2,
    };
  });
  return { boxes, rockets: [], bananas: [], random };
}

function rollItem(random) {
  return pickWeighted(random, [
    ['turbo', 34],
    ['banana', 24],
    ['rocket', 26],
    ['shield', 16],
  ]);
}

/** A kart touching a live box takes its item. Returns the kart that picked up, or null. */
export function checkPickups(field, karts) {
  let picked = null;
  for (const box of field.boxes) {
    if (!box.active) continue;
    for (const kart of karts) {
      if (kart.finished || kart.item) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < ITEM.boxRadius) {
        kart.item = rollItem(field.random);
        box.active = false;
        box.respawn = ITEM.boxRespawn;
        picked = kart;
        break;
      }
    }
  }
  return picked;
}

/**
 * Fire the item a kart is carrying. Returns the item used, or null.
 * Turbo boosts, banana drops behind, rocket launches ahead, shield protects.
 */
export function useItem(field, kart) {
  const item = kart.item;
  if (!item) return null;
  kart.item = null;
  if (item === 'turbo') {
    kart.boost = Math.max(kart.boost, KART.boostSeconds);
  } else if (item === 'banana') {
    field.bananas.push({
      x: kart.x - Math.cos(kart.angle) * 34,
      y: kart.y - Math.sin(kart.angle) * 34,
      life: ITEM.bananaLife,
      owner: kart,
    });
  } else if (item === 'rocket') {
    field.rockets.push({
      x: kart.x + Math.cos(kart.angle) * 30,
      y: kart.y + Math.sin(kart.angle) * 30,
      angle: kart.angle,
      speed: ITEM.rocketSpeed,
      life: ITEM.rocketLife,
      owner: kart,
    });
  } else if (item === 'shield') {
    kart.shield = KART.shieldSeconds;
  }
  return item;
}

/** Move rockets and bananas, resolve hits, and respawn empty boxes. Returns hit events. */
export function stepItems(field, karts, dt) {
  const hits = [];
  for (const box of field.boxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
    }
    box.bob += dt * 3;
  }
  for (let i = field.rockets.length - 1; i >= 0; i -= 1) {
    const rocket = field.rockets[i];
    rocket.life -= dt;
    rocket.x += Math.cos(rocket.angle) * rocket.speed * dt;
    rocket.y += Math.sin(rocket.angle) * rocket.speed * dt;
    let gone = rocket.life <= 0 || rocket.x < 10 || rocket.x > 1270 || rocket.y < 10 || rocket.y > 710;
    if (!gone) {
      for (const kart of karts) {
        if (kart === rocket.owner || kart.finished) continue;
        if (Math.hypot(kart.x - rocket.x, kart.y - rocket.y) < 28) {
          if (spinKart(kart, KART.spinSeconds)) hits.push({ type: 'rocket', victim: kart, by: rocket.owner });
          gone = true;
          break;
        }
      }
    }
    if (gone) field.rockets.splice(i, 1);
  }
  for (let i = field.bananas.length - 1; i >= 0; i -= 1) {
    const banana = field.bananas[i];
    banana.life -= dt;
    let gone = banana.life <= 0;
    if (!gone) {
      for (const kart of karts) {
        if (kart.finished) continue;
        if (Math.hypot(kart.x - banana.x, kart.y - banana.y) < 26) {
          if (spinKart(kart, KART.spinSeconds)) hits.push({ type: 'banana', victim: kart, by: banana.owner });
          gone = true;
          break;
        }
      }
    }
    if (gone) field.bananas.splice(i, 1);
  }
  return hits;
}
