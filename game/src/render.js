// Tumbleworks — the renderer: one Canvas 2D pass that paints the yard, the
// bodies with material textures, particles, the ghost preview, the goal
// ring, the wind streaks and the drive arrow. No image assets: every texture
// is drawn from the material's colours. The grabbed body gets a dashed
// highlight and a tether to the mouse, so a drag always reads as a drag;
// invisible fence walls ('none' material) are never drawn. The cart the
// player is driving wears a small amber chevron, so the drive is visible
// even in a still frame.

import { MATERIALS, PALETTE, WORLD } from './config.js';
import { dynamicBodies } from './engine.js';

/** Deterministic speckle: the same x always gives the same dots. */
function hash(x, salt) {
  const s = Math.sin(x * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, count, color, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - speed * 0.3,
        life: 0.5 + Math.random() * 0.5,
        age: 0,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  update(dt) {
    const step = dt / 1000;
    for (const p of this.list) {
      p.age += step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += 500 * step;
      p.vx *= 0.98;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Sun with a soft halo.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1120, 92, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(1120, 92, 62, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = PALETTE.cloud;
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 0.012) % 1500) - 120;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 620);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, 600 - Math.sin(x * 0.006) * 34 - Math.sin(x * 0.013) * 12);
  }
  ctx.lineTo(WORLD.width, 640);
  ctx.lineTo(0, 640);
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, 632 - Math.sin(x * 0.009 + 2) * 16);
  }
  ctx.lineTo(WORLD.width, 640);
  ctx.lineTo(0, 640);
  ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = PALETTE.dirt;
  ctx.fillRect(0, WORLD.groundTop, WORLD.width, WORLD.height - WORLD.groundTop);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, WORLD.groundTop, WORLD.width, 12);
  ctx.fillStyle = PALETTE.dirtDark;
  for (let x = 8; x < WORLD.width; x += 26) {
    const y = WORLD.groundTop + 22 + hash(x, 3) * 46;
    ctx.fillRect(x, y, 5, 3);
  }
}

function traceBody(ctx, body) {
  const verts = body.vertices;
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < verts.length; i += 1) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
}

