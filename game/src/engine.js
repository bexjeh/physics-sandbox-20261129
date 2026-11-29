// Tumbleworks — the physics world: a fixed-step Matter.js engine, a seeded
// starter yard, and the helpers the tools and challenges share.
//
// Determinism: one fixed step (1000/60), an accumulator capped at 4 steps,
// and every random draw through Matter.Common.random() under a seed set here,
// so the same seed and the same drops always land on the same coordinates.
// The yard is fenced by three invisible walls (left, right, ceiling) plus the
// ground, so no body can ever be flung out of the world and lost. The state
// also counts the parts the player has placed, so the HUD can show the size
// of the construction as it grows.

import { MATERIALS, WORLD } from './config.js';

const { Engine, Bodies, Body, Composite, Events } = window.Matter;

export const STEP = WORLD.stepMs;

/** True when a body is one the player placed (not starter-yard furniture). */
export function isPlayerBody(body) {
  return Boolean(body.plugin && body.plugin.player);
}

/** Build a fresh engine and the starter yard for `seed`. */
export function createWorld(seed) {
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = WORLD.gravity;
  engine.positionIterations = 8;
  engine.velocityIterations = 6;
  engine.constraintIterations = 3;
  window.Matter.Common._seed = seed;
  engine.timing.timestamp = 0;

  const world = engine.world;
  const statics = {};

  // Ground: a dirt slab with a grass top, spanning the whole width.
  statics.ground = Bodies.rectangle(WORLD.width / 2, WORLD.groundTop + 40, WORLD.width, 80, {
    isStatic: true, friction: 0.9, label: 'ground', render: { material: 'grass' },
  });
  // Invisible fence: nothing leaves the yard sideways or out the top. The
  // walls are 400px thick: a fast body that penetrates a thin wall can be
  // pushed out the far side by the solver, but nothing in this game moves
  // fast enough to cross 400px in one step.
  statics.wallLeft = Bodies.rectangle(WORLD.wallLeft - 200, WORLD.height / 2, 400, WORLD.height + 800, {
    isStatic: true, friction: 0.1, label: 'wall', render: { material: 'none' },
  });
  statics.wallRight = Bodies.rectangle(WORLD.wallRight + 200, WORLD.height / 2, 400, WORLD.height + 800, {
    isStatic: true, friction: 0.1, label: 'wall', render: { material: 'none' },
  });
  statics.ceiling = Bodies.rectangle(WORLD.width / 2, WORLD.ceiling - 200, WORLD.width + 800, 400, {
    isStatic: true, friction: 0.1, label: 'wall', render: { material: 'none' },
  });
  // Left and right ledges with a gap between them (the bridge challenge).
  statics.ledgeLeft = Bodies.rectangle(300, 420, 380, 24, {
    isStatic: true, friction: 0.8, label: 'ledge', render: { material: 'stone' },
  });
  statics.ledgeRight = Bodies.rectangle(980, 420, 380, 24, {
    isStatic: true, friction: 0.8, label: 'ledge', render: { material: 'stone' },
  });
  // A launch ramp on the left ledge.
  statics.ramp = Bodies.rectangle(150, 466, 220, 20, {
    isStatic: true, friction: 0.5, angle: -0.42, label: 'ramp', render: { material: 'wood' },
  });

  // The goal ring: a sensor circle on the right ledge (the bullseye challenge).
  statics.goal = Bodies.circle(1060, 362, 46, {
    isStatic: true, isSensor: true, label: 'goal', render: { material: 'goal' },
  });

  // The castle: nine blocks and a flag block on the ground, right side.
  statics.castle = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const block = Bodies.rectangle(1120 + col * 46, WORLD.groundTop - 22 - row * 44, 44, 44, {
        friction: 0.7, label: 'castle', render: { material: 'stone' },
      });
      statics.castle.push(block);
    }
  }
  statics.flag = Bodies.rectangle(1166, WORLD.groundTop - 22 - 3 * 44 - 12, 30, 24, {
    friction: 0.7, label: 'flag', render: { material: 'flag' },
  });
  statics.flagStart = { x: statics.flag.position.x, y: statics.flag.position.y };

  // Five dominoes standing on the ground, left of centre. Tall and thin
  // (12x84) and close together (32px) so tipping the first one really does
  // run the whole row — short, wide-spaced dominoes just lean on each other
  // and stall.
  statics.dominoes = [];
  for (let i = 0; i < 5; i += 1) {
    const domino = Bodies.rectangle(520 + i * 32, WORLD.groundTop - 42, 12, 84, {
      friction: 0.5, label: 'domino', render: { material: 'wood' },
    });
    statics.dominoes.push(domino);
  }

  Composite.add(world, [
    statics.ground, statics.wallLeft, statics.wallRight, statics.ceiling,
    statics.ledgeLeft, statics.ledgeRight, statics.ramp, statics.goal,
    ...statics.castle, statics.flag, ...statics.dominoes,
  ]);

  const state = {
    engine, world, statics,
    ballInGoal: false,
    impacts: [],
    tick: 0,
    bombTick: -1,
    placed: 0,
  };

  // Collision notes: hard hits become particles and thuds; a ball crossing
  // the goal sensor arms the bullseye challenge.
  Events.on(engine, 'collisionStart', (event) => {
    for (const pair of event.pairs) {
      const a = pair.bodyA;
      const b = pair.bodyB;
      const speed = Math.hypot(
        (a.velocity?.x ?? 0) - (b.velocity?.x ?? 0),
        (a.velocity?.y ?? 0) - (b.velocity?.y ?? 0),
      );
      if (speed > 4.5) {
        const x = (a.position.x + b.position.x) / 2;
        const y = (a.position.y + b.position.y) / 2;
        state.impacts.push({ x, y, speed, at: engine.timing.timestamp });
      }
      const labels = [a.label, b.label];
      if (labels.includes('goal') && labels.some((l) => l === 'ball' || l === 'cart-wheel')) {
        state.ballInGoal = true;
      }
    }
  });

  return state;
}

