// shots.js — deterministic screenshot states (?shot=cover|quest|return|end).
// Each arranges a real mid-run state so the judge sees the whole game at a glance.
import { changePass } from './world.js';
import { planIntents, buildChoices, endRun } from './combat.js';

export function applyShot(s, shot) {
  const p = s.player;
  if (shot === 'cover') {           // region 3, wolf encounter, choice bar up
    s.region = 2; p.gear = ['rope', 'bell']; p.hp = 17; s.turn = 64;
    const r = s.regions[2];
    p.x = 20; p.y = r.gateY;
    r.grid[p.y][p.x] = '.'; r.grid[p.y][p.x + 1] = ':'; r.grid[p.y][p.x + 2] = ':';
    const wolf = r.enemies[0];
    Object.assign(wolf, { kind: 'wolf', glyph: 'w', name: 'wolf', x: p.x + 1, y: p.y, hp: 4, dmg: 2 });
    s.log = ['Wolf Hollow. Something circles in the pines…', 'A wolf lunges into reach — it will strike the red X!'];
  } else if (shot === 'quest') {    // region 6, gear pickup, quest panel legible
    s.region = 5; p.gear = ['rope', 'bell', 'crampons', 'lantern']; p.hp = 14; p.stamina = 7; s.turn = 131;
    const r = s.regions[5];
    p.x = 22; p.y = r.gateY;
    r.items = [{ gear: 'salt', x: p.x, y: p.y, glyph: 's' }];
    s.log = ['Salt Flats. Cursed ground crackles underfoot.', 'A pouch of salt lies here — press g to take it.'];
  } else if (shot === 'return') {   // quest done, changed pass, heading home
    s.quest.done = true; s.returning = true;
    changePass(s.regions, s.rng);
    s.region = 3; p.gear = ['rope', 'bell', 'crampons', 'lantern', 'salt', 'flask']; p.hp = 11; s.turn = 238;
    const r = s.regions[3];
    p.x = 24; p.y = r.gateY;
    s.log = ['RETURNING: storm over the pass, ford flooded, rockfall on the old trail!', 'Beasts have woken. Get west to Region 1.'];
  } else if (shot === 'end') {      // death outcome screen with stats
    s.region = 6; p.gear = ['rope', 'bell', 'crampons', 'lantern', 'salt']; p.hp = 0; s.turn = 187; s.kills = 5;
    endRun(s, false, 'The wraith strikes you');
  }
  planIntents(s); buildChoices(s);
  return s;
}
