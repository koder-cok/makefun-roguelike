// render.js — one pure frame builder: map cells + panel lines, each with colour.
// The browser draws it on canvas; the screenshot tool draws the same frame to JPEG,
// so screenshots are the real game, not a mock-up.
import { W, H } from './world.js';
import { GEAR, REGIONS } from './quest.js';
import { region, has } from './combat.js';

export const TILE_STYLE = {
  '#': ['#', '#5b6b82', '#141a26'], '^': ['^', '#aebfd6', '#1a2233'],
  '.': ['.', '#c9b48a', '#23202a'], ',': [',', '#4d7a4a', '#16211a'],
  'T': ['T', '#3fae6a', '#10241a'], ':': [':', '#d8c27a', '#2a2416'],
  '=': ['=', '#bfe9ff', '#17384d'], '~': ['~', '#4fc3ff', '#0d2c44'],
  ' ': ['·', '#333a4d', '#05070d'], '%': ['%', '#c77dff', '#241233'],
  '*': ['*', '#e8f2ff', '#2c3a52'], '+': ['+', '#ffd166', '#3a2c10'],
  'S': ['S', '#ffe66d', '#4a3a08'], 'O': ['O', '#ff8c42', '#3d1e08'],
  'R': ['R', '#ff9e6d', '#33241c'],
};
const ENEMY_STYLE = { wolf: '#ff6b6b', wraith: '#c77dff', bandit: '#ffb703', beast: '#ff3d00' };

export function buildFrame(s) {
  const r = region(s);
  const dark = r.idx === 4 && !has(s, 'lantern');
  const cells = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const t = r.grid[y][x];
      let [ch, fg, bg] = TILE_STYLE[t] || ['?', '#fff', '#000'];
      const dist = Math.abs(x - s.player.x) + Math.abs(y - s.player.y);
      if (dark && dist > 4) { ch = ' '; fg = '#05070d'; bg = '#05070d'; }
      row.push({ ch, fg, bg });
    }
    cells.push(row);
  }
  for (const it of r.items) cells[it.y][it.x] = { ch: it.glyph, fg: '#ffe66d', bg: '#4a3a08' };
  for (const e of r.enemies) {
    if (e.hp <= 0) continue;
    if (e.intent?.type === 'strike') { // telegraph: red X on the threatened tile
      const c = cells[e.intent.y][e.intent.x];
      cells[e.intent.y][e.intent.x] = { ch: 'X', fg: '#ffffff', bg: '#c1121f' };
    }
    cells[e.y][e.x] = { ch: e.glyph, fg: '#ffffff', bg: ENEMY_STYLE[e.kind] };
  }
  const threatened = r.enemies.some(e=>e.hp>0&&e.intent?.type==='strike');
  cells[s.player.y][s.player.x] = { ch: '@', fg: threatened ? '#ffffff' : '#000000', bg: threatened ? '#c1121f' : '#ffd166' };
  return { cells, panel: panelLines(s), choice: s.choice, log: s.log, over: s.over, help: s.help };
}

function bar(v, max, n = 12) {
  const f = Math.max(0, Math.min(n, Math.round((v / max) * n)));
  return '█'.repeat(f) + '░'.repeat(n - f);
}
function panelLines(s) {
  const r = region(s), p = s.player, q = s.quest;
  const L = [];
  const add = (text, color = '#e8e4d8', bold = false) => L.push({ text, color, bold });
  add('WHEN THE MOUNTAIN CALLS', '#ffd166', true);
  add(`Seed ${s.seed} · Turn ${s.turn} · ${s.returning ? 'RETURNING HOME' : 'OUTBOUND'}`, '#9fb3c8');
  // nine-region pass mini-map
  add('THE PASS — nine regions', '#ffd166', true);
  add(REGIONS.map((_, i) => i === s.region ? `[@${i + 1}]` : q.targetRegion === i ? ` ${i + 1}★` : ` ${i + 1} `).join(''), '#e8e4d8');
  add(`Region ${s.region + 1}/9 · ${r.name}${r.changed ? ' · CHANGED: storm & rockfall' : ''}`, '#ffffff', true);
  add('QUEST', '#ffd166', true);
  add(`${q.verb} ${q.thing} — ${q.done ? 'DONE ✓ now return to Region 1' : `in ${REGIONS[q.targetRegion]} (region ${q.targetRegion + 1})`}`, q.done ? '#7bf1a8' : '#ffffff');
  add(`Clue: ${q.clue}`, '#b8f1cc');
  add(`HP      ${bar(p.hp, p.maxHp)} ${p.hp}/${p.maxHp}`, p.hp <= 6 ? '#ff6b6b' : '#7bf1a8');
  add(`Stamina ${bar(p.stamina, p.maxStamina)} ${p.stamina}/${p.maxStamina}`, '#8ecae6');
  add('GEAR CARRIED', '#ffd166', true);
  if (!p.gear.length) add('  (none yet — gear gates danger)', '#9fb3c8');
  for (const g of p.gear) add(`  ${GEAR[g].glyph} ${GEAR[g].name} — answers ${GEAR[g].answers}`, '#ffe66d');
  const d = r.danger;
  if (d) add(has(s, d.gear)
    ? `Danger here: ${d.label} → your ${GEAR[d.gear].name} answers it ✓`
    : `Danger here: ${d.label} → needs ${GEAR[d.gear].name} (not carried!)`,
    has(s, d.gear) ? '#7bf1a8' : '#ff9e6d');
  add('LEGEND @ you(red=strike!) w/W/B/M foes', '#ff9e9e');
  add('S shrine · O lair · + gate · = ice · ~ ford', '#9fb3c8');
  add('% cursed · : scree · R rockfall', '#9fb3c8');
  add('Move ←↑↓→ / WASD / vi-keys · 1-4 choose · g take gear', '#e8e4d8');
  add('? help · r restart seed · n new seed', '#e8e4d8');
  add('Original ASCII art & code; no external assets.', '#7d8aa0');
  return L;
}

