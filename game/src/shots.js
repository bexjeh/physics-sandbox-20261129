// Tumbleworks — staged screenshot scenes. Each scene plays the real rules
// forward from a fresh seeded world, so the frame is what a short game
// really looks like and the same seed always gives the same frame. The carts
// in the flight and bridge scenes are marked as the driven cart, so the
// amber chevron shows in the frame and the drive reads at a glance.

import { stepWorld } from './engine.js';
import { makeBeam, makeBox, makeBall, makeCart, makeWheel } from './parts.js';

const { Body, Composite } = window.Matter;
const GROUND = 540;

function addBody(game, body) {
  Composite.add(game.state.world, body);
  return body;
}

function step(game, n) {
  for (let i = 0; i < n; i += 1) stepWorld(game.state);
}

/** A tower of alternating boxes and beams, ready to be knocked down. */
function buildTower(game, cx) {
  for (let row = 0; row < 6; row += 1) {
    const y = GROUND - 23 - row * 46;
    const off = row % 2 === 0 ? -10 : 10;
    addBody(game, makeBox(cx - 24 + off, y, 46, 'wood'));
    addBody(game, makeBox(cx + 24 + off, y, 46, 'wood'));
    if (row === 2 || row === 4) {
      addBody(game, makeBeam(cx - 60, y - 30, cx + 60, y - 30, 'steel'));
    }
  }
  addBody(game, makeBeam(cx - 70, GROUND - 6 * 46 - 40, cx + 70, GROUND - 6 * 46 - 40, 'wood'));
}

function addCart(game, x, y, material, vx = 0, vy = 0) {
  const cart = makeCart(x, y, material);
  Composite.add(game.state.world, cart.bodies);
  Composite.add(game.state.world, cart.constraints);
  if (vx || vy) Body.setVelocity(cart.bodies[0], { x: vx, y: vy });
  return cart;
}

/**
 * Set the world to the named scene and step it forward. `game` is the live
 * game object from main.js: { state, tools, fx, reset, step }.
 */
export function stageShot(name, game) {
  game.reset(7);
  if (name === 'flight') {
    // A cart launches off the ramp and hangs in the air over the gap, a
    // rubber ball bouncing beside it and a glass box tumbling below.
    const cart = addCart(game, 200, 380, 'wood', 11, -8);
    Body.setAngularVelocity(cart.bodies[0], 0.12);
    game.tools.setDriven(cart);
    addBody(game, makeBall(820, 240, 24, 'rubber'));
    addBody(game, makeBox(980, 180, 46, 'glass'));
    step(game, 40);
    return;
  }
  if (name === 'bridge') {
    // Two beams span the gap; a cart rolls across while a ball drops in.
    // The cart gets a strong launch (vx 12): a gentle roll stalls halfway
    // on wheel friction, and the challenge is a cart that makes it across.
    addBody(game, makeBeam(468, 402, 812, 402, 'wood'));
    addBody(game, makeBeam(472, 430, 808, 430, 'steel'));
    const cart = addCart(game, 330, 370, 'steel', 12, 0);
    game.tools.setDriven(cart);
    addBody(game, makeBall(700, 300, 24, 'rubber'));
    addBody(game, makeBox(980, 370, 46, 'glass'));
    step(game, 205);
    return;
  }
  if (name === 'goal') {
    // Two balls drop toward the glowing ring while the dominoes topple.
    addBody(game, makeBall(1060, 150, 24, 'rubber'));
    addBody(game, makeBall(960, 120, 24, 'glass'));
    addBody(game, makeBox(900, 500, 46, 'wood'));
    addBody(game, makeBox(900, 454, 46, 'steel'));
    addBody(game, makeWheel(760, 510, 26, 'rubber'));
    const first = game.state.statics.dominoes[0];
    Body.setAngle(first, 0.6);
    Body.setVelocity(first, { x: 6, y: 0 });
    step(game, 62);
    return;
  }
  // cover: a tower mid-collapse under the wrecking ball.
  buildTower(game, 640);
  addCart(game, 300, 370, 'wood', 5, 0);
  addBody(game, makeBall(980, 180, 24, 'rubber'));
  game.tools.wreckingBall(game.fx);
  step(game, 108);
}
