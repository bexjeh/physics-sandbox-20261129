// Tumbleworks — challenges: eight goals checked live against the simulation.
// Nothing here is scripted: each one reads body positions, angles and speeds
// every tick, and fires once when its condition holds. The Juggler is the
// loosest of them — it only asks that three of your parts be in the air at
// once, so a handful of dropped balls and a bounce is enough.

import { dynamicBodies, isPlayerBody } from './engine.js';

const TOWER_HEIGHT_Y = 240; // a part centre this high is 400px above the ground
const TOWER_STILL_TICKS = 60;
const BRIDGE_X = 790; // past the gap, on the right ledge
const AIR_Y = 320;
const AIR_SPEED = 8;
const CHAIN_WINDOW_TICKS = 60; // a bomb's blast counts for one second
const CHAIN_MIN_FLYING = 4;
const CHAIN_MIN_SPEED = 6;
const JUGGLE_AIR_Y = 500; // below the ground line minus a margin
const JUGGLE_MIN_SPEED = 1;
const JUGGLE_MIN_PARTS = 3;
const JUGGLE_HOLD_TICKS = 20;

/** Fresh per-run challenge progress. */
export function createChallengeState() {
  return {
    done: new Set(),
    towerStill: 0,
    juggleHeld: 0,
  };
}

function playerBodies(state) {
  return dynamicBodies(state).filter(isPlayerBody);
}

function cartBodies(state) {
  return dynamicBodies(state).filter((b) => b.label === 'cart' || b.label === 'cart-wheel');
}

/**
 * Check every challenge once per tick. Returns the ids completed on this
 * tick (each challenge fires once).
 */
export function checkChallenges(state, progress) {
  const newly = [];
  const done = progress.done;
  const { statics } = state;

  // High Rise: a player part high up and nearly still for a second.
  if (!done.has('tower')) {
    const high = playerBodies(state).some(
      (b) => b.position.y <= TOWER_HEIGHT_Y && Math.hypot(b.velocity.x, b.velocity.y) < 0.6,
    );
    progress.towerStill = high ? progress.towerStill + 1 : 0;
    if (progress.towerStill >= TOWER_STILL_TICKS) {
      done.add('tower');
      newly.push('tower');
    }
  }

  // Bridge the Gap: a cart reaches the right ledge.
  if (!done.has('bridge')) {
    const crossed = cartBodies(state).some(
      (b) => b.position.x > BRIDGE_X && b.position.y < 560,
    );
    if (crossed) {
      done.add('bridge');
      newly.push('bridge');
    }
  }

  // Bullseye: a ball passed through the goal sensor.
  if (!done.has('bullseye') && state.ballInGoal) {
    done.add('bullseye');
    newly.push('bullseye');
  }

  // Domino Run: every domino tipped over.
  if (!done.has('domino')) {
    const tipped = statics.dominoes.every((d) => Math.abs(d.angle) > 0.5);
    if (tipped) {
      done.add('domino');
      newly.push('domino');
    }
  }

  // Big Air: a cart flying high and fast.
  if (!done.has('air')) {
    const flying = cartBodies(state).some(
      (b) => b.position.y < AIR_Y && Math.hypot(b.velocity.x, b.velocity.y) > AIR_SPEED,
    );
    if (flying) {
      done.add('air');
      newly.push('air');
    }
  }

  // Demolition: the castle flag knocked far from its perch.
  if (!done.has('demolition')) {
    const flag = statics.flag;
    const moved = Math.hypot(
      flag.position.x - statics.flagStart.x,
      flag.position.y - statics.flagStart.y,
    );
    if (moved > 120) {
      done.add('demolition');
      newly.push('demolition');
    }
  }

  // Chain Reaction: one bomb sends four or more bodies flying at once.
  if (!done.has('chain') && state.bombTick >= 0 && state.tick - state.bombTick <= CHAIN_WINDOW_TICKS) {
    const flying = dynamicBodies(state).filter(
      (b) => Math.hypot(b.velocity.x, b.velocity.y) > CHAIN_MIN_SPEED,
    ).length;
    if (flying >= CHAIN_MIN_FLYING) {
      done.add('chain');
      newly.push('chain');
    }
  }

  // Juggler: three of your parts in the air at once, held briefly.
  if (!done.has('juggle')) {
    const airborne = playerBodies(state).filter(
      (b) => b.position.y < JUGGLE_AIR_Y && Math.hypot(b.velocity.x, b.velocity.y) > JUGGLE_MIN_SPEED,
    ).length;
    progress.juggleHeld = airborne >= JUGGLE_MIN_PARTS ? progress.juggleHeld + 1 : 0;
    if (progress.juggleHeld >= JUGGLE_HOLD_TICKS) {
      done.add('juggle');
      newly.push('juggle');
    }
  }

  return newly;
}

export function scoreOf(progress) {
  return progress.done.size * 100;
}
