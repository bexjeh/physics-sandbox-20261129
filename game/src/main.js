// Tumbleworks — boot, game loop, toolbar and HUD wiring.
//
// The game fills the window; the toolbar, challenge card and score float on
// top as DOM, so every screenshot shows the game, its toolbar and its score.
// ?shot=cover|flight|bridge|goal stages one deterministic scene instead of
// starting the live loop, for the screenshots. Space pauses the simulation;
// A/D or the arrow keys drive the newest cart while held. The debug handle
// window.__tw lets a headless playtest read the world.

import { CHALLENGES, EVENT_TOOLS, MATERIALS, PART_TOOLS, WORLD } from './config.js';
import { createWorld, stepWorld, clearPlayerBodies, STEP } from './engine.js';
import { ToolController, detonate } from './tools.js';
import { createChallengeState, checkChallenges, scoreOf } from './challenges.js';
import { Particles, drawFrame } from './render.js';
import { Sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const scoreEl = document.getElementById('score');
const partsEl = document.getElementById('parts-count');
const starsEl = document.getElementById('stars');
const toastsEl = document.getElementById('toasts');
const challengeListEl = document.getElementById('challenge-list');

const sfx = new Sfx();
// Keys held down right now, by code: the drive reads this every step.
const keysDown = new Set();

function freshFx() {
  return { shake: 0, windUntil: 0, flipUntil: 0, quakeUntil: 0, wreck: null, bombAt: null };
}

const game = {
  state: null,
  tools: null,
  fx: freshFx(),
  particles: new Particles(),
  progress: createChallengeState(),
  score: 0,
  paused: false,
  shotMode: Boolean(shotName),

  reset(nextSeed) {
    this.state = createWorld(nextSeed);
    this.tools = new ToolController(this.state, canvas, {
      onPlace: (body) => {
        if (body) {
          sfx.pop();
          this.particles.burst(body.position.x, body.position.y, 6, '#ffffff', 60);
        } else {
          sfx.click();
        }
        this.updateHud();
      },
      onEvent: () => sfx.click(),
      onSnap: () => sfx.snap(),
      onBomb: (x, y) => {
        detonate(this.state, this.fx, x, y);
        sfx.boom();
        this.particles.burst(x, y, 46, '#ffb020', 380);
        this.particles.burst(x, y, 24, '#ff5a2a', 260);
      },
    });
    this.tools.setTool('grab');
    this.fx = freshFx();
    this.particles = new Particles();
    this.progress = createChallengeState();
    this.score = 0;
    this.paused = false;
    this.updateHud();
  },

  step(n) {
    for (let i = 0; i < n; i += 1) stepWorld(this.state);
  },

  render(time) {
    drawFrame(ctx, this.state, {
      particles: this.particles,
      ghost: this.tools.ghost,
      grabbed: this.tools.grabbed,
      driven: this.tools.driven,
      mouse: this.tools.mouse ? { x: this.tools.mouse.position.x, y: this.tools.mouse.position.y } : null,
      fx: this.fx,
      time,
      paused: this.paused,
    });
  },

  updateHud() {
    scoreEl.textContent = `Score ${this.score}`;
    partsEl.textContent = `Parts ${this.state.placed}`;
    const done = this.progress.done.size;
    starsEl.textContent = '★'.repeat(done) + '☆'.repeat(CHALLENGES.length - done);
    for (const row of challengeListEl.children) {
      const doneNow = this.progress.done.has(row.dataset.id);
      row.classList.toggle('done', doneNow);
      row.querySelector('.mark').textContent = doneNow ? '✓' : '○';
    }
  },

  toast(text) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = text;
    toastsEl.appendChild(div);
    setTimeout(() => div.remove(), 3600);
  },

  togglePause() {
    this.paused = !this.paused;
    document.getElementById('btn-pause').textContent = this.paused ? '▶ Resume' : '⏸ Pause';
    return this.paused;
  },

  /** -1, 0 or 1 from the drive keys held down right now. */
  driveDirection() {
    const left = keysDown.has('KeyA') || keysDown.has('ArrowLeft');
    const right = keysDown.has('KeyD') || keysDown.has('ArrowRight');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  },
};

// Debug handle for headless playtests: read bodies, score and tool state.
window.__tw = game;

function buildToolbar() {
  const partsEl = document.getElementById('parts');
  const grabBtn = document.createElement('button');
  grabBtn.className = 'tool active';
  grabBtn.textContent = '✋ Grab';
  grabBtn.title = 'Drag bodies around (G)';
  grabBtn.onclick = () => selectTool('grab', grabBtn);
  partsEl.appendChild(grabBtn);

  for (const tool of PART_TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.textContent = tool.label;
    btn.title = tool.hint;
    btn.onclick = () => selectTool(tool.id, btn);
    partsEl.appendChild(btn);
  }

  const eraseBtn = document.createElement('button');
  eraseBtn.className = 'tool';
  eraseBtn.textContent = '⌫ Erase';
  eraseBtn.title = 'Click a body to remove it (E)';
  eraseBtn.onclick = () => selectTool('erase', eraseBtn);
  partsEl.appendChild(eraseBtn);

  const matsEl = document.getElementById('materials');
  for (const [name, mat] of Object.entries(MATERIALS)) {
    const btn = document.createElement('button');
    btn.className = 'mat' + (name === 'wood' ? ' active' : '');
    btn.innerHTML = `<span class="swatch" style="background:${mat.color}"></span>${mat.label}`;
    btn.onclick = () => {
      game.tools.setMaterial(name);
      for (const b of matsEl.children) b.classList.remove('active');
      btn.classList.add('active');
      sfx.click();
    };
    matsEl.appendChild(btn);
  }

  const eventsEl = document.getElementById('events');
  for (const event of EVENT_TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'event';
    btn.textContent = event.label;
    btn.title = event.hint;
    btn.onclick = () => fireEvent(event.id);
    eventsEl.appendChild(btn);
  }

  document.getElementById('btn-sound').onclick = () => {
    const muted = sfx.toggleMute();
    document.getElementById('btn-sound').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  };
  document.getElementById('btn-pause').onclick = () => {
    game.togglePause();
    sfx.click();
  };
  document.getElementById('btn-reset').onclick = () => {
    game.reset(seed);
    game.toast('Fresh yard — build something new');
  };
  document.getElementById('btn-clear').onclick = () => {
    clearPlayerBodies(game.state);
    game.tools.driven = null;
    game.updateHud();
    game.toast('Player parts cleared');
  };
}

