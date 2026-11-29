// Tumbleworks — tools: placing parts, grabbing bodies, erasing, driving the
// newest cart, and the chaos events (wrecking ball, quake, wind, gravity
// flip, bomb).
//
// Placement uses the same factories the staged screenshots use, so a shot is
// a real game. Dragging works through a Matter MouseConstraint that is only
// attached while the grab tool is active, so a drag with a part tool draws
// the part instead of shoving a body. The grabbed body is tracked (so the
// renderer can highlight it and draw its tether), and detaching the grab
// releases the constraint's body so it never snaps back on the next grab.
// Hold Shift while drawing a beam to snap it to the 15° grid. The newest
// cart answers to the drive keys: A/D or the arrow keys push its chassis
// every fixed step, so a bridge can be crossed under power instead of by
// a lucky launch.

import { DRIVE_FORCE, DRIVE_MAX_SPEED, WORLD } from './config.js';
import { dynamicBodies, explode, notePlaced } from './engine.js';
import {
  makeBeam, makeSnappedBeam, makeBox, makeBall, makeWheel, makeTriangle, makePin, makeCart,
  makeWreckingBall,
} from './parts.js';

const { Bodies, Body, Composite, Mouse, MouseConstraint, Query } = window.Matter;

const PART_SIZE = { box: 46, ball: 24, wheel: 26, triangle: 30, cart: 0, pin: 42 };

export class ToolController {
  constructor(state, canvas, hooks) {
    this.state = state;
    this.canvas = canvas;
    this.hooks = hooks; // { onPlace(), onEvent(name), onBomb(x, y), onSnap() }
    this.tool = 'grab';
    this.material = 'wood';
    this.angle = 0;
    this.dragStart = null;
    this.dragSnapped = false;
    this.ghost = null;
    this.grabbed = null;
    this.driven = null; // the newest cart: { chassis, wheels }
    this.drive = 0; // -1 left, 0 coast, 1 right; set by the key handler
    this.mouse = Mouse.create(canvas);
    // The canvas is drawn at its own pixel size, so the mouse maps 1:1.
    // (Setting pixelRatio to the device ratio is the classic trap: the
    // constraint then grabs a body half a stage away.)
    this.mouse.pixelRatio = 1;
    this.mouseConstraint = MouseConstraint.create(state.engine, {
      mouse: this.mouse,
      constraint: { stiffness: 0.2, render: { visible: false } },
    });
    this.attachGrab();
  }

  setTool(id) {
    this.tool = id;
    this.dragStart = null;
    this.dragSnapped = false;
    this.ghost = null;
    this.grabbed = null;
    if (id === 'grab') this.attachGrab();
    else this.detachGrab();
  }

  setMaterial(name) {
    this.material = name;
  }

  /** Point the drive at a cart built outside placePart (staged shots). */
  setDriven(cart) {
    this.driven = cart ? { chassis: cart.chassis, wheels: cart.wheels } : null;
  }

  attachGrab() {
    if (!this.mouseConstraint) return;
    Composite.add(this.state.world, this.mouseConstraint);
  }

  detachGrab() {
    if (!this.mouseConstraint) return;
    // Release whatever the constraint was holding, or the body snaps back
    // to the old drag point the next time the grab tool attaches.
    this.mouseConstraint.constraint.bodyB = null;
    Composite.remove(this.state.world, this.mouseConstraint);
  }

  rotateGhost() {
    this.angle = (this.angle + Math.PI / 12) % (Math.PI * 2);
  }

