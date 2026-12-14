// combat.js — turns, telegraphed enemy intent, and the tactical choice bar.
// Every ordinary encounter offers real options with predicted outcomes:
// strike, shove into hazard, use gear, or retreat — position and gear decide.
import { TILES, W, H, changePass } from './world.js';
import { GEAR } from './quest.js';

export function newRun(seed, rng, quest, regions) {
  return {
    seed, quest, regions, region: 0, returning: false, over: null,
    player: { x: 2, y: regions[0].gateY, hp: 20, maxHp: 20, stamina: 10, maxStamina: 10, gear: [] },
    turn: 0, kills: 0, log: ['The mountain calls. Cross nine regions, do the deed, come home.'],
    choice: null, help: false, startedAt: Date.now(),
  };
}
const region = (s) => s.regions[s.region];
const tileAt = (s, x, y) => region(s).grid[y]?.[x];
const enemyAt = (s, x, y) => region(s).enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
const has = (s, gear) => s.player.gear.includes(gear);
export const adjacentEnemy = (s) =>
  region(s).enemies.find((e) => e.hp > 0 && Math.abs(e.x - s.player.x) + Math.abs(e.y - s.player.y) === 1);

function say(s, msg) { s.log.push(msg); if (s.log.length > 6) s.log.shift(); }

// What will this enemy do next turn? Telegraph it: strike the player's tile
// if adjacent, else move toward the player. The player plans around it.
export function planIntents(s) {
  for (const e of region(s).enemies) {
    if (e.hp <= 0) { e.intent = null; continue; }
    const d = Math.abs(e.x - s.player.x) + Math.abs(e.y - s.player.y);
    e.intent = d === 1 ? { type: 'strike', x: s.player.x, y: s.player.y, dmg: e.dmg }
      : d <= 7 ? { type: 'chase' } : { type: 'prowl' };
  }
}

// The choice bar: computed from position, terrain and gear — never decorative.
export function buildChoices(s) {
  const e = adjacentEnemy(s);
  if (!e) { s.choice = null; return; }
  const p = s.player;
  const behind = { x: e.x + Math.sign(e.x - p.x), y: e.y + Math.sign(e.y - p.y) };
  const behindTile = tileAt(s, behind.x, behind.y);
  const hazard = TILES[behindTile]?.hazard;
  const choices = [
    { key: '1', label: `Strike the ${e.name}`, outcome: `deal 3-5 dmg (it has ${e.hp} HP); it strikes back for ${e.dmg}` },
    { key: '2', label: `Shove it ${hazard ? `into the ${TILES[behindTile].name}` : 'back'}`,
      outcome: hazard ? `hazard deals 4 dmg + it loses its strike` : `push it 1 tile${has(s, 'rope') ? ' (rope: 2 tiles)' : ''}, no damage` },
  ];
  if (has(s, 'flask')) choices.push({ key: '3', label: 'Sip the flask', outcome: '+6 HP, +4 stamina; it still strikes' });
  else if (has(s, 'bell') && (e.kind === 'wolf' || e.kind === 'beast'))
    choices.push({ key: '3', label: 'Ring the bell', outcome: 'it flinches and loses its strike; you may move' });
  else choices.push({ key: '3', label: 'Guard', outcome: `halve its strike to ${Math.ceil(e.dmg / 2)}, +2 stamina` });
  choices.push({ key: '4', label: 'Retreat', outcome: 'step away; it chases, no strike this turn' });
  s.choice = { enemy: e, choices, behind };
}

function hurt(s, dmg, why) {
  s.player.hp -= dmg;
  say(s, `${why} (-${dmg} HP)`);
  if (s.player.hp <= 0) endRun(s, false, why);
}
export function endRun(s, won, cause = '') {
  s.over = {
    won, cause, turns: s.turn, kills: s.kills, region: s.region + 1,
    gear: [...s.player.gear], questDone: s.quest.done,
    epitaph: won ? 'Came home over the changed pass, and the valley lit its lamps.'
      : `The pass keeps another name. Fell in ${region(s).name}.`,
  };
}

