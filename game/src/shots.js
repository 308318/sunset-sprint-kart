// The screenshot scenes behind ?shot=start|play|item|finish. Each one plays
// the real rules forward from a fresh race for a fixed number of steps,
// steered by the same autopilot that drives the rivals, so every frame is
// what a real race looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_FINISH } from './world.js';
import { autopilot } from './ai.js';
import { useItem } from './items.js';
import { SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Run the world forward `seconds` with the autopilot driving the player. */
function playForward(world, seconds, useItems) {
  const state = world.state;
  let events = 0;
  for (let t = 0; t < seconds; t += SAMPLE) {
    if (state.phase === 'countdown') {
      world.step(SAMPLE, { throttle: 0, steer: 0, drift: false, useItem: false });
      continue;
    }
    if (state.phase !== 'race') break;
    const player = state.karts[0];
    const control = autopilot(player, state.field, SAMPLE);
    if (useItems && player.item) useItem(state.field, player);
    events |= world.step(SAMPLE, control);
    if (events & EVENT_FINISH && state.karts[0].finished) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the grid just after GO — karts bunched, boxes ahead, Lap 1/3.
 * play: mid-race on lap 2, boosting through the hairpin.
 * item: a rocket in the air and a full item slot, boxes on the line.
 * finish: the player across the line first, results on screen.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    playForward(world, 4.4, false);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'play') {
    playForward(world, 14, true);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'item') {
    playForward(world, 10, false);
    const player = world.state.karts[0];
    if (!player.item) player.item = 'rocket';
    // A rocket already flying, mid-flight, for the action frame.
    world.state.field.rockets.push({
      x: player.x + Math.cos(player.angle) * 130,
      y: player.y + Math.sin(player.angle) * 130,
      angle: player.angle,
      speed: 620,
      life: 1.6,
      owner: player,
    });
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'finish') {
    playForward(world, 240, true);
    // The results screen needs every kart's real finish time, so keep the
    // race running until all four have crossed (the world ends it itself).
    for (let t = 0; t < 30 && world.state.phase === 'race'; t += SAMPLE) {
      const player = world.state.karts[0];
      world.step(SAMPLE, autopilot(player, world.state.field, SAMPLE));
    }
    return { screen: SCREEN_RESULTS, best: world.state.karts[0].finishMs };
  }
  world.reset();
  return { screen: SCREEN_TITLE, best: 0 };
}