  pointerPos(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (event.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  /** The topmost dynamic body under a point, or null. */
  bodyAt(x, y) {
    const hits = Query.point(dynamicBodies(this.state), { x, y });
    return hits.length ? hits[hits.length - 1] : null;
  }

  onPointerDown(event) {
    const pos = this.pointerPos(event);
    if (this.tool === 'bomb') {
      this.hooks.onBomb(pos.x, pos.y);
      return;
    }
    if (this.tool === 'erase') {
      this.eraseAt(pos.x, pos.y);
      return;
    }
    if (this.tool === 'grab') {
      // Remember what the drag picked up; the mouse constraint does the
      // moving, this is only so the renderer can highlight it.
      this.grabbed = this.bodyAt(pos.x, pos.y);
      return;
    }
    if (this.tool === 'beam') {
      this.dragStart = pos;
      this.dragSnapped = Boolean(event.shiftKey);
      this.ghost = { kind: 'beam', x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y };
      return;
    }
    this.placePart(this.tool, pos.x, pos.y);
  }

  onPointerMove(event) {
    const pos = this.pointerPos(event);
    if (this.dragStart && this.tool === 'beam') {
      this.dragSnapped = Boolean(event.shiftKey);
      this.ghost = {
        kind: 'beam', x1: this.dragStart.x, y1: this.dragStart.y, x2: pos.x, y2: pos.y,
        snapped: this.dragSnapped,
      };
      return;
    }
    if (this.tool !== 'grab' && this.tool !== 'erase' && this.tool !== 'bomb') {
      this.ghost = { kind: this.tool, x: pos.x, y: pos.y, angle: this.angle };
    } else {
      this.ghost = null;
    }
  }

  onPointerUp(event) {
    if (this.dragStart && this.tool === 'beam') {
      const pos = this.pointerPos(event);
      const len = Math.hypot(pos.x - this.dragStart.x, pos.y - this.dragStart.y);
      if (len >= 24) {
        const beam = this.dragSnapped
          ? makeSnappedBeam(this.dragStart.x, this.dragStart.y, pos.x, pos.y, this.material)
          : makeBeam(this.dragStart.x, this.dragStart.y, pos.x, pos.y, this.material);
        Composite.add(this.state.world, beam);
        notePlaced(this.state);
        this.hooks.onPlace(beam);
        if (this.dragSnapped) this.hooks.onSnap();
      }
    }
    this.dragStart = null;
    this.dragSnapped = false;
    this.ghost = null;
    this.grabbed = null;
  }

  placePart(kind, x, y) {
    const { world } = this.state;
    let body = null;
    if (kind === 'box') body = makeBox(x, y - 24, PART_SIZE.box, this.material);
    else if (kind === 'ball') body = makeBall(x, y - 24, PART_SIZE.ball, this.material);
    else if (kind === 'wheel') body = makeWheel(x, y - 26, PART_SIZE.wheel, this.material);
    else if (kind === 'triangle') body = makeTriangle(x, y - 30, PART_SIZE.triangle, this.material);
    else if (kind === 'pin') body = makePin(x, y);
    else if (kind === 'cart') {
      const cart = makeCart(x, y - 30, this.material);
      Composite.add(world, cart.bodies);
      Composite.add(world, cart.constraints);
      this.driven = { chassis: cart.chassis, wheels: cart.wheels };
      notePlaced(this.state);
      this.hooks.onPlace(cart.bodies[0]);
      return;
    }
    if (!body) return;
    if (this.angle !== 0) Body.setAngle(body, this.angle);
    Composite.add(world, body);
    notePlaced(this.state);
    this.hooks.onPlace(body);
  }

  eraseAt(x, y) {
    let best = null;
    let bestDist = 34;
    for (const body of dynamicBodies(this.state)) {
      const d = Math.hypot(body.position.x - x, body.position.y - y);
      if (d < bestDist) {
        best = body;
        bestDist = d;
      }
    }
    if (best) {
      // Remove the whole cart when one of its parts is erased.
      const cart = dynamicBodies(this.state).filter(
        (b) => b.label === 'cart' || b.label === 'cart-wheel',
      );
      if (best.label === 'cart' || best.label === 'cart-wheel') {
        for (const part of cart) Composite.remove(this.state.world, part);
        // Every cart in the yard is gone, so there is nothing left to drive.
        this.driven = null;
      } else {
        Composite.remove(this.state.world, best);
      }
      this.hooks.onPlace(null);
    }
  }

  // ---- chaos events ----

  wreckingBall(fx) {
    const { ball, chain } = makeWreckingBall(640, 24);
    Composite.add(this.state.world, ball);
    Composite.add(this.state.world, chain);
    Body.setVelocity(ball, { x: -7, y: 0 });
    fx.wreck = { ball, chain, until: performance.now() + 25000 };
    this.hooks.onEvent('wreck');
  }

  quake(fx) {
    fx.quakeUntil = performance.now() + 2000;
    fx.shake = 14;
    this.hooks.onEvent('quake');
  }

  wind(fx) {
    fx.windUntil = performance.now() + 3000;
    this.hooks.onEvent('wind');
  }

  gravityFlip(fx) {
    this.state.engine.gravity.y = -1;
    fx.flipUntil = performance.now() + 4000;
    this.hooks.onEvent('flip');
  }

  /** Push the driven cart's wheels while a drive key is held. The push
   * goes to the wheels, not the chassis: a chassis push tips the cart
   * over, a wheel push rolls it. Capped so the cart never runs away. */
  applyDrive() {
    if (!this.drive || !this.driven) return;
    const { chassis, wheels } = this.driven;
    if (!chassis || chassis.isStatic || !wheels) return;
    if (chassis.velocity.x * this.drive >= DRIVE_MAX_SPEED) return;
    for (const wheel of wheels) {
      Body.applyForce(wheel, wheel.position, {
        x: this.drive * DRIVE_FORCE * wheel.mass,
        y: 0,
      });
    }
  }

  /** Per-tick forces for the running events. Call once per fixed step. */
  applyFx(fx, now) {
    const { engine } = this.state;
    this.applyDrive();
    if (fx.quakeUntil && now < fx.quakeUntil) {
      for (const body of dynamicBodies(this.state)) {
        Body.applyForce(body, body.position, {
          x: (Math.random() - 0.5) * 0.0006 * body.mass,
          y: -0.0002 * body.mass,
        });
      }
      fx.shake = Math.max(fx.shake, 8);
    }
    if (fx.windUntil && now < fx.windUntil) {
      for (const body of dynamicBodies(this.state)) {
        Body.applyForce(body, body.position, { x: 0.00035 * body.mass, y: 0 });
      }
    }
    if (fx.flipUntil && now >= fx.flipUntil) {
      engine.gravity.y = WORLD.gravity;
      fx.flipUntil = 0;
    }
    if (fx.wreck && now >= fx.wreck.until) {
      Composite.remove(this.state.world, fx.wreck.ball);
      Composite.remove(this.state.world, fx.wreck.chain);
      fx.wreck = null;
    }
  }
}

/** The bomb: a radial blast plus its sound and particles, via hooks. */
export function detonate(state, fx, x, y) {
  explode(state, x, y, 280, 0.045);
  state.bombTick = state.tick;
  fx.shake = 16;
  fx.bombAt = { x, y, at: performance.now() };
}
