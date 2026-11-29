// Tumbleworks — configuration: world size, materials, tools and challenges.
// Every number here is a design choice: materials differ in weight, grip and
// bounce so the same shape behaves differently, and the challenges are checked
// live against the simulation, never scripted. The yard is fenced by
// invisible walls (left, right, ceiling) so a hard fling never loses a part
// off the edge of the world — the ground already catches everything below.

export const WORLD = {
  width: 1280,
  height: 620,
  groundTop: 540,
  gravity: 1,
  stepMs: 1000 / 60,
  // Invisible fence: x from -80 to 1360, ceiling at y = -80.
  wallLeft: -80,
  wallRight: 1360,
  ceiling: -80,
};

// Density is mass per square pixel; friction is grip, restitution is bounce.
export const MATERIALS = {
  wood: {
    label: 'Wood', color: '#b5773a', dark: '#8a5424', light: '#d99a55',
    density: 0.0012, friction: 0.6, frictionStatic: 0.8, restitution: 0.15,
  },
  steel: {
    label: 'Steel', color: '#8d9aa5', dark: '#5d6b76', light: '#c3d0da',
    density: 0.004, friction: 0.35, frictionStatic: 0.5, restitution: 0.1,
  },
  rubber: {
    label: 'Rubber', color: '#d94f3d', dark: '#a83226', light: '#f0836f',
    density: 0.001, friction: 0.9, frictionStatic: 1.0, restitution: 0.75,
  },
  glass: {
    label: 'Glass', color: '#9fd8e8', dark: '#6fb3c6', light: '#d6f2fa',
    density: 0.0008, friction: 0.2, frictionStatic: 0.3, restitution: 0.3,
  },
};

export const PART_TOOLS = [
  { id: 'beam', label: 'Beam', kind: 'beam', hint: 'Drag to draw a plank (hold Shift to snap to 15°)' },
  { id: 'box', label: 'Box', kind: 'box', hint: 'Click to drop a box' },
  { id: 'ball', label: 'Ball', kind: 'ball', hint: 'Click to drop a ball' },
  { id: 'wheel', label: 'Wheel', kind: 'wheel', hint: 'Click to drop a wheel' },
  { id: 'triangle', label: 'Wedge', kind: 'triangle', hint: 'Click to drop a wedge' },
  { id: 'cart', label: 'Cart', kind: 'cart', hint: 'Click to drop a little cart' },
  { id: 'pin', label: 'Pin', kind: 'pin', hint: 'Click to anchor a static block' },
];

export const EVENT_TOOLS = [
  { id: 'wreck', label: 'Wrecking ball', hint: 'A heavy ball swings in from above' },
  { id: 'quake', label: 'Quake', hint: 'Shake the whole yard for two seconds' },
  { id: 'wind', label: 'Wind gust', hint: 'A strong gust blows for three seconds' },
  { id: 'flip', label: 'Flip gravity', hint: 'Gravity points up for four seconds' },
  { id: 'bomb', label: 'Bomb', hint: 'Click anywhere to set one off' },
];

export const CHALLENGES = [
  { id: 'tower', title: 'High Rise', hint: 'Stack parts 400px high and hold them still', points: 100 },
  { id: 'bridge', title: 'Bridge the Gap', hint: 'Get a cart from the left ledge to the right one', points: 100 },
  { id: 'bullseye', title: 'Bullseye', hint: 'Drop a ball through the glowing ring', points: 100 },
  { id: 'domino', title: 'Domino Run', hint: 'Topple all five dominoes', points: 100 },
  { id: 'air', title: 'Big Air', hint: 'Launch a cart high and fast through the air', points: 100 },
  { id: 'demolition', title: 'Demolition', hint: 'Knock the castle flag down', points: 100 },
  { id: 'chain', title: 'Chain Reaction', hint: 'One bomb sends four or more bodies flying', points: 100 },
];

// Beams snap to this angle step while Shift is held.
export const BEAM_SNAP_DEGREES = 15;

export const PALETTE = {
  skyTop: '#ffe9b8',
  skyMid: '#cfe8f2',
  skyBottom: '#a8d3e8',
  sun: '#ffd94d',
  hillFar: '#b7d9a8',
  hillNear: '#8fbf7f',
  grass: '#6fae4e',
  dirt: '#8a6a45',
  dirtDark: '#6e5233',
  cloud: 'rgba(255,255,255,0.85)',
  stone: '#b9b3a4',
  stoneDark: '#8f887a',
};
