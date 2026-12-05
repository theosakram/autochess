import { pct } from '../traits/format';
import type { ItemDef } from './types';

// Dawnbreaker 10's item: handed out at that level (not in the random pool).
export const SUPREME_CROWN = {
  attack: 1.8, // physical and magic attack
  attackEnhanced: 2.7,
  hp: 5, // max hp
  hpEnhanced: 5.25,
  // Supreme (unique): +`damage` damage dealt all fight; every basic attack also deals `splash` x its adaptive power
  // (higher of attack and magic attack) as adaptive damage to its target and every enemy within `radius` of it.
  damage: 1.5,
  splash: 2,
  radius: 1,
};

const C = SUPREME_CROWN;
const text = (atk: number, hp: number) =>
  `+${pct(atk)} attack and magic attack, +${pct(hp)} max HP. Supreme (unique): +${pct(C.damage)} damage dealt; every attack ` +
  `also deals ${pct(C.splash)} of attack as adaptive damage to its target and the enemies within ${C.radius} tile of it.`;
const mods = (atk: number, hp: number) => [
  { stat: 'atk' as const, pct: atk },
  { stat: 'ap' as const, pct: atk },
  { stat: 'hp' as const, pct: hp },
];

export const supremeCrown: ItemDef = {
  id: 'supremecrown',
  name: 'Supreme Crown',
  icon: '👑',
  kind: 'offense',
  trait: 'dawnbreaker',
  membersOnly: true,
  maxTier: 1,
  desc: text(C.attack, C.hp),
  values: () => ({}),
  mods: () => mods(C.attack, C.hp),
  enhanced: { desc: text(C.attackEnhanced, C.hpEnhanced), mods: () => mods(C.attackEnhanced, C.hpEnhanced) },
  unique: () => [{ stat: 'damageAmp', add: C.damage }],
  supreme: { splash: C.splash, radius: C.radius },
};