function drawMaterialBody(ctx, body) {
  const material = (body.render && body.render.material) || 'wood';
  // Invisible fence walls: present in the physics, absent from the picture.
  if (material === 'none') return;
  const mat = MATERIALS[material];
  traceBody(ctx, body);
  if (material === 'glass') {
    ctx.fillStyle = 'rgba(159, 216, 232, 0.55)';
    ctx.fill();
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.moveTo(body.position.x - 8, body.position.y - 12);
    ctx.lineTo(body.position.x + 6, body.position.y + 2);
    ctx.stroke();
    return;
  }
  if (material === 'stone') {
    ctx.fillStyle = mat ? mat.color : '#b9b3a4';
    ctx.fill();
    ctx.strokeStyle = '#8f887a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 4; i += 1) {
      const sx = body.position.x + (hash(body.id, i) - 0.5) * 26;
      const sy = body.position.y + (hash(body.id, i + 9) - 0.5) * 26;
      ctx.fillRect(sx, sy, 3, 3);
    }
    return;
  }
  if (material === 'flag') {
    ctx.fillStyle = '#d94f3d';
    ctx.fill();
    ctx.strokeStyle = '#a83226';
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  if (!mat) {
    ctx.fillStyle = '#999';
    ctx.fill();
    return;
  }
  // Wood, steel and rubber share the same recipe: base, edge, grain/rivets.
  ctx.fillStyle = mat.color;
  ctx.fill();
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (body.circleRadius) {
    ctx.fillStyle = mat.light;
    ctx.beginPath();
    ctx.arc(body.position.x - body.circleRadius * 0.3, body.position.y - body.circleRadius * 0.35, body.circleRadius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    if (material === 'rubber') {
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(body.position.x, body.position.y, body.circleRadius * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Grain lines along the body's long axis for beams and boxes.
    const w = body.bounds.max.x - body.bounds.min.x;
    const h = body.bounds.max.y - body.bounds.min.y;
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.55;
    const lines = material === 'steel' ? 0 : 2;
    for (let i = 0; i < lines; i += 1) {
      const off = (i - 0.5) * h * 0.4;
      ctx.beginPath();
      ctx.moveTo(body.position.x - w * 0.42, body.position.y + off);
      ctx.lineTo(body.position.x + w * 0.42, body.position.y + off);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (material === 'steel') {
      ctx.fillStyle = mat.light;
      for (const [dx, dy] of [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]]) {
        ctx.beginPath();
        ctx.arc(body.position.x + dx * w, body.position.y + dy * h, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawGoal(ctx, state, time) {
  const goal = state.statics.goal;
  const pulse = 1 + Math.sin(time / 350) * 0.08;
  ctx.save();
  ctx.translate(goal.position.x, goal.position.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = state.ballInGoal ? '#37c978' : '#ffb020';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Flag pole beside the ring.
  ctx.strokeStyle = '#5d6b76';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(goal.position.x + 62, goal.position.y + 46);
  ctx.lineTo(goal.position.x + 62, goal.position.y - 58);
  ctx.stroke();
  ctx.fillStyle = state.ballInGoal ? '#37c978' : '#ffb020';
  ctx.beginPath();
  ctx.moveTo(goal.position.x + 62, goal.position.y - 58);
  ctx.lineTo(goal.position.x + 92, goal.position.y - 46);
  ctx.lineTo(goal.position.x + 62, goal.position.y - 34);
  ctx.closePath();
  ctx.fill();
}

function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#7ec8f0';
  ctx.strokeStyle = '#2f7fb8';
  ctx.lineWidth = 2;
  if (ghost.kind === 'beam') {
    // A beam preview is a rotated rectangle around the drag's midpoint.
    const dx = ghost.x2 - ghost.x1;
    const dy = ghost.y2 - ghost.y1;
    const len = Math.max(30, Math.hypot(dx, dy));
    const angle = ghost.snapped
      ? Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12)
      : Math.atan2(dy, dx);
    ctx.translate((ghost.x1 + ghost.x2) / 2, (ghost.y1 + ghost.y2) / 2);
    ctx.rotate(angle);
    ctx.fillRect(-len / 2, -9, len, 18);
    ctx.strokeRect(-len / 2, -9, len, 18);
  } else {
    ctx.translate(ghost.x ?? 0, ghost.y ?? 0);
    ctx.rotate(ghost.angle || 0);
    if (ghost.kind === 'ball' || ghost.kind === 'wheel') {
      ctx.beginPath();
      ctx.arc(0, 0, ghost.kind === 'ball' ? 24 : 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (ghost.kind === 'box' || ghost.kind === 'pin') {
      ctx.fillRect(-23, -23, 46, 46);
      ctx.strokeRect(-23, -23, 46, 46);
    } else if (ghost.kind === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(26, 20);
      ctx.lineTo(-26, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ghost.kind === 'cart') {
      ctx.fillRect(-48, -13, 96, 26);
      ctx.strokeRect(-48, -13, 96, 26);
      ctx.beginPath();
      ctx.arc(-30, 18, 17, 0, Math.PI * 2);
      ctx.arc(30, 18, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Dashed highlight + tether line for the body the grab tool is holding. */
function drawGrabbed(ctx, grabbed, mouse) {
  if (!grabbed) return;
  const { min, max } = grabbed.bounds;
  ctx.save();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(min.x - 6, min.y - 6, max.x - min.x + 12, max.y - min.y + 12);
  ctx.setLineDash([]);
  if (mouse) {
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mouse.x, mouse.y);
    ctx.lineTo(grabbed.position.x, grabbed.position.y);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Amber chevron over the cart the drive keys steer. */
function drawDriven(ctx, driven, time) {
  if (!driven || !driven.chassis) return;
  const { x, y } = driven.chassis.position;
  const bob = Math.sin(time / 240) * 2;
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 44 + bob);
  ctx.lineTo(x + 12, y - 30 + bob);
  ctx.lineTo(x, y - 34 + bob);
  ctx.lineTo(x - 12, y - 30 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Fast diagonal streaks while the wind gust is blowing. */
function drawWind(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = 90 + i * 62;
    const x = ((i * 211 + time * 0.55) % 1500) - 120;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 64, y + 10);
    ctx.stroke();
  }
  ctx.restore();
}

/** One full frame. `view` carries the canvas context, particles, ghost, fx and time. */
export function drawFrame(ctx, state, view) {
  const { particles, ghost, fx, time, grabbed, mouse, paused, driven } = view;
  ctx.save();
  if (fx.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  drawSky(ctx, time);
  drawGround(ctx);

  // Soft shadows under the moving bodies.
  for (const body of dynamicBodies(state)) {
    const height = Math.max(0, WORLD.groundTop - body.position.y);
    const alpha = Math.max(0, 0.22 - height / 2400);
    if (alpha <= 0.01) continue;
    const w = (body.bounds.max.x - body.bounds.min.x) * 0.55;
    ctx.fillStyle = `rgba(40, 30, 20, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(body.position.x, WORLD.groundTop + 6, w, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Static yard pieces first, then the moving bodies, then the goal ring.
  const yard = [state.statics.ledgeLeft, state.statics.ledgeRight, state.statics.ramp];
  for (const body of yard) drawMaterialBody(ctx, body);
  for (const body of dynamicBodies(state)) {
    // Motion streak for fast bodies.
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (speed > 11) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(body.position.x, body.position.y);
      ctx.lineTo(body.position.x - body.velocity.x * 3, body.position.y - body.velocity.y * 3);
      ctx.stroke();
    }
    drawMaterialBody(ctx, body);
  }
  // Constraints: the wrecking ball's chain and the carts' axles.
  const { Composite } = window.Matter;
  ctx.strokeStyle = '#3a3f45';
  ctx.lineWidth = 3;
  for (const c of Composite.allConstraints(state.world)) {
    // The mouse constraint's endpoints are null until a drag starts, and its
    // own line would hide the grab highlight — never draw it.
    if (c.label === 'Mouse Constraint') continue;
    const a = c.bodyA
      ? { x: c.bodyA.position.x + (c.pointA?.x ?? 0), y: c.bodyA.position.y + (c.pointA?.y ?? 0) }
      : c.pointA;
    const b = c.bodyB
      ? { x: c.bodyB.position.x + (c.pointB?.x ?? 0), y: c.bodyB.position.y + (c.pointB?.y ?? 0) }
      : c.pointB;
    if (!a || !b) continue;
    const ax = a.x; const ay = a.y; const bx = b.x; const by = b.y;
    // Axles are short and hidden inside the cart; only long links read as chains.
    if (Math.hypot(bx - ax, by - ay) < 60) continue;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  drawGoal(ctx, state, time);
  if (fx.windUntil && time < fx.windUntil) drawWind(ctx, time);
  particles.draw(ctx);
  drawGhost(ctx, ghost);
  drawGrabbed(ctx, grabbed, mouse);
  drawDriven(ctx, driven, time);
  ctx.restore();

  // Event banners: wind and flipped gravity read from the frame itself.
  if (fx.windUntil && time < fx.windUntil) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('💨 WIND →', 24, 96);
  }
  if (fx.flipUntil && time < fx.flipUntil) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('⬆ GRAVITY FLIPPED', 24, 96);
  }
  if (paused) {
    ctx.fillStyle = 'rgba(20, 28, 38, 0.55)';
    ctx.fillRect(0, 0, WORLD.width, 44);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('⏸ PAUSED — Space to resume', 24, 30);
  }
}
