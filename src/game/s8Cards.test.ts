import { expect, test } from 'bun:test';
import { applyAction } from './actions';
import { simulateCombat } from './combat';
import { POWER_CARD_ROUNDS } from './config';
import { createGame, resolveCombat, startRound } from './game';
import { fieldStats } from './inventory';
import { saddle } from './mount';
import { BLESSINGS_S8, GLACIAL_CHARGE, POWER_CARDS, SEAL_DISPEL, SYNERGY_CARDS, TITAN_UPLINK } from './powerCards';
import { syncPlayer } from './sync';
import { playerTraits, TITAN } from './traits';
import { UNIT_BY_ID } from './units';

const seats = [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' }));
function s8() {
  const state = createGame(5, seats, 'commander', 8);
  for (const p of state.players) {
    p.board.fill(null);
    p.bench.fill(null);
    p.items = [];
  }
  return state;
}
const card = (id: string) => [{ id, tier: 'purple' as const }];

test("season 7's faction cards are season 7 only; Neon Zenith has a card per season", () => {
  for (const id of ['valorsEmbrace', 'astralJudgement', 'crushingClaw', 'gustiwanaUnbound', 'quakingBlow', 'cycloneSigil', 'backlineBreach', 'demonicWrath', 'forkedLightning', 'virtuoso', 'abyssalSmash', 'vengefulAegis']) expect(POWER_CARDS[id].seasons).toEqual([7]);
  for (const id of ['sealDispel', 'titanUplink', 'kindredFlames', 'glacialCharge']) expect(POWER_CARDS[id].seasons).toEqual([8]);
  expect(POWER_CARDS.neonZenith.chestTriggers!.purple!.map((t) => t.unit)).toEqual(['gourd', 'alice']);
  expect(POWER_CARDS.neonZenith8.chestTriggers!.purple!.map((t) => [t.level, t.unit])).toEqual([[8, 'altus8'], [9, 'valentina']]);
});

test('Seal Dispel: Dawnbreaker items owned and yet to come get the charges, once each', () => {
  const state = s8();
  const [a] = state.players;
  a.items.push({ uid: 1, id: 'skywrathspear', tier: 1, holder: null, count: 2 });
  a.powerOffer = { tier: 'purple', cards: ['sealDispel'], rerolls: 0 };
  expect(applyAction(state, a.id, { type: 'pickPower', card: 'sealDispel' }).ok).toBe(true);
  expect(a.items[0].count).toBe(2 + SEAL_DISPEL);
  a.items.push({ uid: 2, id: 'hornofprosperity', tier: 1, holder: null }, { uid: 3, id: 'supremecrown', tier: 1, holder: null });
  syncPlayer(state, a);
  syncPlayer(state, a); // once only
  expect(a.items.map((i) => i.count)).toEqual([2 + SEAL_DISPEL, SEAL_DISPEL, undefined]); // the crown has no counter
});

test('Titan Uplink: the super mecha gains 10% of every other Titan\'s attack, magic attack and max HP', () => {
  const state = s8();
  const [a] = state.players;
  a.board[TITAN.platform] = { uid: 1, defId: 'hellcat', star: 1 };
  a.board[0] = { uid: 2, defId: 'grok', star: 1 };
  a.board[1] = { uid: 3, defId: 'bruno', star: 1 };
  const levels = playerTraits(a);
  const plain = fieldStats(a, levels);
  a.powerCards = card('titanUplink');
  const up = fieldStats(a, levels);
  for (const k of ['atk', 'ap', 'hp'] as const) {
    expect(up.get(1)![k] - plain.get(1)![k]).toBe(Math.round((plain.get(2)![k] + plain.get(3)![k]) * TITAN_UPLINK));
    expect(up.get(2)![k]).toBe(plain.get(2)![k]); // off the platform: nothing
  }
});

test('Glacial Charge: a riding Frost Rider deals 10% more damage and gains 5% max HP', () => {
  const state = s8();
  const [a] = state.players;
  a.board[2] = { uid: 1, defId: 'kupa', star: 1 };
  a.board[saddle(2)] = { uid: 2, defId: 'irina8', star: 1 };
  const levels = playerTraits(a);
  expect(levels.frostrider).toBeGreaterThan(0);
  const plain = fieldStats(a, levels).get(2)!;
  a.powerCards = card('glacialCharge');
  const up = fieldStats(a, levels).get(2)!;
  expect(up.damageAmp - plain.damageAmp).toBeCloseTo(GLACIAL_CHARGE.damage);
  expect(up.hp).toBe(plain.hp + Math.round(plain.hp * GLACIAL_CHARGE.hp));
});

test('Kindred Flames: Fairy Tail heroes cast more often (each cast gives the others mana)', () => {
  const ids = ['kf1', 'kf2'];
  for (const id of ids) UNIT_BY_ID[id] = { ...UNIT_BY_ID.val, id, name: id, traits: ['fairytail'], seasons: [8] };
  try {
    const casts = (cards: ReturnType<typeof card> | undefined) => {
      const state = s8();
      const [a, b] = state.players;
      ids.forEach((id, k) => (a.board[k] = { uid: 10 + k, defId: id, star: 1 }));
      b.board[3] = { uid: 20, defId: 'grok', star: 3 };
      a.powerCards = cards;
      const r = simulateCombat({ rng: 1 }, a, b);
      return r.events.filter((e) => (e.type === 'skill' || e.type === 'cast') && r.fighters.find((f) => f.id === e.id)?.side === 0).length;
    };
    expect(casts(card('kindredFlames'))).toBeGreaterThan(casts(undefined));
  } finally {
    for (const id of ids) delete UNIT_BY_ID[id];
  }
});

test('Blessing II: II-3 deals only synergy cards, purple, in either season (only that season\'s)', () => {
  for (const season of [7, 8] as const) {
    const st = createGame(3, seats, 'blessing2', season);
    while (st.round < POWER_CARD_ROUNDS[1]) {
      resolveCombat(st);
      startRound(st);
      const p = st.players[0];
      if (p.powerOffer && st.round < POWER_CARD_ROUNDS[1]) applyAction(st, p.id, { type: 'pickPower', card: p.powerOffer.cards[0] });
    }
    const p = st.players[0];
    if (p.powerOffer?.round !== POWER_CARD_ROUNDS[1]) applyAction(st, p.id, { type: 'pickPower', card: p.powerOffer!.cards[0] });
    const offer = p.powerOffer!;
    expect(offer.tier).toBe('purple');
    p.powerOffer!.rerolls = -100;
    const shown = new Set(offer.cards);
    while (applyAction(st, p.id, { type: 'rerollPower', slot: 0 }).ok) shown.add(p.powerOffer!.cards[0]);
    expect([...shown].every((id) => SYNERGY_CARDS.includes(id) && (POWER_CARDS[id].seasons ?? [season]).includes(season))).toBe(true);
    expect(shown.has(season === 8 ? 'titanUplink' : 'valorsEmbrace')).toBe(true);
  }
});

test("season 8 Badges: a Blessing's orb and set hero, purple, no equipment", () => {
  for (const [t, [hero]] of Object.entries(BLESSINGS_S8)) {
    const state = s8();
    const [a] = state.players;
    a.mistOrbs = [];
    const id = `${t}Badge8`;
    expect(POWER_CARDS[id].tiers).toEqual(['purple']);
    a.powerOffer = { tier: 'purple', cards: [id], rerolls: 0 };
    expect(applyAction(state, a.id, { type: 'pickPower', card: id }).ok).toBe(true);
    expect(a.mistOrbs!.map((o) => o.trait)).toEqual([t]);
    expect([...a.bench, ...a.board].filter((u) => u?.defId === hero)).toHaveLength(1);
    expect(a.items).toHaveLength(0);
    expect(a.itemOffer ?? []).toHaveLength(0);
  }
});

test('Emergency Rift in season 8 (the grave offers all 3 Plane Wanderers): waits for the pick, then gives a different one', () => {
  const state = s8();
  const [a] = state.players;
  a.powerOffer = { tier: 'purple', cards: ['emergencyRift'], rerolls: 0 };
  expect(applyAction(state, a.id, { type: 'pickPower', card: 'emergencyRift' }).ok).toBe(true);
  const offer = a.rewardOffer!.necromancer;
  expect(offer).toHaveLength(3);
  expect([...a.bench, ...a.board].every((u) => !u || UNIT_BY_ID[u.defId])).toBe(true);
  expect(a.rift!.defId).toBeUndefined();
  expect(applyAction(state, a.id, { type: 'pickReward', trait: 'necromancer', unit: offer[0] }).ok).toBe(true);
  expect(a.rift!.defId).not.toBe(offer[0]);
  expect(offer).toContain(a.rift!.defId!);
  expect([...a.bench, ...a.board].filter((u) => u?.defId === a.rift!.defId)).toHaveLength(1);
});