function hazardStep(s) {
  const t = tileAt(s, s.player.x, s.player.y);
  const hz = TILES[t]?.hazard;
  if (!hz) return;
  if (hz === 'ice' && !has(s, 'crampons')) hurt(s, 1, 'Black ice bites your ankles');
  if (hz === 'ford' && !has(s, 'rope')) { s.player.stamina = Math.max(0, s.player.stamina - 3); say(s, 'The ford drags at you (-3 stamina; rope would help)'); }
  if (hz === 'curse' && !has(s, 'salt')) hurt(s, 1, 'The curse gnaws at you');
  if (hz === 'dark' && !has(s, 'lantern')) say(s, 'Dark. You can barely see (a lantern would help)');
  if (hz === 'altitude' && s.turn % 6 === 0 && !has(s, 'flask')) hurt(s, 1, 'Thin air steals your breath');
  if (hz === 'scree' && !has(s, 'rope')) s.player.stamina = Math.max(0, s.player.stamina - 1);
}

function enemyTurn(s) {
  for (const e of region(s).enemies) {
    if (e.hp <= 0 || s.over) continue;
    const d = Math.abs(e.x - s.player.x) + Math.abs(e.y - s.player.y);
    if (e.intent?.type === 'strike' && d === 1) {
      if ((e.kind === 'wolf' || e.kind === 'beast') && has(s, 'bell') && s.rng.chance(0.5)) say(s, `The bell makes the ${e.name} flinch — strike missed!`);
      else if (e.kind === 'wraith' && has(s, 'lantern')) say(s, 'Lantern light holds the wraith back.');
      else hurt(s, s.guarding ? Math.ceil(e.dmg / 2) : e.dmg, `The ${e.name} strikes you`);
    } else if (d <= 7 && d > 1) {
      const dx = Math.sign(s.player.x - e.x), dy = Math.sign(s.player.y - e.y);
      const tries = Math.abs(s.player.x - e.x) > Math.abs(s.player.y - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = e.x + mx, ny = e.y + my;
        if (!TILES[tileAt(s, nx, ny)]?.solid && !enemyAt(s, nx, ny) && !(nx === s.player.x && ny === s.player.y)) { e.x = nx; e.y = ny; break; }
      }
    }
  }
  s.guarding = false;
}

function afterAction(s) {
  s.turn++;
  if (s.player.stamina < s.player.maxStamina && s.turn % 3 === 0) s.player.stamina++;
  enemyTurn(s);
  if (!s.over) { planIntents(s); buildChoices(s); }
}

export function move(s, dx, dy) {
  if (s.over) return;
  const nx = s.player.x + dx, ny = s.player.y + dy;
  const t = tileAt(s, nx, ny);
  if (t === undefined || TILES[t]?.solid) { say(s, 'Rock. No way through.'); return; }
  const e = enemyAt(s, nx, ny);
  if (e) { say(s, `The ${e.name} blocks you — choose 1-4.`); buildChoices(s); return; }
  s.player.x = nx; s.player.y = ny;
  // gates between regions
  if (t === '+' && nx === W - 1 && s.region < 8) { s.region++; s.player.x = 1; s.player.y = region(s).gateY; say(s, `Region ${s.region + 1}/9 — ${region(s).name}.`); }
  else if (t === '+' && nx === 0 && s.region > 0) { s.region--; s.player.x = W - 2; s.player.y = region(s).gateY; say(s, `Region ${s.region + 1}/9 — ${region(s).name}.`); }
  // ice slide without crampons
  if (tileAt(s, s.player.x, s.player.y) === '=' && !has(s, 'crampons')) {
    const sx = s.player.x + dx, sy = s.player.y + dy;
    if (!TILES[tileAt(s, sx, sy)]?.solid && !enemyAt(s, sx, sy)) { s.player.x = sx; s.player.y = sy; say(s, 'You slide on the ice!'); }
  }
  hazardStep(s);
  checkQuestTile(s);
  if (!s.over && s.returning && s.region === 0 && s.player.x <= 2) endRun(s, true);
  afterAction(s);
}

