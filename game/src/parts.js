// Tumbleworks — part factories. Every part is a Matter.js body (or a small
// composite for the cart) with a material that sets its weight, grip and
// bounce. Player-placed parts carry plugin.player so the challenges can tell
// them apart from the starter yard. Beams snap to 15° steps while Shift is
// held, so straight bridges and towers are one drag away. A cart also hands
// back its chassis and wheels by name, because the drive pushes the chassis
// and the renderer points at the cart the player is driving.

import { BEAM_SNAP_DEGREES } from './config.js';
import { materialProps } from './engine.js';

const { Bodies, Body, Composite, Constraint } = window.Matter;

/** Snap an angle in radians to the nearest BEAM_SNAP_DEGREES step. */
export function snapAngle(angle) {
  const step = (BEAM_SNAP_DEGREES * Math.PI) / 180;
  return Math.round(angle / step) * step;
}

function tag(body, label, material) {
  body.label = label;
  body.render = { material };
  body.plugin = body.plugin || {};
  body.plugin.player = true;
  return body;
}

function props(material, extra) {
  const m = materialProps(material);
  return {
    density: m.density,
    friction: m.friction,
    frictionStatic: m.frictionStatic,
    restitution: m.restitution,
    ...extra,
  };
}

/** A plank from (x1, y1) to (x2, y2): length is the drag, thickness 18. */
export function makeBeam(x1, y1, x2, y2, material) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(30, Math.min(420, Math.hypot(dx, dy)));
  const angle = Math.atan2(dy, dx);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const beam = Bodies.rectangle(cx, cy, len, 18, props(material, { angle }));
  return tag(beam, 'beam', material);
}

/** A beam whose angle is snapped to the 15° grid, keeping the drag length. */
export function makeSnappedBeam(x1, y1, x2, y2, material) {
  const len = Math.max(30, Math.min(420, Math.hypot(x2 - x1, y2 - y1)));
  const angle = snapAngle(Math.atan2(y2 - y1, x2 - x1));
  const cx = x1 + (Math.cos(angle) * len) / 2;
  const cy = y1 + (Math.sin(angle) * len) / 2;
  const beam = Bodies.rectangle(cx, cy, len, 18, props(material, { angle }));
  return tag(beam, 'beam', material);
}

export function makeBox(x, y, size, material) {
  const box = Bodies.rectangle(x, y, size, size, props(material, {}));
  return tag(box, 'box', material);
}

export function makeBall(x, y, radius, material) {
  const ball = Bodies.circle(x, y, radius, props(material, {}));
  return tag(ball, 'ball', material);
}

export function makeWheel(x, y, radius, material) {
  const wheel = Bodies.circle(x, y, radius, props(material, {
    friction: 0.95, frictionStatic: 1.0, restitution: 0.3, frictionAir: 0.01,
  }));
  return tag(wheel, 'wheel', material);
}

export function makeTriangle(x, y, size, material) {
  const tri = Bodies.polygon(x, y, 3, size, props(material, {}));
  return tag(tri, 'wedge', material);
}

/** A static anchor block: it never moves, so beams can lean on it. */
export function makePin(x, y) {
  const pin = Bodies.rectangle(x, y, 42, 42, {
    isStatic: true, friction: 0.9, render: { material: 'stone' },
  });
  pin.label = 'pin';
  pin.plugin = { player: true };
  return pin;
}

/**
 * A little cart: a chassis on two wheels, held by stiff axle constraints.
 * Returns the bodies and constraints to add to the world, plus the chassis
 * and wheels by name. The wheels carry a touch of air friction so the cart
 * rolls straight instead of wobbling, and the axles are rigid (stiffness 1)
 * so a launch does not stall the cart halfway across a bridge.
 */
export function makeCart(x, y, material) {
  const chassis = Bodies.rectangle(x, y, 96, 26, props(material, { frictionAir: 0.008 }));
  tag(chassis, 'cart', material);
  const wheelL = Bodies.circle(x - 30, y + 18, 17, props('rubber', {
    friction: 0.95, frictionStatic: 1.0, restitution: 0.3, frictionAir: 0.01,
  }));
  tag(wheelL, 'cart-wheel', 'rubber');
  const wheelR = Bodies.circle(x + 30, y + 18, 17, props('rubber', {
    friction: 0.95, frictionStatic: 1.0, restitution: 0.3, frictionAir: 0.01,
  }));
  tag(wheelR, 'cart-wheel', 'rubber');
  const axleL = Constraint.create({
    bodyA: chassis, pointA: { x: -30, y: 10 },
    bodyB: wheelL, pointB: { x: 0, y: 0 },
    stiffness: 1, length: 0,
  });
  const axleR = Constraint.create({
    bodyA: chassis, pointA: { x: 30, y: 10 },
    bodyB: wheelR, pointB: { x: 0, y: 0 },
    stiffness: 1, length: 0,
  });
  return {
    bodies: [chassis, wheelL, wheelR],
    constraints: [axleL, axleR],
    chassis,
    wheels: [wheelL, wheelR],
  };
}

/**
 * A wrecking ball on a chain from (anchorX, anchorY). Returns the ball and
 * the chain constraint; the caller adds both and swings the ball.
 */
export function makeWreckingBall(anchorX, anchorY) {
  // Chain 320: the swing's bottom (anchorY + 320) stays above the ledges,
  // so the ball reaches the tower instead of landing on a ledge and stopping.
  const ball = Bodies.circle(anchorX + 245, anchorY + 205, 34, {
    density: 0.008, friction: 0.4, frictionStatic: 0.6, restitution: 0.2,
    render: { material: 'steel' },
  });
  ball.label = 'wreck';
  const chain = Constraint.create({
    pointA: { x: anchorX, y: anchorY },
    bodyB: ball, pointB: { x: 0, y: 0 },
    stiffness: 1, length: 320,
  });
  return { ball, chain };
}
