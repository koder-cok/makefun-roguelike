// quest.js — the seed's ONE quest, its true clue, and the gear that answers danger.
export const GEAR = {
  rope:     { glyph: '~', name: 'Rope',     answers: 'ford & scree',  desc: 'cross fords safely, shove foes farther' },
  crampons: { glyph: 'x', name: 'Crampons', answers: 'ice',           desc: 'ice never slides or bites you' },
  lantern:  { glyph: 'i', name: 'Lantern',  answers: 'dark',          desc: 'see in the dark; wraiths keep back' },
  salt:     { glyph: 's', name: 'Salt',     answers: 'curse',         desc: 'cursed ground cannot drain you' },
  bell:     { glyph: 'b', name: 'Bell',     answers: 'wolves',        desc: 'wolves flinch: their strikes miss' },
  flask:    { glyph: 'f', name: 'Flask',    answers: 'altitude',      desc: 'sip to restore HP and stamina' },
};
export const QUESTS = [
  { id: 'relic', verb: 'Recover', thing: 'the Sun Relic', place: 'shrine',
    goal: 'Take the Sun Relic from its shrine, then carry it home to Region 1.' },
  { id: 'curse', verb: 'Break', thing: 'the Hollow Curse', place: 'cursed shrine',
    goal: 'Stand on the cursed shrine and break the Hollow Curse, then return home.' },
  { id: 'beast', verb: 'Drive out', thing: 'the Pass Beast', place: 'lair',
    goal: 'Drive the Pass Beast from its lair, then return home alive.' },
];
// Region names west -> east; the pass climbs, then falls.
export const REGIONS = [
  'Gate of Pines', 'Scree Steps', 'Wolf Hollow', 'The Frozen Ford',
  'Lantern Dark', 'Salt Flats', 'Shrine of Winds', 'Beast Lair', 'Summit Teeth',
];
// Each region's signature danger, and the gear that answers it.
export const DANGER = [
  null,
  { tile: 'scree', gear: 'rope', label: 'loose scree' },
  { tile: 'wolf', gear: 'bell', label: 'wolves' },
  { tile: 'ice', gear: 'crampons', label: 'black ice' },
  { tile: 'dark', gear: 'lantern', label: 'the dark' },
  { tile: 'curse', gear: 'salt', label: 'cursed ground' },
  { tile: 'altitude', gear: 'flask', label: 'thin air' },
  { tile: 'beast', gear: 'bell', label: 'the beast' },
  { tile: 'altitude', gear: 'flask', label: 'summit cold' },
];
export function rollQuest(rng) {
  const quest = rng.pick(QUESTS);
  const targetRegion = rng.int(6, 8); // regions 7-9 (0-based 6-8)
  const clueForms = [
    `“${quest.thing} waits in ${REGIONS[targetRegion]} — region ${targetRegion + 1} of 9.”`,
    `“Past ${REGIONS[targetRegion - 1]}, in ${REGIONS[targetRegion]}, ${quest.thing} keeps its ${quest.place}.”`,
    `“Count nine regions; in the ${['seventh', 'eighth', 'ninth'][targetRegion - 6]}, ${quest.thing}.”`,
  ];
  return { ...quest, targetRegion, clue: rng.pick(clueForms), done: false };
}
