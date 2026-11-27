// Every pixel of Gobble Run, drawn on one canvas with plain 2D paths — the
// turkey, the farmer, the farmyard, the barn and the kitchen are all original
// art made here, in a warm autumn palette, with no image files at all.
import { ESCAPE_METERS, GROUND_Y, STAGES, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const TURKEY_BROWN = '#8a5a2b';
const TURKEY_DARK = '#6b4423';
const TAIL_COLORS = ['#c96a2e', '#e8a13c', '#a34d1f', '#d98e32', '#b85c28'];

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawSky(stage, distance) {
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    // A low autumn sun and slow clouds, drifting with the run.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(820 - (distance % 400) * 0.1, 74, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 280 + 60 - distance * 0.35) % 1100 + 1100) % 1100 - 80;
      const cy = 52 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 5, 36, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(stage, distance) {
    const offset = (distance * 10 * 0.25) % 480;
    ctx.fillStyle = stage.grass;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = -480; x <= VIEW.width + 480; x += 240) {
      ctx.quadraticCurveTo(x + 120 - offset, GROUND_Y - 64, x + 240 - offset, GROUND_Y);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  function drawFarmyard(stage, distance) {
    drawSky(stage, distance);
    drawHills(stage, distance);
    // A red barn on the horizon and a fence line marching past.
    const barnX = 700 - ((distance * 10 * 0.5) % 1200);
    ctx.fillStyle = '#a83c2e';
    ctx.fillRect(barnX, GROUND_Y - 128, 150, 128);
    ctx.fillStyle = '#7e2a20';
    ctx.beginPath();
    ctx.moveTo(barnX - 12, GROUND_Y - 128);
    ctx.lineTo(barnX + 75, GROUND_Y - 178);
    ctx.lineTo(barnX + 162, GROUND_Y - 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(barnX + 58, GROUND_Y - 62, 34, 62);
    const fenceOffset = (distance * 10) % 96;
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5;
    for (let x = -fenceOffset; x < VIEW.width + 96; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - 42);
      ctx.lineTo(x + 96, GROUND_Y - 42);
      ctx.moveTo(x, GROUND_Y - 22);
      ctx.lineTo(x + 96, GROUND_Y - 22);
      ctx.stroke();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(x, GROUND_Y - 52, 8, 52);
    }
  }

  function drawBarn(stage, distance) {
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    ctx.fillStyle = '#4a2d16';
    for (let x = 0; x < VIEW.width; x += 120) ctx.fillRect(x, 0, 10, GROUND_Y);
    ctx.fillStyle = '#3d2412';
    ctx.fillRect(0, 0, VIEW.width, 26);
    // Warm lamps hanging from the beams, swaying gently with the run.
    for (let i = 0; i < 4; i += 1) {
      const lx = ((i * 260 + 80 - distance * 2) % 1100 + 1100) % 1100 - 80;
      const sway = Math.sin(distance * 0.05 + i) * 6;
      ctx.strokeStyle = '#2c1a0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx + sway, 26);
      ctx.lineTo(lx + sway, 96);
      ctx.stroke();
      ctx.fillStyle = '#ffd977';
      ctx.beginPath();
      ctx.arc(lx + sway, 108, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 119, 0.15)';
      ctx.beginPath();
      ctx.arc(lx + sway, 108, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    // Straw scattered on the floor.
    ctx.strokeStyle = '#c9a35c';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const sx = ((i * 173 + 40 - distance * 10) % 1000 + 1000) % 1000 - 20;
      const sy = GROUND_Y + 12 + ((i * 37) % 66);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 18, sy + 3);
      ctx.stroke();
    }
  }

  function drawKitchen(stage, distance) {
    ctx.fillStyle = '#e8d9b8';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    // Chequered tiles on the wall.
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#f2e7c9' : '#dcc99b';
        ctx.fillRect(col * 64, row * 64, 64, 64);
      }
    }
    // The window at the end of the kitchen — freedom, glowing.
    const windowX = VIEW.width - 130 - ((distance * 10 * 0.15) % 200);
    ctx.fillStyle = '#7ec8e3';
    ctx.fillRect(windowX, 84, 96, 120);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(windowX + 8, 92, 80, 104);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(windowX + 48, 84);
    ctx.lineTo(windowX + 48, 204);
    ctx.moveTo(windowX, 144);
    ctx.lineTo(windowX + 96, 144);
    ctx.stroke();
    // Pots and pans hanging along the wall, below the HUD.
    for (let i = 0; i < 5; i += 1) {
      const px = ((i * 200 + 60 - distance * 3) % 1100 + 1100) % 1100 - 80;
      ctx.fillStyle = '#5a5a5a';
      ctx.beginPath();
      ctx.arc(px, 112, 22, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(px - 22, 112, 44, 8);
    }
  }

  function drawGround(stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = 2;
    for (let x = 0; x < VIEW.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 18);
      ctx.lineTo(x + 12, GROUND_Y + 14);
      ctx.stroke();
    }
  }

  function drawTurkey(turkey, elapsed, hidden) {
    const x = turkey.x;
    const feetY = turkey.y;
    const runPhase = elapsed * 14;
    const bob = turkey.grounded ? Math.abs(Math.sin(runPhase)) * 3 : 0;
    const bodyY = feetY - 26 - bob;
    if (hidden) {
      // Only the tail feathers poke out of the haystack.
      ctx.save();
      ctx.translate(x + 29, feetY - 34);
      for (let i = -2; i <= 2; i += 1) {
        ctx.fillStyle = TAIL_COLORS[i + 2];
        ctx.save();
        ctx.rotate(i * 0.35 - 0.4);
        ctx.beginPath();
        ctx.ellipse(0, -18, 9, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    ctx.save();
    if (turkey.invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Fanned tail.
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillStyle = TAIL_COLORS[i + 2];
      ctx.save();
      ctx.translate(x + 6, bodyY - 2);
      ctx.rotate(i * 0.38 - 0.5);
      ctx.beginPath();
      ctx.ellipse(0, -20, 10, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = TURKEY_BROWN;
    ctx.beginPath();
    ctx.ellipse(x + 29, bodyY, 30, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TURKEY_DARK;
    ctx.beginPath();
    ctx.ellipse(x + 29, bodyY + 8, 24, 14, 0, 0, Math.PI);
    ctx.fill();
    // Wing, flapping with the run.
    const flap = turkey.grounded ? Math.sin(runPhase) * 5 : -8;
    ctx.fillStyle = '#74491f';
    ctx.beginPath();
    ctx.ellipse(x + 24, bodyY + flap * 0.4, 16, 9, -0.4 + flap * 0.02, 0, Math.PI * 2);
    ctx.fill();
    // Legs, scissoring while running, tucked while airborne.
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const legSwing = turkey.grounded ? Math.sin(runPhase) * 10 : 6;
    ctx.beginPath();
    ctx.moveTo(x + 22, bodyY + 20);
    ctx.lineTo(x + 22 + legSwing, feetY);
    ctx.moveTo(x + 36, bodyY + 20);
    ctx.lineTo(x + 36 - legSwing, feetY);
    ctx.stroke();
    // Neck, head, beak and wattle.
    ctx.fillStyle = TURKEY_BROWN;
    ctx.fillRect(x + 46, bodyY - 26, 10, 26);
    ctx.fillStyle = '#a0662f';
    ctx.beginPath();
    ctx.arc(x + 53, bodyY - 28, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(x + 62, bodyY - 30);
    ctx.lineTo(x + 74, bodyY - 25);
    ctx.lineTo(x + 62, bodyY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(x + 56, bodyY - 16, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + 56, bodyY - 31, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(farmer, turkey, elapsed) {
    const gap = farmer.gap;
    const x = turkey.x - gap - 40;
    const feetY = GROUND_Y;
    const runPhase = elapsed * 13;
    const bob = Math.abs(Math.sin(runPhase)) * 2;
    const bodyY = feetY - 52 - bob;
    ctx.save();
    if (x < -80) {
      ctx.restore();
      return;
    }
    // Pitchfork, carried high while he chases.
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 52, bodyY - 6);
    ctx.lineTo(x + 66, bodyY - 78);
    ctx.stroke();
    ctx.strokeStyle = '#c0c0c0';
    ctx.lineWidth = 3;
    for (let t = -1; t <= 1; t += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 66 + t * 7, bodyY - 78);
      ctx.lineTo(x + 66 + t * 9, bodyY - 94);
      ctx.stroke();
    }
    // Legs in overalls.
    ctx.strokeStyle = '#3a5a8c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const swing = Math.sin(runPhase) * 12;
    ctx.beginPath();
    ctx.moveTo(x + 26, bodyY + 26);
    ctx.lineTo(x + 26 + swing, feetY);
    ctx.moveTo(x + 40, bodyY + 26);
    ctx.lineTo(x + 40 - swing, feetY);
    ctx.stroke();
    // Shirt and overalls.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(x + 14, bodyY - 6, 40, 34);
    ctx.fillStyle = '#3a5a8c';
    ctx.fillRect(x + 18, bodyY + 2, 32, 26);
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x + 34, bodyY - 22, 13, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(x + 34, bodyY - 30, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 22, bodyY - 44, 24, 15);
    // Angry eyes and moustache.
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x + 38, bodyY - 26, 4, 3);
    ctx.fillRect(x + 28, bodyY - 26, 4, 3);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 28, bodyY - 12);
    ctx.lineTo(x + 42, bodyY - 12);
    ctx.stroke();
    if (farmer.searching) {
      // He lost the trail: a puzzled "?" over his hat.
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('?', x + 52, bodyY - 52);
    } else if (gap < 45) {
      ctx.fillStyle = '#ffdd00';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('!', x + 52, bodyY - 52);
    }
    ctx.restore();
  }

  function drawObstacle(o, elapsed) {
    const x = o.x;
    const y = o.y;
    if (o.kind === 'fence') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x, y, 6, o.height);
      ctx.fillRect(x + o.width - 6, y, 6, o.height);
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(x - 4, y + 8, o.width + 8, 8);
      ctx.fillRect(x - 4, y + 28, o.width + 8, 8);
    } else if (o.kind === 'bale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(x + o.width / 2, y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b9832f';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 8 + i * 9, y + 8);
        ctx.lineTo(x + 4 + i * 9, y + o.height - 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a5a2b';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDE ↓', x + o.width / 2, y - 8);
      ctx.textAlign = 'left';
    } else if (o.kind === 'pumpkin') {
      const r = o.width / 2;
      const cy = y + r + Math.abs(Math.sin(o.bounce)) * -4;
      ctx.save();
      ctx.translate(x + r, cy);
      ctx.rotate(o.bounce);
      ctx.fillStyle = '#e8722a';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c25a1a';
      ctx.lineWidth = 2;
      for (let a = -1; a <= 1; a += 1) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.45 * Math.abs(a) + 4, r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(-3, -r - 8, 6, 10);
      ctx.restore();
    } else if (o.kind === 'crate') {
      ctx.fillStyle = '#a8763e';
      ctx.fillRect(x, y, o.width, o.height);
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, o.width - 4, o.height - 4);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + o.width, y + o.height);
      ctx.moveTo(x + o.width, y);
      ctx.lineTo(x, y + o.height);
      ctx.stroke();
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#4a4a4a';
      roundRect(ctx, x, y, o.width, o.height, 8);
      ctx.fill();
      ctx.fillStyle = '#2c2c2c';
      roundRect(ctx, x + 10, y + 22, o.width - 20, 34, 4);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.arc(x + o.width / 2, y + 39, 9, 0, Math.PI * 2);
      ctx.fill();
      // Flames licking out of the top.
      for (let f = -1; f <= 1; f += 1) {
        const flame = 14 + Math.sin(elapsed * 9 + f * 2) * 6;
        ctx.fillStyle = f === 0 ? '#ffdd55' : '#ff7a2a';
        ctx.beginPath();
        ctx.moveTo(x + o.width / 2 + f * 22 - 8, y);
        ctx.quadraticCurveTo(x + o.width / 2 + f * 22, y - flame, x + o.width / 2 + f * 22 + 8, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + o.width / 2, y - 22);
      ctx.textAlign = 'left';
    } else if (o.kind === 'pot') {
      ctx.fillStyle = '#3d3d3d';
      ctx.beginPath();
      ctx.ellipse(x + o.width / 2, y + o.height - 6, o.width / 2, 12, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(x, y + 8, o.width, o.height - 14);
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.ellipse(x + o.width / 2, y + 10, o.width / 2 - 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(x + o.width / 2, y - 12 - Math.sin(elapsed * 4) * 4, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCorn(c) {
    const bobY = c.y + Math.sin(c.phase) * 4;
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.moveTo(c.x + 4, bobY + 6);
    ctx.lineTo(c.x - 4, bobY + 22);
    ctx.lineTo(c.x + 12, bobY + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(c.x + 13, bobY + 10, 9, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b93c';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(c.x + 7 + i * 4, bobY - 1, 2, 22);
    }
  }

  function drawKnife(k) {
    ctx.save();
    ctx.translate(k.x + 17, k.y + 5);
    ctx.rotate(Math.atan2(k.vy, k.vx) + Math.PI / 4);
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(-16, -3);
    ctx.lineTo(10, -3);
    ctx.lineTo(18, 0);
    ctx.lineTo(10, 3);
    ctx.lineTo(-16, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-24, -4, 9, 8);
    ctx.restore();
  }

  function drawFeatherIcon(x, y, filled) {
    ctx.fillStyle = filled ? '#e8a13c' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = filled ? '#b9832f' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x, y + 11);
    ctx.stroke();
  }

  function drawHud(state, best) {
    const stage = STAGES[state.stageIndex];
    ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
    roundRect(ctx, 12, 10, 936, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 28, 38);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`BEST ${Math.floor(best)}`, 28, 60);
    // Distance: how far to freedom, with the stage on the bar.
    const progress = Math.min(1, state.distance / ESCAPE_METERS);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRect(ctx, 330, 22, 300, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#7ec850';
    roundRect(ctx, 330, 22, 300 * progress, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${Math.floor(state.distance)}m / ${ESCAPE_METERS}m — ${stage.name}`, 330, 56);
    // Lives as feathers.
    for (let i = 0; i < 3; i += 1) drawFeatherIcon(680 + i * 24, 36, i < state.lives);
    // Stamina for dashing.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRect(ctx, 760, 24, 110, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    roundRect(ctx, 760, 24, 110 * (state.turkey.stamina / 100), 10, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('DASH', 760, 50);
    // The farmer's gap: how close Bramwell is.
    const gapRatio = Math.max(0, Math.min(1, state.farmer.gap / 260));
    ctx.fillStyle = state.farmer.gap < 45 ? '#ff5252' : '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(state.farmer.searching ? 'FARMER: SEARCHING…' : 'FARMER', 880, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRect(ctx, 880, 38, 56, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.farmer.gap < 45 ? '#ff5252' : '#ffb74d';
    roundRect(ctx, 880, 38, 56 * gapRatio, 10, 5);
    ctx.fill();
    if (state.farmer.gap < 45) {
      ctx.fillStyle = '#ff5252';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED! RUN!', VIEW.width / 2, 120);
      ctx.textAlign = 'left';
    }
    if (state.turkey.hidden) {
      ctx.fillStyle = '#7ec850';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN IN THE HAY…', VIEW.width / 2, 120);
      ctx.textAlign = 'left';
    }
  }

  function drawTitleScreen(state, best) {
    const stage = STAGES[0];
    drawFarmyard(stage, state.distance);
    drawGround(stage);
    drawTurkey(state.turkey, state.elapsed, false);
    drawFarmer(state.farmer, state.turkey, state.elapsed);
    ctx.fillStyle = 'rgba(30, 18, 8, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 76px sans-serif';
    ctx.fillText('GOBBLE RUN', VIEW.width / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText("Pip's Great Thanksgiving Escape", VIEW.width / 2, 192);
    ctx.font = '20px sans-serif';
    ctx.fillText('Farmer Bramwell wants you for dinner. Run 1,000 metres,', VIEW.width / 2, 240);
    ctx.fillText('jump the fences, dodge his knives — and stay out of the oven.', VIEW.width / 2, 268);
    ctx.fillStyle = '#7ec850';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('SPACE / CLICK — jump      SHIFT / ↓ — dash      ↓ at a haystack — hide', VIEW.width / 2, 318);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.6 + Math.sin(state.elapsed * 4) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.fillText('Press SPACE or click to run', VIEW.width / 2, 372);
    ctx.globalAlpha = 1;
    ctx.font = '18px sans-serif';
    ctx.fillText(`Best score: ${Math.floor(best)}   ·   P — pause   ·   M — sound`, VIEW.width / 2, 410);
    ctx.textAlign = 'left';
  }

  function drawPausedScreen() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 250);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P or click to keep running', VIEW.width / 2, 300);
    ctx.textAlign = 'left';
  }

  function drawEndScreen(state, best, escaped) {
    const stage = STAGES[state.stageIndex];
    if (escaped) drawKitchen(stage, state.distance);
    else drawFarmyard(stage, state.distance);
    drawGround(stage);
    ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    if (escaped) {
      // Corn confetti over the escape.
      for (let i = 0; i < 40; i += 1) {
        const cx = (i * 97) % VIEW.width;
        const cy = ((i * 61 + state.elapsed * 90) % 300) + 20;
        ctx.fillStyle = i % 2 === 0 ? '#ffd94a' : '#ff9a3c';
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7ec850';
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText('ESCAPED!', VIEW.width / 2, 160);
      ctx.fillStyle = '#ffffff';
      ctx.font = '24px sans-serif';
      ctx.fillText('Pip burst out of the kitchen window and into the woods.', VIEW.width / 2, 208);
      ctx.fillText('No turkey dinner this Thanksgiving.', VIEW.width / 2, 240);
    } else {
      ctx.fillStyle = '#ff5252';
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText('CAUGHT!', VIEW.width / 2, 160);
      ctx.fillStyle = '#ffffff';
      ctx.font = '24px sans-serif';
      ctx.fillText('Farmer Bramwell has you — and the oven was already hot.', VIEW.width / 2, 208);
      ctx.fillText('The carving knife is not a toy, Pip.', VIEW.width / 2, 240);
    }
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Score ${Math.floor(state.score)}   ·   ${Math.floor(state.distance)}m   ·   Best ${Math.floor(best)}`, VIEW.width / 2, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.6 + Math.sin(state.elapsed * 4) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.fillText('Press R or click to run again', VIEW.width / 2, 360);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawPlay(state) {
    const stage = STAGES[state.stageIndex];
    if (state.stageIndex === 0) drawFarmyard(stage, state.distance);
    else if (state.stageIndex === 1) drawBarn(stage, state.distance);
    else drawKitchen(stage, state.distance);
    drawGround(stage);
    for (const c of state.corns) if (c.active) drawCorn(c);
    for (const o of state.obstacles) if (o.active) drawObstacle(o, state.elapsed);
    for (const k of state.knives) if (k.active) drawKnife(k);
    drawFarmer(state.farmer, state.turkey, state.elapsed);
    drawTurkey(state.turkey, state.elapsed, state.turkey.hidden);
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) {
      drawTitleScreen(state, best);
      return;
    }
    if (screen === SCREEN_ESCAPED || screen === SCREEN_OVER) {
      drawEndScreen(state, best, screen === SCREEN_ESCAPED);
      return;
    }
    drawPlay(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPausedScreen();
  }

  return { draw };
}