function selectTool(id, btn) {
  game.tools.setTool(id);
  for (const b of document.getElementById('parts').children) b.classList.remove('active');
  btn.classList.add('active');
  sfx.click();
}

function fireEvent(id) {
  if (id === 'bomb') {
    game.tools.setTool('bomb');
    for (const b of document.getElementById('parts').children) b.classList.remove('active');
    game.toast('Bomb armed — click anywhere to set it off');
    return;
  }
  if (id === 'wreck') game.tools.wreckingBall(game.fx);
  else if (id === 'quake') game.tools.quake(game.fx);
  else if (id === 'wind') {
    game.tools.wind(game.fx);
    sfx.whoosh();
  } else if (id === 'flip') game.tools.gravityFlip(game.fx);
  sfx.click();
}

function buildChallengeList() {
  for (const c of CHALLENGES) {
    const row = document.createElement('div');
    row.className = 'challenge';
    row.dataset.id = c.id;
    row.innerHTML = `<span class="mark">○</span><span><b>${c.title}</b><i>${c.hint}</i></span><span class="pts">+${c.points}</span>`;
    challengeListEl.appendChild(row);
  }
}

function clearYard() {
  clearPlayerBodies(game.state);
  game.tools.driven = null;
  game.updateHud();
  game.toast('Player parts cleared');
}

function bindInput() {
  canvas.addEventListener('pointerdown', (e) => {
    sfx.ensure();
    game.tools.onPointerDown(e);
  });
  canvas.addEventListener('pointermove', (e) => game.tools.onPointerMove(e));
  canvas.addEventListener('pointerup', (e) => game.tools.onPointerUp(e));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    keysDown.add(e.code);
    if (e.key === 'r' || e.key === 'R') game.tools.rotateGhost();
    else if (e.key === 'g' || e.key === 'G') selectTool('grab', document.querySelector('#parts .tool'));
    else if (e.key === 'e' || e.key === 'E') selectTool('erase', document.querySelectorAll('#parts .tool')[PART_TOOLS.length + 1]);
    else if (e.key === 'b' || e.key === 'B') fireEvent('bomb');
    else if (e.key === 'q' || e.key === 'Q') fireEvent('quake');
    else if (e.key === 'w' || e.key === 'W') fireEvent('wind');
    else if (e.key === 'f' || e.key === 'F') fireEvent('flip');
    else if (e.key === 'v' || e.key === 'V') fireEvent('wreck');
    else if (e.key === 'c' || e.key === 'C') clearYard();
    else if (e.key === 'm' || e.key === 'M') document.getElementById('btn-sound').click();
    else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      game.togglePause();
    } else if (/^[1-7]$/.test(e.key)) {
      const tool = PART_TOOLS[Number(e.key) - 1];
      if (tool) selectTool(tool.id, document.querySelectorAll('#parts .tool')[Number(e.key)]);
    }
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('blur', () => keysDown.clear());
}

let lastNow = 0;
let accumulator = 0;
let lastThudAt = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(100, now - (lastNow || now));
  lastNow = now;
  if (game.paused) {
    // Frozen world, live frame: the pause badge still draws.
    game.render(now);
    return;
  }
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 4) {
    game.tools.drive = game.driveDirection();
    game.tools.applyFx(game.fx, now);
    stepWorld(game.state);
    const newly = checkChallenges(game.state, game.progress);
    for (const id of newly) {
      const c = CHALLENGES.find((x) => x.id === id);
      game.score += c.points;
      game.toast(`★ ${c.title} complete! +${c.points}`);
      sfx.chime();
      game.particles.burst(640 + Math.random() * 200 - 100, 200, 40, '#ffd94d', 300);
      game.updateHud();
    }
    accumulator -= STEP;
    steps += 1;
  }
  // Drain impact notes into particles and thuds.
  const impacts = game.state.impacts.splice(0);
  for (const hit of impacts) {
    game.particles.burst(hit.x, hit.y, Math.min(12, Math.round(hit.speed)), '#d8c9a8', hit.speed * 10);
    if (now - lastThudAt > 90) {
      sfx.thud(hit.speed);
      lastThudAt = now;
    }
  }
  game.particles.update(dt);
  game.fx.shake *= 0.88;
  game.render(now);
}

// ---- boot ----
buildToolbar();
buildChallengeList();
bindInput();
game.reset(seed);

if (game.shotMode) {
  // Staged screenshot: run the scene forward, draw one frame, stop.
  stageShot(shotName, game);
  game.render(performance.now());
  document.title = 'shot-ready';
  window.__shotReady = true;
} else {
  requestAnimationFrame(loop);
}