export function drawFrame(ctx, frame, width, height) {
  ctx.fillStyle = '#0b0f16'; ctx.fillRect(0, 0, width, height);
  const cell = Math.floor(Math.min((width * 0.62) / W, (height - 150) / H));
  const ox = 14, oy = 12;
  ctx.font = `bold ${cell - 2}px "DejaVu Sans Mono", monospace`;
  ctx.textBaseline = 'top';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = frame.cells[y][x];
    ctx.fillStyle = c.bg; ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    ctx.fillStyle = c.fg; ctx.fillText(c.ch, ox + x * cell + 2, oy + y * cell + 1);
  }
  const px = ox + W * cell + 18;
  let py = 14;
  for (const line of frame.panel) {
    ctx.font = `${line.bold ? 'bold ' : ''}15px "DejaVu Sans Mono", monospace`;
    ctx.fillStyle = line.color;
    wrap(ctx, line.text, px, py, width - px - 12, 19);
    py += 19 * Math.max(1, Math.ceil(ctx.measureText(line.text).width / (width - px - 12)));
  }
  // log + choice bar under the map
  let ly = oy + H * cell + 10;
  ctx.font = '15px "DejaVu Sans Mono", monospace';
  for (const msg of frame.log.slice(-2)) { ctx.fillStyle = '#c9d6e3'; ctx.fillText(msg.slice(0, 86), ox, ly); ly += 19; }
  if (frame.choice) {
    ly += 4;
    ctx.fillStyle = '#3a1020'; ctx.fillRect(ox - 4, ly - 4, width - ox * 2 + 8, 108);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
    ctx.fillText(`⚔ ${frame.choice.enemy.name} (HP ${frame.choice.enemy.hp}) will strike the red X — CHOOSE:`, ox, ly); ly += 21;
    ctx.font = '15px "DejaVu Sans Mono", monospace';
    frame.choice.choices.forEach((c, i) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`[${c.key}] ${c.label}`, ox, ly + i * 20);
      ctx.fillStyle = '#9fb3c8';
      ctx.fillText(`→ ${c.outcome}`, ox + 330, ly + i * 20);
    });
  }
  if (frame.over) drawEnd(ctx, frame, width, height);
  if (frame.help) drawHelp(ctx, width, height);
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += w + ' ';
  }
  ctx.fillText(line, x, yy);
}
function drawEnd(ctx, frame, width, height) {
  const o = frame.over;
  ctx.fillStyle = 'rgba(5,8,14,0.88)'; ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = o.won ? '#7bf1a8' : '#ff6b6b';
  ctx.font = 'bold 54px "DejaVu Sans Mono", monospace';
  ctx.fillText(o.won ? '🏔 YOU CAME HOME' : '† THE MOUNTAIN KEEPS YOU', width / 2, height * 0.24);
  ctx.fillStyle = '#e8e4d8'; ctx.font = '20px "DejaVu Sans Mono", monospace';
  const lines = [
    o.epitaph, '',
    `Outcome: ${o.won ? 'QUEST COMPLETE — returned to Region 1' : `DIED — ${o.cause}`}`,
    `Quest deed done: ${o.questDone ? 'yes' : 'no'} · Reached region ${o.region}/9`,
    `Turns ${o.turns} · Foes driven off ${o.kills} · Gear: ${o.gear.join(', ') || 'none'}`,
    '', 'Press r to retry this seed · n for a new mountain',
    'Original ASCII art & code; no external assets.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, width / 2, height * 0.38 + i * 30));
  ctx.textAlign = 'left';
}
function drawHelp(ctx, width, height) {
  ctx.fillStyle = 'rgba(5,8,14,0.9)'; ctx.fillRect(60, 60, width - 120, height - 120);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 26px monospace';
  ctx.fillText('HOW TO PLAY', 90, 90);
  ctx.fillStyle = '#e8e4d8'; ctx.font = '17px monospace';
  ['Cross nine regions east, do the seed\'s one quest (follow the true clue),',
   'then return west through the CHANGED pass to Region 1. Death ends the run.',
   '', 'Enemies telegraph: red X = where they strike next turn. When adjacent,',
   'choose 1 Strike · 2 Shove into hazard · 3 Gear/guard · 4 Retreat.',
   'Gear gates danger: crampons=ice, lantern=dark, bell=wolves,',
   'salt=curse, rope=ford/scree, flask=altitude. Take gear with g.',
   '', 'Move: arrows / WASD / hjkl yubn · ? close help · r restart · n new seed',
  ].forEach((l, i) => ctx.fillText(l, 90, 140 + i * 26));
}
