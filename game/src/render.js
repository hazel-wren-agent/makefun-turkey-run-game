// The renderer: everything is drawn with canvas shapes — layered autumn farm scenery, a
// shape-built turkey and farmer, and the obstacles (hay bale, fence, oven, flying carving
// knives, corn, pumpkins). It only reads the world state; poses come from the turkey's motion,
// the farmer's screen place from his gap, and every animation from state.time, so a staged
// screenshot scene always paints the same frame.

import {
  ESCAPE_M, FARMER, FIELD, FONT, HEARTS, OBSTACLE, PALETTE, PX_PER_M, TURKEY,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const W = FIELD.width;
const H = FIELD.height;
const FEET = FIELD.feetY;

/** A deterministic hash of an integer, in [0, 1): scenery placement that never flickers. */
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function ellipse(x, y, rx, ry, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(str, x, y, size, colour, align = 'left', weight = 700) {
    ctx.fillStyle = colour;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function outlinedText(str, x, y, size, colour, align = 'center', weight = 900) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = size / 7;
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.85)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(str, x, y);
  }

  // ---------- scenery ----------

  function drawSky(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundTop);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, FIELD.groundTop + 2);
    // Sun, top right, with a soft halo.
    ellipse(1130, 92, 74, 74, 'rgba(255, 217, 77, 0.25)');
    ellipse(1130, 92, 46, 46, PALETTE.sun);
    // Clouds drifting slowest of all.
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const cx = (((i * 347 + 120 - state.scrollX * 0.12) % 1500) + 1500) % 1500 - 110;
      const cy = 58 + (i % 3) * 44 + hash(i) * 18;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 38, cy + 5, 44, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 42, cy + 6, 40, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    ctx.fillStyle = PALETTE.hillFar;
    for (let i = -1; i < 5; i += 1) {
      const cx = i * 420 - (state.scrollX * 0.3 % 420) + 140;
      ctx.beginPath();
      ctx.ellipse(cx, FIELD.groundTop + 66, 300, 96, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hillNear;
    for (let i = -1; i < 4; i += 1) {
      const cx = i * 560 - (state.scrollX * 0.55 % 560) + 220;
      ctx.beginPath();
      ctx.ellipse(cx, FIELD.groundTop + 60, 380, 74, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(x, baseY, s, autumn) {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(x - 5 * s, baseY - 44 * s, 10 * s, 44 * s);
    const colours = autumn ? [PALETTE.leafA, PALETTE.leafB, PALETTE.leafC] : ['#4d8a3d', '#5da244', '#6faf4e'];
    ellipse(x, baseY - 66 * s, 30 * s, 26 * s, colours[0]);
    ellipse(x - 22 * s, baseY - 50 * s, 20 * s, 17 * s, colours[1]);
    ellipse(x + 22 * s, baseY - 52 * s, 21 * s, 18 * s, colours[2]);
  }

  function drawBarn(x, baseY) {
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(x, baseY - 108, 150, 108);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 12, baseY - 108);
    ctx.lineTo(x + 75, baseY - 152);
    ctx.lineTo(x + 162, baseY - 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8e3a34';
    ctx.fillRect(x + 52, baseY - 66, 46, 66);
    ctx.strokeStyle = '#f3e2c7';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 52, baseY - 66, 46, 66);
    ctx.beginPath();
    ctx.moveTo(x + 52, baseY - 66);
    ctx.lineTo(x + 98, baseY);
    ctx.moveTo(x + 98, baseY - 66);
    ctx.lineTo(x + 52, baseY);
    ctx.stroke();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(x + 62, baseY - 96, 26, 20);
  }

  function drawSilo(x, baseY) {
    ctx.fillStyle = PALETTE.silo;
    ctx.fillRect(x, baseY - 150, 44, 150);
    ctx.beginPath();
    ctx.ellipse(x + 22, baseY - 150, 22, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(x + 30, baseY - 150, 6, 150);
  }

  function drawLandmarks(state) {
    const baseY = FIELD.groundTop + 6;
    const seg = 700;
    const off = state.scrollX * 0.65;
    const first = Math.floor(off / seg) - 1;
    for (let s = first; s < first + 4; s += 1) {
      const x = s * seg - off + hash(s * 3) * 180;
      const kind = hash(s) ;
      if (kind < 0.3) drawBarn(x, baseY);
      else if (kind < 0.45) drawSilo(x, baseY);
      else if (kind < 0.8) {
        drawTree(x + 40, baseY, 1.15, true);
        drawTree(x + 130, baseY, 0.85, true);
      }
    }
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundTop, W, H - FIELD.groundTop);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundTop, W, 14);
    // The dirt track the turkey runs on.
    ctx.fillStyle = PALETTE.track;
    ctx.fillRect(0, FEET - 6, W, H - FEET + 6);
    ctx.fillStyle = PALETTE.groundDark;
    for (let i = 0; i < 26; i += 1) {
      const x = (((i * 173 - state.scrollX) % 1400) + 1400) % 1400 - 60;
      const y = FEET + 16 + hash(i * 7) * 44;
      ctx.fillRect(x, y, 16 + hash(i) * 22, 4);
    }
    // Grass tufts along the top edge.
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 3;
    for (let i = 0; i < 30; i += 1) {
      const x = (((i * 149 - state.scrollX) % 1380) + 1380) % 1380 - 50;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundTop + 4);
      ctx.lineTo(x + 4, FIELD.groundTop - 6);
      ctx.moveTo(x + 7, FIELD.groundTop + 4);
      ctx.lineTo(x + 12, FIELD.groundTop - 4);
      ctx.stroke();
    }
    // Distance signposts every 100 m.
    for (let m = 100; m < ESCAPE_M; m += 100) {
      const x = TURKEY.x + (m - state.distanceM) * PX_PER_M;
      if (x < -60 || x > W + 60) continue;
      ctx.fillStyle = PALETTE.fenceDark ?? '#7c532c';
      ctx.fillRect(x - 3, FEET - 44, 6, 44);
      ctx.fillStyle = '#f3e2c7';
      rr(x - 30, FEET - 68, 60, 26, 4);
      ctx.fill();
      text(`${m}m`, x, FEET - 54, 16, '#5a3a1a', 'center', 800);
    }
  }

  function drawForestGate(state) {
    const gateX = TURKEY.x + (ESCAPE_M - state.distanceM) * PX_PER_M;
    if (gateX > W + 260) return;
    // A wall of pines and autumn trees: freedom.
    for (let i = 0; i < 7; i += 1) {
      const x = gateX + 60 + i * 86 + hash(i * 11) * 30;
      if (i % 2 === 0) {
        ctx.fillStyle = PALETTE.treeTrunk;
        ctx.fillRect(x - 6, FEET - 60, 12, 60);
        ctx.fillStyle = '#2f6b33';
        ctx.beginPath();
        ctx.moveTo(x, FEET - 190);
        ctx.lineTo(x - 40, FEET - 84);
        ctx.lineTo(x + 40, FEET - 84);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x, FEET - 150);
        ctx.lineTo(x - 34, FEET - 60);
        ctx.lineTo(x + 34, FEET - 60);
        ctx.closePath();
        ctx.fill();
      } else {
        drawTree(x, FEET, 1.5, true);
      }
    }
    // The gate sign.
    ctx.fillStyle = '#7c532c';
    ctx.fillRect(gateX - 4, FEET - 96, 8, 96);
    ctx.fillStyle = '#f3e2c7';
    rr(gateX - 64, FEET - 128, 128, 36, 6);
    ctx.fill();
    text('FOREST!', gateX, FEET - 109, 22, '#2f6b33', 'center', 900);
  }

  function drawLeaves(state) {
    for (let i = 0; i < 14; i += 1) {
      const fall = (state.time * (26 + (i % 4) * 9) + i * 89) % (H + 60);
      const sway = Math.sin(state.time * 1.7 + i * 1.9) * 22;
      const x = ((i * 173 + state.time * 18) % (W + 80)) - 40 + sway;
      const colours = [PALETTE.leafA, PALETTE.leafB, PALETTE.leafC];
      ctx.save();
      ctx.translate(x, fall - 30);
      ctx.rotate(state.time * (1 + (i % 3) * 0.4) + i);
      ellipse(0, 0, 8, 4.5, colours[i % 3]);
      ctx.restore();
    }
  }

  // ---------- things in the world ----------

  function drawHay(x) {
    const spec = OBSTACLE.hay;
    const cx = x + spec.width / 2;
    const cy = FEET - spec.height / 2;
    ellipse(cx, cy, spec.width / 2, spec.height / 2, PALETTE.hay);
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 5;
    for (const r of [20, 12, 5]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.hayDark;
    ctx.fillRect(x + 6, FEET - spec.height - 2, 5, spec.height);
    ctx.fillRect(x + spec.width - 11, FEET - spec.height - 2, 5, spec.height);
  }

  function drawFence(x) {
    const spec = OBSTACLE.fence;
    ctx.fillStyle = PALETTE.fence ?? '#9a6a3c';
    ctx.fillRect(x + 2, FEET - spec.height, 9, spec.height);
    ctx.fillRect(x + spec.width - 11, FEET - spec.height, 9, spec.height);
    ctx.fillStyle = '#9a6a3c';
    ctx.fillRect(x - 4, FEET - spec.height + 10, spec.width + 8, 11);
    ctx.fillRect(x - 4, FEET - 44, spec.width + 8, 11);
    ctx.fillStyle = '#7c532c';
    ctx.fillRect(x - 4, FEET - spec.height + 19, spec.width + 8, 3);
    ctx.fillRect(x - 4, FEET - 35, spec.width + 8, 3);
  }

  function drawOven(x, state) {
    const spec = OBSTACLE.oven;
    const top = FEET - spec.height;
    // Chimney smoke.
    for (let i = 0; i < 3; i += 1) {
      const rise = (state.time * 26 + i * 22) % 66;
      ellipse(x + spec.width - 24, top - 16 - rise, 7 + rise * 0.16, 6 + rise * 0.13, `rgba(230,230,230,${0.75 - rise / 95})`);
    }
    ctx.fillStyle = PALETTE.ovenDark;
    ctx.fillRect(x + spec.width - 34, top - 14, 18, 16);
    rr(x, top, spec.width, spec.height, 10);
    ctx.fillStyle = PALETTE.oven;
    ctx.fill();
    // Top dials.
    ellipse(x + 22, top + 14, 7, 7, '#c8ccd4');
    ellipse(x + 44, top + 14, 7, 7, '#c8ccd4');
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.fillRect(x + 66, top + 10, 26, 7);
    // The door, glowing from within: the thing the turkey is running from.
    rr(x + 14, top + 30, spec.width - 28, spec.height - 44, 8);
    ctx.fillStyle = '#1d1a17';
    ctx.fill();
    const glow = ctx.createLinearGradient(0, top + 34, 0, FEET - 8);
    glow.addColorStop(0, '#ffb03a');
    glow.addColorStop(1, '#ff5f2f');
    rr(x + 20, top + 36, spec.width - 40, spec.height - 58, 6);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
    const flicker = Math.sin(state.time * 11) * 3;
    ctx.beginPath();
    ctx.moveTo(x + 38, FEET - 22);
    ctx.quadraticCurveTo(x + 46, FEET - 44 + flicker, x + 52, FEET - 24);
    ctx.quadraticCurveTo(x + 47, FEET - 32, x + 44, FEET - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8ccd4';
    ctx.fillRect(x + 10, top + 24, spec.width - 20, 5);
  }

  function drawKnife(x, kind) {
    const spec = OBSTACLE.knifeHigh;
    const bottom = kind === 'knifeHigh' ? 58 : 10;
    const cy = FEET - bottom - spec.height / 2;
    // Motion streaks behind it.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    for (const dy of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(x + spec.width + 8, cy + dy);
      ctx.lineTo(x + spec.width + 30, cy + dy);
      ctx.stroke();
    }
    // Blade pointing left, toward the turkey; handle behind.
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x + 34, cy - 8);
    ctx.lineTo(x + 40, cy + 2);
    ctx.lineTo(x + 12, cy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    rr(x + 40, cy - 4, 18, 9, 4);
    ctx.fill();
  }

  function drawCorn(x, lift) {
    const spec = OBSTACLE.corn;
    const top = FEET - lift - spec.height;
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.ellipse(x + 6, top + spec.height - 4, 6, 13, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + spec.width - 6, top + spec.height - 4, 6, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();
    rr(x + 6, top, spec.width - 12, spec.height - 6, 9);
    ctx.fillStyle = PALETTE.corn;
    ctx.fill();
    ctx.fillStyle = 'rgba(217, 164, 32, 0.8)';
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        ctx.fillRect(x + 11 + c * 8, top + 5 + r * 8, 4, 4);
      }
    }
  }

  function drawPumpkin(x) {
    const spec = OBSTACLE.pumpkin;
    const cx = x + spec.width / 2;
    const cy = FEET - spec.height / 2 + 2;
    ellipse(cx, cy, spec.width / 2, spec.height / 2, PALETTE.pumpkin);
    ctx.strokeStyle = PALETTE.pumpkinDark;
    ctx.lineWidth = 3;
    for (const f of [-0.55, 0, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.abs(f) * spec.width + 4, spec.height / 2 - 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a7a2e';
    ctx.fillRect(cx - 3, FEET - spec.height - 4, 7, 9);
  }

  function drawObstacle(ob, state) {
    switch (ob.kind) {
      case 'hay': drawHay(ob.x); break;
      case 'fence': drawFence(ob.x); break;
      case 'oven': drawOven(ob.x, state); break;
      case 'knifeHigh': drawKnife(ob.x, 'knifeHigh'); break;
      case 'knifeLow': drawKnife(ob.x, 'knifeLow'); break;
      case 'corn': drawCorn(ob.x, ob.lift); break;
      case 'pumpkin': drawPumpkin(ob.x); break;
      default: break;
    }
  }

  // ---------- characters ----------

  function farmerX(state, screen) {
    if (screen === SCREEN_TITLE) return 36;
    if (screen === SCREEN_OVER && state.status === 'caught') return TURKEY.x - 128;
    const t = 1 - state.farmerGapM / FARMER.maxGapM;
    return FARMER.farX + t * (FARMER.grabX - FARMER.farX);
  }

  function drawFarmer(state, screen) {
    const x = farmerX(state, screen);
    if (x < -140) return;
    const run = Math.sin(state.time * 13) * 10;
    const base = FEET;
    // Legs in overalls, mid-stride.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(x + 34, base - 62);
    ctx.lineTo(x + 34 + run, base - 6);
    ctx.moveTo(x + 34, base - 62);
    ctx.lineTo(x + 34 - run, base - 10);
    ctx.stroke();
    ctx.fillStyle = '#4a3220';
    ellipse(x + 36 + run, base - 4, 11, 5, '#4a3220');
    ellipse(x + 32 - run, base - 8, 11, 5, '#4a3220');
    // Torso: red shirt, overall bib.
    rr(x + 12, base - 118, 46, 60, 9);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 22, base - 92, 26, 34);
    // Front arm reaching forward, carving knife in hand.
    const reach = screen === SCREEN_OVER && state.status === 'caught' ? 30 : 18 + Math.sin(state.time * 13) * 4;
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(x + 52, base - 104);
    ctx.lineTo(x + 52 + reach, base - 88);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 54 + reach, base - 88);
    ctx.rotate(-0.5);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(30, -6);
    ctx.lineTo(34, 2);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-12, -3, 13, 7);
    ctx.restore();
    // Back arm swinging.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.moveTo(x + 16, base - 104);
    ctx.lineTo(x + 2, base - 76 + run * 0.6);
    ctx.stroke();
    // Head and straw hat.
    ellipse(x + 34, base - 132, 16, 15, PALETTE.farmerSkin);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(x + 34, base - 144, 26, 6, PALETTE.farmerHat);
    rr(x + 22, base - 158, 24, 12, 4);
    ctx.fill();
    // Determined face: brow and grin.
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 40, base - 136);
    ctx.lineTo(x + 50, base - 133);
    ctx.stroke();
    ctx.fillStyle = '#26221e';
    ellipse(x + 46, base - 130, 2.4, 2.4, '#26221e');
    ctx.beginPath();
    ctx.arc(x + 44, base - 122, 5, 0.15 * Math.PI, 0.6 * Math.PI);
    ctx.stroke();
    if (state.farmerGapM < 8 && screen === SCREEN_PLAY) {
      text('!', x + 34, base - 182, 30, '#e5534b', 'center', 900);
    }
  }

  function drawTurkey(state, screen) {
    const t = state.turkey;
    const feet = FEET - t.heightAbove;
    const ducking = t.ducking && t.grounded;
    const caught = screen === SCREEN_OVER && state.status === 'caught';
    // Blink while invulnerable (but keep staged screenshots solid).
    if (t.invulnerable > 0 && screen === SCREEN_PLAY && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;

    const bodyY = feet - (ducking ? 22 : 34);
    const bodyX = TURKEY.x + 40;
    const runPhase = state.scrollX * 0.055;

    // Legs.
    ctx.strokeStyle = '#e8873a';
    ctx.lineWidth = 5;
    if (!t.grounded) {
      ctx.beginPath();
      ctx.moveTo(bodyX - 6, bodyY + 18);
      ctx.lineTo(bodyX - 20, feet - 12);
      ctx.moveTo(bodyX + 10, bodyY + 18);
      ctx.lineTo(bodyX + 2, feet - 8);
      ctx.stroke();
    } else if (ducking) {
      ctx.beginPath();
      ctx.moveTo(bodyX - 8, bodyY + 16);
      ctx.lineTo(bodyX - 14, feet - 2);
      ctx.moveTo(bodyX + 12, bodyY + 16);
      ctx.lineTo(bodyX + 20, feet - 2);
      ctx.stroke();
    } else {
      const l1 = Math.sin(runPhase) * 16;
      const l2 = Math.sin(runPhase + Math.PI) * 16;
      ctx.beginPath();
      ctx.moveTo(bodyX - 6, bodyY + 18);
      ctx.lineTo(bodyX - 6 + l1, feet - 1);
      ctx.moveTo(bodyX + 10, bodyY + 18);
      ctx.lineTo(bodyX + 10 + l2, feet - 1);
      ctx.stroke();
    }

    // Tail fan: five feathers fanned up and back, autumn colours.
    const tailBaseX = bodyX - 34;
    const tailBaseY = bodyY - 2;
    const fan = ducking ? 0.55 : 1;
    for (let i = 0; i < 5; i += 1) {
      const angle = (0.35 + i * 0.3) * fan;
      const len = 46 - Math.abs(i - 2) * 4;
      ctx.save();
      ctx.translate(tailBaseX, tailBaseY);
      ctx.rotate(angle);
      ellipse(-len / 2, 0, len / 2, 9.5, [PALETTE.tailA, PALETTE.tailB, PALETTE.tailC, PALETTE.tailB, PALETTE.tailA][i]);
      ellipse(-len + 6, 0, 7, 6, PALETTE.turkeyDark);
      ctx.restore();
    }

    // Body.
    ctx.save();
    if (t.stumble > 0) {
      ctx.translate(bodyX, bodyY);
      ctx.rotate(0.16);
      ctx.translate(-bodyX, -bodyY);
    }
    ellipse(bodyX, bodyY, 42, ducking ? 20 : 27, PALETTE.turkeyBody);
    ctx.globalAlpha = 0.5;
    ellipse(bodyX + 8, bodyY + 11, 24, 11, PALETTE.turkeyDark);
    ctx.globalAlpha = 1;
    // Wing: flaps hard when airborne, folds along the back at rest.
    const flap = t.grounded ? Math.sin(state.time * 3) * 0.08 : Math.sin(state.time * 26) * 0.5;
    ctx.save();
    ctx.translate(bodyX - 4, bodyY - 2);
    ctx.rotate(0.3 + flap);
    ellipse(-2, 6, 21, 10, PALETTE.tailA);
    ellipse(-8, 8, 10, 6, PALETTE.tailC);
    ctx.restore();
    ctx.restore();

    // Neck and head, stretched forward — further when ducking.
    const headX = bodyX + (ducking ? 52 : 42);
    const headY = bodyY - (ducking ? 8 : 30);
    ctx.strokeStyle = PALETTE.turkeyBody;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(bodyX + 26, bodyY - 10);
    ctx.quadraticCurveTo(bodyX + 40, bodyY - 22, headX - 6, headY + 4);
    ctx.stroke();
    ellipse(headX, headY, 14, 12.5, '#b9c8d8');
    // Wattle and snood: unmistakably a turkey.
    ellipse(headX + 8, headY + 9, 5, 8, PALETTE.wattle);
    ctx.strokeStyle = PALETTE.wattle;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 8);
    ctx.quadraticCurveTo(headX + 15, headY - 2, headX + 12, headY + 3);
    ctx.stroke();
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(headX + 11, headY - 3);
    ctx.lineTo(headX + 24, headY + 1);
    ctx.lineTo(headX + 11, headY + 5);
    ctx.closePath();
    ctx.fill();
    // Eye: wide and worried; X when caught.
    if (caught) {
      ctx.strokeStyle = '#26221e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(headX + 2, headY - 6);
      ctx.lineTo(headX + 9, headY + 1);
      ctx.moveTo(headX + 9, headY - 6);
      ctx.lineTo(headX + 2, headY + 1);
      ctx.stroke();
      // Dizzy stars.
      text('✦', headX - 8, headY - 22, 16, PALETTE.accent, 'center', 900);
      text('✦', headX + 14, headY - 28, 12, PALETTE.accent, 'center', 900);
    } else {
      ellipse(headX + 5, headY - 3, 4.6, 4.6, '#ffffff');
      ellipse(headX + 6.5, headY - 3, 2.4, 2.4, '#26221e');
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD and screens ----------

  function heart(x, y, s, filled) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s, x, y - s * 0.25);
    ctx.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.3, y, x, y + s * 0.9);
    if (filled) {
      ctx.fillStyle = PALETTE.heart;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  function drawHUD(state, best) {
    // Score panel, top left.
    rr(16, 14, 252, 86, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    text('SCORE', 32, 38, 17, PALETTE.muted, 'left', 800);
    text(String(Math.floor(state.score)).padStart(6, '0'), 32, 70, 34, PALETTE.text, 'left', 900);
    text(`BEST ${Math.floor(Math.max(best, state.score))}`, 190, 38, 15, PALETTE.muted, 'left', 700);
    // Distance progress, top centre: the road to the forest.
    const barX = 330;
    const barW = 560;
    rr(barX - 14, 14, barW + 28, 86, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(barX, 34, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    const frac = Math.min(1, state.distanceM / ESCAPE_M);
    if (frac > 0) {
      rr(barX, 34, Math.max(16, barW * frac), 16, 8);
      ctx.fill();
    }
    text(`${Math.floor(state.distanceM)} m`, barX, 76, 24, PALETTE.text, 'left', 900);
    text(`FOREST ${ESCAPE_M} m`, barX + barW, 76, 17, PALETTE.muted, 'right', 800);

    // Hearts and the farmer meter, top right, on their own panel.
    rr(1008, 14, 256, 86, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    for (let i = 0; i < HEARTS; i += 1) heart(1046 + i * 46, 44, 17, i < state.hearts);
    text('FARMER', 1024, 84, 15, PALETTE.muted, 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(1104, 76, 146, 13, 6);
    ctx.fill();
    const gapFrac = state.farmerGapM / FARMER.maxGapM;
    ctx.fillStyle = gapFrac < 0.3 ? '#ff5a4e' : gapFrac < 0.6 ? '#ffb03a' : '#7ec850';
    if (gapFrac > 0) {
      rr(1104, 76, Math.max(13, 146 * gapFrac), 13, 6);
      ctx.fill();
    }
  }

  function drawPopups(state) {
    for (const p of state.popups) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / 0.9);
      outlinedText(p.text, p.x, p.y, 27, PALETTE.accent);
    }
    ctx.globalAlpha = 1;
  }

  function panel(x, y, w, h) {
    rr(x, y, w, h, 18);
    ctx.fillStyle = 'rgba(24, 18, 12, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 176, 58, 0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function statsLines(state) {
    return [
      `Score  ${Math.floor(state.score)}`,
      `Distance  ${Math.floor(state.distanceM)} m of ${ESCAPE_M} m`,
      `Corn ${state.stats.corn}  •  Pumpkins ${state.stats.pumpkins}  •  Dodged ${state.stats.dodged}  •  Near misses ${state.stats.nearMisses}`,
    ];
  }

  function drawTitle(state, best) {
    panel(290, 128, 700, 356);
    outlinedText('TURKEY RUN', 640, 196, 84, '#ffd94d');
    text('THE GREAT ESCAPE FROM THANKSGIVING', 640, 252, 23, PALETTE.text, 'center', 800);
    text('Dinner is at six. The farmer has his carving knife.', 640, 302, 21, PALETTE.muted, 'center', 600);
    text('The forest — and freedom — is 1,000 m away. RUN!', 640, 330, 21, PALETTE.muted, 'center', 600);
    text('SPACE / ↑  Jump (press twice to double-jump)      ↓  Duck the knives', 640, 382, 19, PALETTE.text, 'center', 700);
    text('Jump the hay, fences and the oven. Grab corn. Do not get caught.', 640, 410, 19, PALETTE.text, 'center', 700);
    const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
    ctx.globalAlpha = pulse;
    text('— PRESS SPACE OR CLICK TO RUN —', 640, 452, 22, PALETTE.accent, 'center', 900);
    ctx.globalAlpha = 1;
    if (best > 0) text(`Best score ${best}`, 640, 524, 19, PALETTE.muted, 'center', 700);
  }

  function drawOver(state, best) {
    const escaped = state.status === 'escaped';
    panel(300, 150, 680, 330);
    if (escaped) {
      outlinedText('ESCAPED!', 640, 216, 76, '#8fe388');
      text('You reached the forest — no turkey on the table tonight!', 640, 272, 21, PALETTE.text, 'center', 700);
    } else {
      outlinedText('CAUGHT!', 640, 216, 76, '#ff7a5c');
      text(`The farmer got you at ${Math.floor(state.distanceM)} m. The oven is already warm…`, 640, 272, 21, PALETTE.text, 'center', 700);
    }
    const lines = statsLines(state);
    lines.forEach((line, i) => text(line, 640, 322 + i * 32, 20, PALETTE.muted, 'center', 700));
    if (Math.floor(state.score) >= best && best > 0) text('★ NEW BEST! ★', 640, 322 + lines.length * 32 + 6, 20, PALETTE.accent, 'center', 900);
    const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
    ctx.globalAlpha = pulse;
    text('— PRESS R OR CLICK TO RUN AGAIN —', 640, 452, 21, PALETTE.accent, 'center', 900);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    drawSky(state);
    drawHills(state);
    drawLandmarks(state);
    drawGround(state);
    drawForestGate(state);
    for (const ob of state.obstacles) drawObstacle(ob, state);
    drawFarmer(state, screen);
    drawTurkey(state, screen);
    drawLeaves(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHUD(state, best);
      drawPopups(state);
    }
    if (screen === SCREEN_TITLE) {
      drawHUD(state, best);
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 12, 18, 0.45)';
      ctx.fillRect(0, 0, W, H);
      outlinedText('PAUSED', 640, 330, 64, '#ffffff');
      text('Press P or Space to keep running', 640, 386, 22, PALETTE.text, 'center', 700);
    } else if (screen === SCREEN_OVER) {
      drawHUD(state, best);
      drawOver(state, best);
    }
  }

  return { draw };
}