function checkQuestTile(s) {
  const r = region(s);
  if (!r.feature || s.quest.done) return;
  if (s.player.x !== r.feature.x || s.player.y !== r.feature.y) return;
  if (s.region !== s.quest.targetRegion) { say(s, 'An old shrine, cold and empty. Not yours.'); return; }
  if (s.quest.id === 'beast') { say(s, 'The lair. Drive out the beast beside it!'); return; }
  s.quest.done = true; s.returning = true;
  say(s, s.quest.id === 'relic' ? 'You lift the Sun Relic. Now carry it home — the pass is changing!'
    : 'The Hollow Curse breaks with a sigh. Now get home — the pass is changing!');
  changePass(s.regions, s.rng);
}

export function pickup(s) {
  const r = region(s);
  const i = r.items.findIndex((it) => it.x === s.player.x && it.y === s.player.y);
  if (i < 0) { say(s, 'Nothing here to take.'); return; }
  const [it] = r.items.splice(i, 1);
  s.player.gear.push(it.gear);
  say(s, `Took the ${GEAR[it.gear].name} — answers ${GEAR[it.gear].answers}.`);
  afterAction(s);
}

export function choose(s, key) {
  const c = s.choice?.choices.find((x) => x.key === key);
  if (!c || s.over) return;
  const e = s.choice.enemy, p = s.player;
  if (key === '1') {
    const dmg = s.rng.int(3, 5); e.hp -= dmg;
    say(s, `You strike the ${e.name} for ${dmg}.`);
    if (e.hp <= 0) killEnemy(s, e);
  } else if (key === '2') {
    const b = s.choice.behind, bt = tileAt(s, b.x, b.y);
    if (!TILES[bt]?.solid && !enemyAt(s, b.x, b.y)) {
      e.x = b.x; e.y = b.y;
      if (TILES[bt]?.hazard) { e.hp -= 4; say(s, `Shoved into the ${TILES[bt].name}! (-4 HP to it)`); if (e.hp <= 0) killEnemy(s, e); }
      else say(s, `You shove the ${e.name} back.`);
      e.intent = { type: 'prowl' }; // loses its strike
    } else say(s, 'Nowhere to shove it — rock behind it.');
  } else if (key === '3') {
    if (has(s, 'flask')) { p.hp = Math.min(p.maxHp, p.hp + 6); p.stamina = Math.min(p.maxStamina, p.stamina + 4); say(s, 'Warmth spreads. +6 HP.'); }
    else if (has(s, 'bell') && (e.kind === 'wolf' || e.kind === 'beast')) { e.intent = { type: 'prowl' }; say(s, 'The bell rings; it flinches back.'); }
    else { s.guarding = true; p.stamina = Math.min(p.maxStamina, p.stamina + 2); say(s, 'You guard, breathing steady.'); }
  } else if (key === '4') {
    const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
    const tries = [[dx, dy], [dx, 0], [0, dy], [-dy, dx], [dy, -dx]];
    for (const [mx, my] of tries) {
      const nx = p.x + mx, ny = p.y + my;
      if (!TILES[tileAt(s, nx, ny)]?.solid && !enemyAt(s, nx, ny)) { p.x = nx; p.y = ny; break; }
    }
    e.intent = { type: 'chase' };
    say(s, 'You retreat a step, watching it.');
  }
  afterAction(s);
}
function killEnemy(s, e) {
  s.kills++;
  say(s, `The ${e.name} is driven off!`);
  if (e.kind === 'beast' && s.quest.id === 'beast' && !s.quest.done) {
    s.quest.done = true; s.returning = true;
    say(s, 'The Pass Beast flees the mountain! Now get home — the pass is changing!');
    changePass(s.regions, s.rng);
  }
}
export { region, tileAt, has };
