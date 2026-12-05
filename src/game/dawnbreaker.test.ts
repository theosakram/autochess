import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { simulateCombat } from './combat';
import { countDawnStacks, countThunder, createGame } from './game';
import { syncItems } from './inventory';
import { ITEMS, SKYWRATH_SPEAR, SUPREME_CROWN } from './items';
import { applyMods } from './stats';
import { playerTraits } from './traits';
import type { UnitDef } from './types';
import { UNIT_BY_ID } from './units';

const SEATS = [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' }));
// No Dawnbreaker heroes yet: two stand-ins.
const IDS = ['dbA', 'dbB', 'dbC', 'dbD', 'dbE', 'dbF', 'dbG', 'dbH', 'dbI', 'dbJ'];
beforeAll(() => {
  for (const id of IDS) UNIT_BY_ID[id] = { ...UNIT_BY_ID.grok, id, traits: ['dawnbreaker', 'defender'] } as UnitDef;
});
afterAll(() => {
  for (const id of IDS) delete UNIT_BY_ID[id];
});

function setup() {
  const state = createGame(5, SEATS, 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  a.board[3] = { uid: 600, defId: 'dbA', star: 3 };
  a.board[4] = { uid: 601, defId: 'dbB', star: 3 };
  b.board[3] = { uid: 650, defId: 'grok', star: 3 };
  b.board[4] = { uid: 651, defId: 'grok', star: 3 };
  return { state, a, b };
}

describe('Dawnbreaker', () => {
  test('at 2 it hands out a Skywrath Spear', () => {
    const { state, a } = setup();
    expect(playerTraits(a).dawnbreaker).toBe(1);
    syncItems(state, a);
    expect(a.items.length).toBe(1);
    expect(['skywrathspear', 'hornofprosperity', 'direwolfsdevastator']).toContain(a.items[0].id);
  });

  test("Thundergod's Spear: 8s in, 5 bolts (+1 per win), each 300 + 15% of attack, true damage", () => {
    const { state, a, b } = setup();
    syncItems(state, a);
    const spear = a.items[0];
    spear.holder = 600;
    const bolts = (count: number) => {
      spear.count = count;
      const r = simulateCombat({ rng: 2 }, a, b);
      const holder = r.fighters.find((f) => f.defId === 'dbA')!;
      const hits = r.events.filter((e) => e.type === 'effect' && e.effect === 'thundergod');
      expect(hits.every((e) => e.t === 8 * 10 && (e as { by: number }).by === holder.id)).toBe(true);
      return hits.length;
    };
    expect(bolts(0)).toBe(SKYWRATH_SPEAR.bolts);
    expect(bolts(3)).toBe(8);
    // A win adds a bolt; a loss doesn't.
    spear.count = 0;
    countThunder(a, { winner: 0 } as never, 0);
    countThunder(a, { winner: 1 } as never, 0);
    expect(spear.count).toBe(1);
  });

  test("Wheat Spike: a surviving holder earns 1 gold and a stack; Giant Spirit God: a stack for a fight with a kill (one a fight)", () => {
    const { a } = setup();
    a.items = [
      { uid: 900, id: 'hornofprosperity', tier: 1, holder: 600 },
      { uid: 901, id: 'direwolfsdevastator', tier: 1, holder: 601 },
    ];
    const fighters = [
      { id: 0, side: 0, items: [{ id: 'hornofprosperity', tier: 1, uid: 900, count: 0 }] },
      { id: 1, side: 0, items: [{ id: 'direwolfsdevastator', tier: 1, uid: 901, count: 0 }] },
      { id: 2, side: 1, items: [] },
      { id: 3, side: 1, items: [] },
    ];
    const kill = (by: number, target: number) => ({ t: 1, type: 'effect', effect: 'x', by, target, damage: 50, hp: 0 });
    // Wolf kills two (still one stack); horn holder survives.
    const gold = a.gold;
    countDawnStacks(a, { fighters, events: [kill(1, 2), { t: 1, type: 'death', id: 2 }, kill(1, 3), { t: 1, type: 'death', id: 3 }] } as never, 0);
    expect([a.items[0].count, a.items[1].count, a.gold - gold]).toEqual([1, 1, 1]);
    // Horn holder dies, wolf kills nothing: no change.
    countDawnStacks(a, { fighters, events: [{ t: 1, type: 'death', id: 0 }] } as never, 0);
    expect([a.items[0].count, a.items[1].count, a.gold - gold]).toEqual([1, 1, 1]);
  });

  test('the stacks: +5% attack speed (horn), +5% damage (wolf); base stats as given', () => {
    const base = { atk: 100, ap: 100, hp: 1000, attackSpeed: 1, damageAmp: 0 } as never;
    expect(applyMods(base, ITEMS.hornofprosperity.mods(1)).attackSpeed).toBeCloseTo(1.15);
    expect(ITEMS.hornofprosperity.counted!(3)).toEqual([{ stat: 'attackSpeed', add: 0.15000000000000002 }]);
    expect(applyMods(base, ITEMS.direwolfsdevastator.mods(1))).toMatchObject({ atk: 125, ap: 125, hp: 1100 });
    expect(ITEMS.direwolfsdevastator.counted!(2)).toEqual([{ stat: 'damageAmp', add: 0.1 }]);
    expect(ITEMS.hornofprosperity.counted!(0)).toEqual([]);
    // Enhanced versions.
    expect(applyMods(base, ITEMS['skywrathspear+'].mods(1))).toMatchObject({ atk: 125, ap: 125 });
    expect(applyMods(base, ITEMS['hornofprosperity+'].mods(1)).attackSpeed).toBeCloseTo(1.25);
    expect(applyMods(base, ITEMS['direwolfsdevastator+'].mods(1))).toMatchObject({ atk: 135, ap: 135, hp: 1250 });
  });

  test('Supreme Crown: handed out at 10 only, on top of the 3 random items', () => {
    const { state, a } = setup();
    for (let i = 2; i < 10; i++) a.board[10 + i] = { uid: 610 + i, defId: IDS[i], star: 1 };
    a.board[4] = null;
    a.board[5] = { uid: 609, defId: 'dbB', star: 1 };
    // 6 of them: 3 items, no crown.
    const six = a.board.map((u) => (u && ['dbA', 'dbB', 'dbC', 'dbD', 'dbE', 'dbF'].includes(u.defId) ? u : null));
    const all = a.board;
    a.board = six;
    expect(playerTraits(a).dawnbreaker).toBe(3);
    syncItems(state, a);
    expect(a.items.map((i) => i.id).sort()).toEqual(['direwolfsdevastator', 'hornofprosperity', 'skywrathspear']);
    a.board = all;
    expect(playerTraits(a).dawnbreaker).toBe(4);
    syncItems(state, a);
    expect(a.items.map((i) => i.id).sort()).toEqual(['direwolfsdevastator', 'hornofprosperity', 'skywrathspear', 'supremecrown']);
    syncItems(state, a);
    expect(a.items.length).toBe(4); // only once
  });

  test("Supreme Crown's stats, +150% damage, and every attack splashes 200% adaptive on the target and around it", () => {
    const base = { atk: 100, ap: 100, hp: 1000 } as never;
    expect(applyMods(base, ITEMS.supremecrown.mods(1))).toMatchObject({ atk: 280, ap: 280, hp: 6000 });
    expect(applyMods(base, ITEMS['supremecrown+'].mods(1))).toMatchObject({ atk: 370, ap: 370, hp: 6250 });
    expect(ITEMS.supremecrown.unique!(1)).toEqual([{ stat: 'damageAmp', add: 1.5 }]);
    expect(ITEMS['supremecrown+'].unique!(1)).toEqual([{ stat: 'damageAmp', add: 1.5 }]);
    expect(ITEMS.supremecrown.supreme).toEqual({ splash: SUPREME_CROWN.splash, radius: 1 });
    // In a fight: each of its attacks is followed by a splash on its target.
    const { state, a, b } = setup();
    for (let i = 2; i < 10; i++) a.board[12 + i] = { uid: 610 + i, defId: IDS[i], star: 1 };
    syncItems(state, a);
    a.items.find((i) => i.id === 'supremecrown')!.holder = 600;
    const r = simulateCombat({ rng: 2 }, a, b);
    const holder = r.fighters.find((f) => f.defId === 'dbA')!;
    const attacks = r.events.filter((e) => e.type === 'attack' && e.id === holder.id) as { t: number; target: number }[];
    const splashes = r.events.filter((e) => e.type === 'effect' && e.effect === 'supreme' && e.by === holder.id) as { t: number; target: number }[];
    expect(attacks.length).toBeGreaterThan(0);
    for (const at of attacks) expect(splashes.some((s) => s.t === at.t && s.target === at.target)).toBe(true);
  });
});
