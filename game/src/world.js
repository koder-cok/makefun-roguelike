// world.js — nine connected regions of one mountain pass, generated from the seed.
// West gate of region n+1 is the east gate of region n, so the pass is one road.
import { REGIONS, DANGER, GEAR } from './quest.js';

export const W = 46, H = 27;
export const TILES = {
  '#': { name: 'rock wall', solid: true },
  '^': { name: 'peak', solid: true },
  '.': { name: 'trail', solid: false },
  ',': { name: 'grass', solid: false },
  'T': { name: 'pine', solid: true },
  ':': { name: 'scree', solid: false, hazard: 'scree' },
  '=': { name: 'black ice', solid: false, hazard: 'ice' },
  '~': { name: 'ford', solid: false, hazard: 'ford' },
  ' ': { name: 'dark', solid: false, hazard: 'dark' },
  '%': { name: 'cursed ground', solid: false, hazard: 'curse' },
  '*': { name: 'snowfield', solid: false, hazard: 'altitude' },
  '+': { name: 'gate', solid: false },
  'S': { name: 'shrine', solid: false },
  'O': { name: 'lair', solid: false },
  'R': { name: 'rockfall', solid: true },
};
const ENEMY_KINDS = {
  wolf:   { glyph: 'w', name: 'wolf', hp: 4, dmg: 2, speed: 1 },
  wraith: { glyph: 'W', name: 'wraith', hp: 5, dmg: 3, speed: 1 },
  bandit: { glyph: 'B', name: 'pass bandit', hp: 7, dmg: 3, speed: 1 },
  beast:  { glyph: 'M', name: 'Pass Beast', hp: 14, dmg: 4, speed: 1 },
};

function blank(fill) { return Array.from({ length: H }, () => Array(W).fill(fill)); }

export function buildRegion(rng, idx, quest) {
  const g = blank(idx >= 6 ? '*' : ',');
  // rock border with peaks, gates west/east on the middle row
  for (let x = 0; x < W; x++) { g[0][x] = g[H - 1][x] = rng.chance(0.4) ? '^' : '#'; }
  for (let y = 0; y < H; y++) { g[y][0] = g[y][W - 1] = rng.chance(0.4) ? '^' : '#'; }
  const gateY = Math.floor(H / 2);
  if (idx > 0) g[gateY][0] = '+';
  if (idx < 8) g[gateY][W - 1] = '+';
  // winding trail west->east so the road is always walkable
  let y = gateY;
  for (let x = 1; x < W - 1; x++) {
    g[y][x] = '.';
    if (rng.chance(0.35)) y = Math.max(2, Math.min(H - 3, y + rng.pick([-1, 1])));
    g[y][x] = '.';
  }
  for (const x of [1, 2, 3, W - 4, W - 3, W - 2]) g[gateY][x] = '.'; // gate approaches stay clear
  // terrain flavour by altitude
  const scatter = (ch, n, solidOk = false) => {
    for (let i = 0; i < n; i++) {
      const x = rng.int(1, W - 2), yy = rng.int(1, H - 2);
      if (g[yy][x] === ',' || g[yy][x] === '*') g[yy][x] = ch;
      else if (solidOk && g[yy][x] === '.') g[yy][x] = ch;
    }
  };
  if (idx <= 2) scatter('T', 90);
  scatter('#', 26); scatter('^', 14);
  scatter(':', idx === 1 ? 150 : 40);            // scree
  if (idx === 3) { for (let x = 18; x <= 27; x++) for (let yy = 2; yy < H - 2; yy++) if (g[yy][x] !== '.') g[yy][x] = rng.chance(0.6) ? '=' : '~'; }
  if (idx === 4) scatter(' ', 420);              // the dark
  if (idx === 5) scatter('%', 200);              // cursed flats
  if (idx >= 6) scatter('*', 200);
  // quest feature
  let feature = null;
  if (idx === quest.targetRegion) {
    const fx = rng.int(30, 40), fy = rng.int(4, H - 5);
    g[fy][fx] = quest.id === 'beast' ? 'O' : 'S';
    feature = { x: fx, y: fy };
  } else if (idx === 6) { g[4][38] = 'S'; feature = { x: 38, y: 4 }; }
  // enemies: more and meaner as you climb
  const enemies = [];
  const kinds = idx === 2 ? ['wolf', 'wolf', 'wolf'] : idx === 4 ? ['wraith', 'wraith']
    : idx >= 7 ? ['wolf', 'bandit'] : idx >= 3 ? ['wolf', 'bandit'] : ['wolf'];
  for (const kind of kinds) {
    const x = rng.int(10, W - 6), yy = rng.int(3, H - 4);
    if (!TILES[g[yy][x]]?.solid) enemies.push({ kind, ...ENEMY_KINDS[kind], x, y: yy, maxHp: ENEMY_KINDS[kind].hp, intent: null });
  }
  if (quest.id === 'beast' && idx === quest.targetRegion && feature) {
    enemies.push({ kind: 'beast', ...ENEMY_KINDS.beast, x: feature.x - 1, y: feature.y, maxHp: 14, intent: null });
  }
  return { idx, name: REGIONS[idx], grid: g, gateY, enemies, items: [], feature, danger: DANGER[idx], changed: false };
}

export function buildWorld(rng, quest) {
  const regions = REGIONS.map((_, i) => buildRegion(rng, i, quest));
  // One of each gear, placed before the danger it answers where possible.
  const spots = { rope: 0, bell: 1, crampons: 2, lantern: 3, salt: 4, flask: 5 };
  for (const [gear, regionIdx] of Object.entries(spots)) {
    const r = regions[regionIdx];
    for (let tries = 0; tries < 200; tries++) {
      const x = rng.int(4, W - 5), y = rng.int(3, H - 4);
      if (!TILES[r.grid[y][x]]?.solid && r.grid[y][x] !== ' ') {
        r.items.push({ gear, x, y, glyph: GEAR[gear].glyph });
        break;
      }
    }
  }
  return regions;
}

// The pass CHANGES once the quest is done: storm, rockfall on the old trail,
// flooded ford, awakened beasts. Applied to every region west of the target.
export function changePass(regions, rng) {
  for (const r of regions) {
    if (r.changed) continue;
    r.changed = true;
    for (let i = 0; i < 46; i++) { // rockfall blocks chunks of the old trail
      const x = rng.int(3, W - 4), y = rng.int(2, H - 3);
      if (r.grid[y][x] === '.') r.grid[y][x] = 'R';
    }
    if (r.idx === 3) for (let x = 18; x <= 27; x++) for (let y = 2; y < H - 2; y++) if (r.grid[y][x] === '=') r.grid[y][x] = '~'; // ford floods
    if (r.idx >= 1 && r.idx <= 6) { // beasts wake on the way home
      const kind = r.idx === 4 ? 'wraith' : 'wolf';
      r.enemies.push({ kind, ...ENEMY_KINDS[kind], x: rng.int(8, 20), y: rng.int(4, H - 5), maxHp: ENEMY_KINDS[kind].hp, intent: null, awakened: true });
    }
  }
}
export { ENEMY_KINDS };