/** Step the world once by the fixed step. */
export function stepWorld(state) {
  Engine.update(state.engine, STEP);
  state.tick += 1;
}

/** All non-static bodies currently in the world. */
export function dynamicBodies(state) {
  return Composite.allBodies(state.world).filter((b) => !b.isStatic);
}

/** Count a player-placed part (a cart counts once, for its chassis). */
export function notePlaced(state) {
  state.placed += 1;
}

/** Remove every player-placed body and constraint, keeping the starter yard. */
export function clearPlayerBodies(state) {
  const { statics } = state;
  const keep = new Set([
    statics.ground,
    statics.wallLeft,
    statics.wallRight,
    statics.ceiling,
    statics.ledgeLeft,
    statics.ledgeRight,
    statics.ramp,
    statics.goal,
    ...statics.castle,
    statics.flag,
    ...statics.dominoes,
  ]);
  for (const body of Composite.allBodies(state.world)) {
    if (!keep.has(body) && !body.isStatic) Composite.remove(state.world, body);
  }
  for (const c of Composite.allConstraints(state.world)) {
    // The grab tool's mouse constraint stays: it belongs to the tool, not
    // to the player's construction, and removing it would silently break
    // grabbing until the tool is switched away and back.
    if (c.label === 'Mouse Constraint') continue;
    Composite.remove(state.world, c);
  }
  state.ballInGoal = false;
  state.bombTick = -1;
  state.placed = 0;
}

/** A body's material name, from its render record. */
export function materialOf(body) {
  return (body.render && body.render.material) || 'wood';
}

/** Material properties for a part of the given material name. */
export function materialProps(name) {
  return MATERIALS[name] || MATERIALS.wood;
}

/** Apply a radial impulse around (x, y): the bomb's push. */
export function explode(state, x, y, radius, power) {
  for (const body of dynamicBodies(state)) {
    const dx = body.position.x - x;
    const dy = body.position.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < radius && dist > 1) {
      const force = power * (1 - dist / radius) * body.mass;
      Body.applyForce(body, body.position, {
        x: (dx / dist) * force,
        y: (dy / dist) * force - force * 0.35,
      });
    }
  }
}
