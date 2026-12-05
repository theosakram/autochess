import { BOARD_COLS, BOARD_ROWS } from '../config';
import type { StatMod } from '../stats';
import { list, term } from '../commanders/terms';
import { pct } from './format';
import type { TraitDef } from './types';

// Season 8. A platform in the middle of the back row: the Titan (mecha) hero standing on it at the start of a fight
// becomes the super mecha, and gets every fielded mecha's part (MECHA_PARTS), its own included.
// Per level, index 0 = first breakpoint. Tune with `bun run balance`.
// shortcut: each mecha's part (UnitDef.mecha) is stats only; add hooks when its passive effects are given.
export const TITAN = {
  platform: (BOARD_ROWS - 1) * BOARD_COLS + Math.floor(BOARD_COLS / 2),
  damage: [0.05, 0.15, 0.3, 0.3], // damage dealt, members off the platform (none at the top level)
  superDamage: [0.15, 0.3, 0.45, 0.45], // damage dealt, the super mecha
  superGuard: [0.05, 0.1, 0.25, 0.25], // less damage taken, the super mecha
  // Top level: every Titan is a super mecha, and each also gets these.
  allSuper: { atk: 0.45, hp: 3 }, // attack and magic attack; max hp (+300%)
};
const TOP = 4;
// Whether a member standing on `cell` is a super mecha at `level`.
export const isSuperMecha = (level: number, cell: number) => level >= TOP || cell === TITAN.platform;

export const titan: TraitDef = {
  id: 'titan',
  name: 'Titan',
  kind: 'faction',
  seasons: [8],
  breakpoints: [2, 4, 6, 10],
  tiles: (level) => (level >= TOP ? [] : [TITAN.platform]),
  desc:
    `A platform appears in the middle of the back row. The Titan on it becomes the ${term('supermecha', 'super mecha')}: it deals +{superDamage} damage, ` +
    'takes {superGuard} less damage, and gains the Titan effect of every fielded Titan, its own included. Other Titans deal +{damage} damage. ' +
    `At 10, every Titan is a super mecha and also gains +${pct(TITAN.allSuper.atk)} attack and magic attack and +${pct(TITAN.allSuper.hp)} max HP.`,
  values: () => ({ damage: TITAN.damage.map(pct), superDamage: TITAN.superDamage.map(pct), superGuard: TITAN.superGuard.map(pct) }),
  terms: {
    supermecha: {
      icon: '', // the popup shows the Titan badge (a synergy's terms do)
      title: 'Super Mecha',
      body: list(
        'The Titan standing on the platform (the middle of the back row) when a fight starts is the super mecha.',
        'It gets the super mecha bonus from the Titan synergy, plus the Titan effect of every Titan on the board, its own included (below).',
        'A Titan off the platform never uses its own Titan effect: only the super mecha does. A second copy of a Titan adds nothing more.',
        "At 10 Titans, every Titan is a super mecha, and each gets every fielded Titan's effect.",
      ),
    },
  },
  mods: ({ level, member, cell }) =>
    !member
      ? []
      : isSuperMecha(level, cell)
        ? [
            { stat: 'damageAmp', add: TITAN.superDamage[level - 1] },
            { stat: 'damageTaken', add: -TITAN.superGuard[level - 1] },
            ...(level >= TOP
              ? ([
                  { stat: 'atk', pct: TITAN.allSuper.atk },
                  { stat: 'ap', pct: TITAN.allSuper.atk },
                  { stat: 'hp', pct: TITAN.allSuper.hp },
                ] as StatMod[])
              : []),
          ]
        : [{ stat: 'damageAmp', add: TITAN.damage[level - 1] }],
};

// The Titan effect each mecha gives the super mecha while fielded (the super mecha's own too). Keyed by hero id.
export interface MechaPart {
  mods?: StatMod[]; // stats
  quake?: { every: number; stun: number }; // every `every` seconds, stuns enemies within 1 tile for `stun` seconds
  deter?: { effect: string; perStack: number; max: number; seconds: number }; // enemies that hurt it lose attack (Antique Cuirass's Deter)
  volley?: number; // any damage it deals (attacks and skills) is followed by a projectile: this share of its magic attack, magic
  // once a fight, a lethal hit leaves it at 1 HP: it can't die for `seconds` and gains `speed` attack speed for `speedSeconds`
  undying?: { seconds: number; speed: number; speedSeconds: number };
  // enemies it damages below `below` of their max HP are executed; the enemies around the executed one take
  // `splash` x its higher of attack and magic attack, of that type
  execute?: { below: number; splash: number };
}
export const MECHA_PARTS: Record<string, MechaPart> = {
  grok: { quake: { every: 4, stun: 1.5 } },
  // shortcut: 10% given, the 3s it lasts (refreshed by every hit) wasn't; change if a different length is wanted.
  hellcat: { deter: { effect: 'hellcatDeter', perStack: 0.1, max: 1, seconds: 3 } },
  bruno: { mods: [{ stat: 'skillAmp', add: 1 }] }, // added to its skill damage bonus, not multiplied
  pharah: { volley: 0.25 },
  agus: { undying: { seconds: 1, speed: 0.4, speedSeconds: 3 } }, // the same as its own passive
  balman8: { execute: { below: 0.15, splash: 1.8 } }, // season 8's Balman, a separate hero from season 7's (Skybringer / Dauntless)
};

// What each mecha lends, in words, for the Super Mecha popup. Heroes not given yet say what the part does without numbers.
export const MECHA_TEXT: Record<string, { name: string; desc: string }> = {
  grok: { name: 'Grok', desc: `Every ${MECHA_PARTS.grok.quake!.every}s, stuns every enemy next to it for ${MECHA_PARTS.grok.quake!.stun}s.` },
  hellcat: {
    name: 'Hellcat',
    desc: `Enemies that damage it lose ${pct(MECHA_PARTS.hellcat.deter!.perStack)} attack and magic attack for ${MECHA_PARTS.hellcat.deter!.seconds}s (renewed with each hit).`,
  },
  bruno: { name: 'Bruno', desc: `+${pct(MECHA_PARTS.bruno.mods![0].add!)} skill damage (added to its other skill damage bonuses).` },
  pharah: { name: 'Pharah', desc: `Every hit it deals, attack or skill, is followed by a projectile for ${pct(MECHA_PARTS.pharah.volley!)} of its magic attack as magic damage.` },
  agus: {
    name: 'Agus',
    desc:
      `The first time it would die each fight, it can't die for ${MECHA_PARTS.agus.undying!.seconds}s and gains ` +
      `+${pct(MECHA_PARTS.agus.undying!.speed)} attack speed for ${MECHA_PARTS.agus.undying!.speedSeconds}s.`,
  },
  balman8: {
    name: 'Balman',
    desc:
      `Executes enemies it damages below ${pct(MECHA_PARTS.balman8.execute!.below)} HP; the enemies around the executed one take ` +
      `${pct(MECHA_PARTS.balman8.execute!.splash)} of its attack or magic attack (whichever is higher), as that damage type.`,
  },
};

// Whose parts a super mecha (a member on the platform; at the top level, every member) gets: every fielded member's,
// its own included, once per hero type.
export function mechaLenders(level: number, board: ({ defId: string } | null)[], cell: number, isMember: (defId: string) => boolean): string[] {
  const pilot = board[cell];
  if (!isSuperMecha(level, cell) || !pilot || !isMember(pilot.defId)) return [];
  return [...new Set(board.flatMap((u) => (u && isMember(u.defId) ? [u.defId] : [])))];
}
