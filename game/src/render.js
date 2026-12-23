// Everything the eye sees: the grass and trees, the asphalt loop with its
// red-and-white curbs and checkered start line, the karts, the item boxes,
// the rockets and bananas, the particles, and every screen's HUD.
// The renderer never changes the race; it only paints the state it is given.
import { LAPS, PALETTE, VIEW } from './config.js';
import { FONT } from './config.js';
import { ITEM_DEFS } from './items.js';
import { DECOR, TRACK_POINTS, TRACK_LENGTH, angleAt, pointAt } from './track.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_RESULTS = 3;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTrack(ctx) {
  // Mown grass: alternating stripes.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(0, i * 120 + 60, VIEW.width, 60);
  }
  // The pond in the infield and the trees outside the road.
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(DECOR.pond.x, DECOR.pond.y, DECOR.pond.rx, DECOR.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#90e0ef';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const [x, y] of DECOR.trees) {
    ctx.fillStyle = PALETTE.treeDark;
    ctx.beginPath();
    ctx.arc(x + 3, y + 4, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#74c69d';
    ctx.beginPath();
    ctx.arc(x - 4, y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grandstand by the start line.
  ctx.fillStyle = '#5a189a';
  roundRect(ctx, DECOR.grandstand.x, DECOR.grandstand.y, DECOR.grandstand.w, DECOR.grandstand.h, 6);
  ctx.fill();
  ctx.fillStyle = '#e0aaff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('★ SUNSET STAND ★', DECOR.grandstand.x + DECOR.grandstand.w / 2, DECOR.grandstand.y + 21);

  // The road: white edge, asphalt, red-and-white curbs, dashed centre line.
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(TRACK_POINTS[0][0], TRACK_POINTS[0][1]);
    for (let i = 1; i < TRACK_POINTS.length; i += 1) ctx.lineTo(TRACK_POINTS[i][0], TRACK_POINTS[i][1]);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path();
  ctx.strokeStyle = PALETTE.curbWhite;
  ctx.lineWidth = 104;
  ctx.stroke();
  path();
  ctx.strokeStyle = PALETTE.curbRed;
  ctx.lineWidth = 104;
  ctx.setLineDash([26, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  path();
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = 92;
  ctx.stroke();
  path();
  ctx.strokeStyle = PALETTE.asphaltLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Checkered start/finish line across the road at distance zero.
  const line = pointAt(0);
  const angle = angleAt(0);
  ctx.save();
  ctx.translate(line[0], line[1]);
  ctx.rotate(angle);
  const square = 11.5;
  for (let row = -4; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(col * square - square, row * square, square, square);
    }
  }
  ctx.restore();

  // Boost pads: cyan chevrons painted on the asphalt.
  for (const u of [0.2, 0.55, 0.83]) {
    const p = pointAt(u * TRACK_LENGTH);
    const a = angleAt(u * TRACK_LENGTH);
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(a);
    ctx.fillStyle = PALETTE.boost;
    ctx.globalAlpha = 0.85;
    for (let k = -1; k <= 1; k += 1) {
      ctx.beginPath();
      ctx.moveTo(k * 16 - 6, -14);
      ctx.lineTo(k * 16 + 10, 0);
      ctx.lineTo(k * 16 - 6, 14);
      ctx.lineTo(k * 16 + 2, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawItemBox(ctx, box, time) {
  if (!box.active) return;
  const bob = Math.sin(box.bob + time * 2) * 3;
  const size = 30;
  ctx.save();
  ctx.translate(box.x, box.y + bob);
  ctx.shadowColor = '#7b61ff';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#7b61ff';
  roundRect(ctx, -size / 2, -size / 2, size, size, 7);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#b8a9ff';
  roundRect(ctx, -size / 2 + 3, -size / 2 + 3, size - 6, size - 6, 5);
  ctx.fill();
  ctx.fillStyle = '#3d348b';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 1);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function drawBanana(ctx, banana) {
  ctx.save();
  ctx.translate(banana.x, banana.y);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffd60a';
  ctx.stroke();
  ctx.fillStyle = '#9c6d00';
  ctx.beginPath();
  ctx.arc(8, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRocket(ctx, rocket) {
  ctx.save();
  ctx.translate(rocket.x, rocket.y);
  ctx.rotate(rocket.angle);
  ctx.fillStyle = '#ff5964';
  roundRect(ctx, -12, -6, 24, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(20, 0);
  ctx.lineTo(12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(-4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.rotate(kart.angle);
  if (kart.spin > 0) ctx.rotate(Math.sin(time * 30) * 0.2);
  const { racer } = kart;
  // Wheels.
  ctx.fillStyle = '#111111';
  for (const [wx, wy] of [[-10, -11], [8, -11], [-10, 11], [8, 11]]) {
    roundRect(ctx, wx - 4, wy - 3, 9, 6, 2);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = racer.dark;
  roundRect(ctx, -17, -10, 34, 20, 6);
  ctx.fill();
  ctx.fillStyle = racer.color;
  roundRect(ctx, -15, -8, 30, 16, 5);
  ctx.fill();
  // Nose stripe and number.
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.moveTo(15, -5);
  ctx.lineTo(19, 0);
  ctx.lineTo(15, 5);
  ctx.lineTo(10, 0);
  ctx.closePath();
  ctx.fill();
  // Driver helmet.
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.arc(-2, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = racer.dark;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  // Drift smoke puffs and boost flame.
  if (kart.drift) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(-18, -9, 5, 0, Math.PI * 2);
    ctx.arc(-20, 9, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (kart.boost > 0) {
    const flicker = Math.sin(time * 31) * 4;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(-16, -5);
    ctx.lineTo(-28 - flicker, 0);
    ctx.lineTo(-16, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.moveTo(-16, -3);
    ctx.lineTo(-24 - flicker * 0.6, 0);
    ctx.lineTo(-16, 3);
    ctx.closePath();
    ctx.fill();
  }
  // Shield ring.
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(123,97,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Name tag above the kart.
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(kart.racer.name, kart.x + 1, kart.y - 23);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(kart.racer.name, kart.x, kart.y - 24);
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const tenths = Math.floor((total % 1000) / 100);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(32,36,46,0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawHud(ctx, world, standings, time) {
  const { state } = world;
  const player = state.karts[0];
  const place = standings.indexOf(player) + 1;

  // Top-left: lap and position.
  panel(ctx, 14, 12, 250, 84);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 28, 46);
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = place === 1 ? PALETTE.gold : PALETTE.text;
  ctx.fillText(`${ordinal(place)} / 4`, 28, 76);
  // Lap progress dots.
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i <= player.checkpoint ? PALETTE.gold : '#565d6d';
    ctx.beginPath();
    ctx.arc(176 + i * 10, 66, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top-centre: race time and speed.
  panel(ctx, VIEW.width / 2 - 130, 12, 260, 84);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('TIME', VIEW.width / 2, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillText(formatTime(state.elapsed * 1000), VIEW.width / 2, 64);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = player.boost > 0 ? PALETTE.boost : PALETTE.muted;
  ctx.fillText(`${Math.round(Math.abs(player.speed) * 0.55)} km/h${player.boost > 0 ? '  BOOST!' : ''}`, VIEW.width / 2, 86);

  // Top-right: standings.
  panel(ctx, VIEW.width - 214, 12, 200, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('STANDINGS', VIEW.width - 200, 34);
  standings.forEach((kart, i) => {
    const y = 56 + i * 18;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath();
    ctx.arc(VIEW.width - 196, y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kart === player ? PALETTE.gold : PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`${i + 1}. ${kart.racer.name}`, VIEW.width - 184, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(kart.finished ? formatTime(kart.finishMs) : `LAP ${kart.lap}`, VIEW.width - 84, y);
  });

  // Bottom-left: the item you are carrying.
  panel(ctx, 14, VIEW.height - 78, 190, 64);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('ITEM  [X / CLICK]', 28, VIEW.height - 56);
  if (player.item) {
    const def = ITEM_DEFS[player.item];
    ctx.fillStyle = def.color;
    roundRect(ctx, 28, VIEW.height - 46, 34, 34, 7);
    ctx.fill();
    ctx.fillStyle = '#20242e';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(def.key, 45, VIEW.height - 22);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(def.label, 72, VIEW.height - 22);
  } else {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('— empty —', 28, VIEW.height - 22);
  }

  // Bottom-right: controls reminder.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Arrows / WASD drive  •  SPACE drift  •  X use item  •  P pause', VIEW.width - 16, VIEW.height - 18);

  // Centre banner messages: GO!, LAP 2/3, FINISH!.
  if (state.message) {
    ctx.textAlign = 'center';
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(state.message, VIEW.width / 2 + 3, 223);
    ctx.fillStyle = state.message === 'GO!' ? PALETTE.boost : PALETTE.gold;
    ctx.fillText(state.message, VIEW.width / 2, 220);
  }
}

function drawTitle(ctx, world, bestMs, time) {
  ctx.fillStyle = 'rgba(16,18,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('★  WELCOME TO  ★', VIEW.width / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('SUNSET SPRINT', VIEW.width / 2, 240);
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('KART', VIEW.width / 2, 330);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Four karts. Three laps. One sunset. Grab boxes, dodge bananas,', VIEW.width / 2, 380);
  ctx.fillText('drift the hairpin and cross the line first.', VIEW.width / 2, 408);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(0,229,255,${pulse})`;
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillText('Press SPACE or CLICK to race', VIEW.width / 2, 480);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Arrows / WASD — drive    SPACE — drift (release for boost)    X — use item    P — pause', VIEW.width / 2, 530);
  if (bestMs > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`Best race: ${formatTime(bestMs)}`, VIEW.width / 2, 566);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Items: TURBO speed  •  ROCKET spins the kart ahead  •  BANANA spins whoever touches it  •  SHIELD blocks one hit', VIEW.width / 2, 610);
}

function drawCountdown(ctx, world) {
  const n = Math.ceil(world.state.countdown);
  ctx.textAlign = 'center';
  ctx.font = `bold 120px ${FONT}`;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText(String(n), VIEW.width / 2 + 4, 364);
  ctx.fillStyle = n === 1 ? PALETTE.boost : PALETTE.gold;
  ctx.fillText(String(n), VIEW.width / 2, 360);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Get ready…', VIEW.width / 2, 430);
}

function drawResults(ctx, world, standings, bestMs) {
  const { state } = world;
  const player = state.karts[0];
  const place = standings.indexOf(player) + 1;
  ctx.fillStyle = 'rgba(16,18,26,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = place === 1 ? PALETTE.gold : PALETTE.text;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(place === 1 ? '🏆 YOU WIN!' : `FINISH — ${ordinal(place)} PLACE`, VIEW.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText(`Your time: ${formatTime(player.finishMs)}${bestMs > 0 ? `   •   Best: ${formatTime(bestMs)}` : ''}`, VIEW.width / 2, 196);
  // Standings table.
  panel(ctx, VIEW.width / 2 - 260, 230, 520, 210);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('FINAL STANDINGS', VIEW.width / 2 - 236, 260);
  standings.forEach((kart, i) => {
    const y = 292 + i * 34;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 - 226, y - 5, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kart === player ? PALETTE.gold : PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`${i + 1}. ${kart.racer.name}`, VIEW.width / 2 - 208, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(formatTime(kart.finishMs), VIEW.width / 2 + 120, y);
  });
  const pulse = 0.65 + Math.sin(Date.now() / 300) * 0.35;
  ctx.fillStyle = `rgba(0,229,255,${pulse})`;
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press R or CLICK to race again', VIEW.width / 2, 490);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    draw(world, screen, bestMs, time) {
      const { state } = world;
      const standings = world.standings();
      ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
      drawTrack(ctx);
      for (const box of state.field.boxes) drawItemBox(ctx, box, time);
      for (const banana of state.field.bananas) drawBanana(ctx, banana);
      for (const rocket of state.field.rockets) drawRocket(ctx, rocket);
      // Draw the karts furthest back first so the leader is never hidden.
      const byProgress = [...state.karts].sort((a, b) => a.progress - b.progress);
      for (const kart of byProgress) drawKart(ctx, kart, time);
      if (screen === SCREEN_TITLE) drawTitle(ctx, world, bestMs, time);
      else if (screen === SCREEN_PLAY) {
        drawHud(ctx, world, standings, time);
        if (state.phase === 'countdown') drawCountdown(ctx, world);
      } else if (screen === SCREEN_PAUSED) {
        drawHud(ctx, world, standings, time);
        ctx.fillStyle = 'rgba(16,18,26,0.6)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 56px ${FONT}`;
        ctx.fillText('PAUSED', VIEW.width / 2, 360);
        ctx.font = `20px ${FONT}`;
        ctx.fillText('Press P or SPACE to keep racing', VIEW.width / 2, 400);
      } else if (screen === SCREEN_RESULTS) {
        drawResults(ctx, world, standings, bestMs);
      }
    },
  };
}
