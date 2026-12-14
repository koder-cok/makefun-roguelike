// input.js — keyboard (arrows/WASD/vi-keys, 1-4, g, ?, r, n) and mouse.
import { move, choose, pickup } from './combat.js';

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: null, // n is new-seed, handled below
};
export function bindInput(getState, restart, redraw) {
  addEventListener('keydown', (ev) => {
    const s = getState();
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (key === 'r') return restart(s.seed);
    if (key === 'n' && !ev.shiftKey && s.over) return restart(String(Math.floor(Math.random() * 1e9)));
    if (key === '?') { s.help = !s.help; return redraw(); }
    if (s.help) { s.help = false; return redraw(); }
    if (['1', '2', '3', '4'].includes(key)) { choose(s, key); return redraw(); }
    if (key === 'g') { pickup(s); return redraw(); }
    if (key === 'i') { s.log.push(`Gear: ${s.player.gear.join(', ') || 'none'}`); return redraw(); }
    const dir = DIRS[key] ?? (key === 'n' ? null : undefined);
    if (dir) { ev.preventDefault(); move(s, dir[0], dir[1]); redraw(); }
    else if (key === '.') { move(s, 0, 0); redraw(); } // wait a turn
  });
  addEventListener('click', (ev) => {
    const s = getState();
    if (s.over || s.help) return;
    // click a neighbouring tile to step there; click choice bar rows to choose
    const cell = Math.floor(Math.min((innerWidth * 0.62) / 46, (innerHeight - 150) / 27));
    const tx = Math.floor((ev.clientX - 14) / cell), ty = Math.floor((ev.clientY - 12) / cell);
    const dx = Math.sign(tx - s.player.x), dy = Math.sign(ty - s.player.y);
    if (tx >= 0 && tx < 46 && ty >= 0 && ty < 27 && (dx || dy)) { move(s, dx, dy); redraw(); }
  });
}
