import { defenseMult } from '../game/combat';
import { MAX_LEVEL } from '../game/config';
import { skillIcon } from './skillIcons';
import { raisedTier } from '../game/treasure';
import { nextFullHouses } from '../game/tierShop';
import { ritualCopyBlock, ritualLeft, ritualOfferBlock } from '../game/ritual';
import { scoutBlock } from '../game/scout';
import { canTake } from '../game/box';
import { ALTAR_REWARD_SVGS } from './icons/altarRewards';
import { svgImg } from './icons';
import { WHEEL_SVGS } from './icons/wheel';
import { CURRENT_SEASON, type Season, SEASONS, seasonOf, traitInSeason, unitInSeason } from '../game/seasons';
import { ALTAR_REWARD_BY_ID, altarCharges, DEMON_ALTAR_KEYS, nextAltarRound, type DemonAltarKey } from '../game/demonAltar';
import { COMMANDER_CARD_SVGS } from './icons/commanderCards';
import { COMMANDER_SVGS } from './icons/commanders';
import { coreHolder, ESSENCE_ROLES, essenceBlock, essenceMods, essenceRoles } from '../game/essence';
import { ESSENCE_CORE, baseItemOf, canEnhance, enhancedId } from '../game/items';
import type { TraitLevels } from '../game/traits';
import { bloodBlock, bloodStars } from '../game/blood';
import { blessBlock, blessedUnit } from '../game/twilight';
import { rewardText } from '../game/traits/format';
import { claimable } from '../game/freya';
import { shopPrice } from '../game/shop';
import { autoHalo, beastOf, beastStar, LUKAS, cardFace, COMMANDERS, enhanceValues, FREYA, MARKS, TERMS, markedUid, markKinds, PACQUIAO, powersOf, type MarkKind } from '../game/commanders';
import { cardTiers, DEATH_ORACLE, TURRET_OF_GUARDIANS, interestCapOf, offeringShareOf, POWER_CARDS, canRerollPower, powerCardName, ROGUE_MERCENARY, shopOdds, SIGNATURE } from '../game/powerCards';
import { COMMANDER_CARD_ROUND, POWER_CARD_ROUNDS, powerRoundsOf, WHEEL_RULES, POWER_TIERS, BASE_REWARD, baseReward, POOL_SIZE, CREEP_ROUND, MAX_INTEREST, stageOf, WIN_GOLD, isMonsterRound, REROLL_COST, roman, roundAt, roundLabel, STAGE_ONE_ROUNDS, STAGE_ROUNDS, stageRound, START_HP, TICKS_PER_SECOND, MAX_COMBAT_TICKS, OVERTIME_TICKS } from '../game/config';
import { type AuraGrant, auraGrants, effectiveTier, fieldLeaders, fieldStats, heldBy, leadsOf } from '../game/inventory';
import { cardItem, EQUIPMENT_GROUPS, giftDamage, isItemCard, ITEMS, plunderDamage, type ItemDef } from '../game/items';
import { MIRROR } from '../game/mirror';
import { canDuplicate, DUPLICATOR } from '../game/duplicator';
import { canUseEnhancer, ENHANCER } from '../game/enhancer';
import { gloveBlock, gloveClass, GLOVES, gloveText } from '../game/gloves';
import { MIST_WARES, mistCoins } from '../game/mistShop';
import { feedBlock, nextFeed } from '../game/beast';
import { ALTAR_KEYS, altarOf, altarStatus, nextTier, offerBlock, type AltarKey } from '../game/altar';
import { orbOptions } from '../game/orb';
import { SKILLS, type SkillDef } from '../game/skills';
import { copiesOf, findCopies, mergeSize } from '../game/merge';
import { MAX_ITEMS_PER_UNIT } from '../game/config';
import { boardCount, commanderGold, freeSlotCount, heroCapOf, interest, interestOf, paydayGold, roundIncome, streakBonus, levelUpCost, xpToNext } from '../game/player';
import { adaptiveType, attackInterval, type DamageType, type StatKey, type StatMod, type Stats } from '../game/stats';
import { blessedTraits, fieldedMistOrbs, MECHA_TEXT, orbTraits, playerTraitCounts, playerTraits, traitCounts, traitLevel, TRAITS, unitStats } from '../game/traits';
import type { BotLevel, BoxPrize, GameState, Item, Player, PowerTier, Unit, UnitDef, WheelRule } from '../game/types';
import { UNIT_BY_ID, UNITS, unitPrice } from '../game/units';
import { portraitHtml } from './portraits';
import { gloveIcon, itemIcon } from './itemIcons';
import { commanderCardIcon, commanderIcon, powerCardIcon } from './commanderIcons';
import { bearerBadgeHtml, hex, leaderBadgeHtml, TRAIT_BADGES, traitBadgeHtml } from './traitBadges';

// Pure HTML builders. No state, no DOM access: app.ts decides what to show.

export const traitNames = (ids: string[], sep = ', ') => ids.map((id) => TRAITS[id].name).join(sep);
const isChosen = (chosen: Record<string, string>, defId: string) => Object.values(chosen).includes(defId);

// Traits with at least one unit on the board, active first: icon plus count/next breakpoint.
// The board's synergy list: a grid of icon + count tiles (name in the tooltip). Active ones in full,
// inactive ones dimmed. Bearers (the Pyre Offering's, a Plane Wanderer) count as active while their
// trait is, so they sit with the active ones rather than at the bottom.
export function traitsPanelHtml(p: Player): string {
  const tile = (cls: string, attr: string, title: string, icon: string, count: string) =>
    `<button class="trait-tile${cls}" ${attr} title="${title}">
        <span class="trait-icon">${icon}</span>
        <span class="trait-count">${count}</span>
      </button>`;
  type Entry = { html: string; active: boolean; lvl: number; n: number; bearer: boolean };
  const entries: Entry[] = Object.entries(playerTraitCounts(p)).map(([id, n]) => {
    const t = TRAITS[id];
    const lvl = traitLevel(id, n);
    const goal = t.breakpoints[lvl] ?? t.breakpoints[t.breakpoints.length - 1];
    const html = tile(lvl ? ' active' : '', `data-trait="${t.id}"`, `${t.name}: ${n}/${goal} (${t.breakpoints.join(' / ')})`, traitBadgeHtml(t.id), `${n}/${goal}`);
    return { html, active: lvl > 0, lvl, n, bearer: false };
  });
  const levels = playerTraits(p);
  const fielded = new Set(p.board.flatMap((u) => (u ? [u.uid] : [])));
  for (const it of p.items) {
    const grant = ITEMS[it.id].grantsMembership;
    if (it.holder === null || !fielded.has(it.holder) || !grant) continue;
    const active = !!effectiveTier(it, levels);
    const html = tile(` bearer${active ? ' active' : ''}`, `data-bearer="${it.uid}"`, `${ITEMS[it.id].name} bearer`, bearerBadgeHtml(grant.trait), '1/1');
    entries.push({ html, active, lvl: 0, n: 0, bearer: true });
  }
  // Units that carry a trait's bonuses themselves (e.g. the Plane Wanderer); the tile opens their card.
  for (const u of p.board) {
    const h = u && UNIT_BY_ID[u.defId].honorary;
    if (!u || !h) continue;
    const active = !!levels[h.trait];
    const html = tile(` bearer${active ? ' active' : ''}`, `data-select-unit="${u.uid}"`, `${UNIT_BY_ID[u.defId].name}: ${TRAITS[h.trait].name} bonus, doesn't count`, bearerBadgeHtml(h.trait), '1/1');
    entries.push({ html, active, lvl: 0, n: 0, bearer: true });
  }
  // Active first (traits by level, then their bearers), then the rest by count.
  const tiles = entries
    .sort((a, b) => +b.active - +a.active || +a.bearer - +b.bearer || b.lvl - a.lvl || b.n - a.n)
    .map((e) => e.html)
    .join('');
  // This match's random members (Dragonslayer's 1-gold and 5-gold), so they're known before buying one.
  const onBoard = new Set(p.board.flatMap((u) => (u ? [u.defId] : [])));
  const guests = (p.grants ?? [])
    .map(
      (g) =>
        `<button class="trait-guest${onBoard.has(g.defId) ? ' owned' : ''}" data-unit-info="${g.defId}" title="${UNIT_BY_ID[g.defId].name} is ${TRAITS[g.trait].name} this match">` +
        `${traitBadgeHtml(g.trait)}${portraitHtml(g.defId, 'tiny')}<span class="trait-guest-name">${UNIT_BY_ID[g.defId].name}</span><small>${UNIT_BY_ID[g.defId].tier}g</small></button>`,
    )
    .join('');
  const guestHtml = guests ? `<div class="trait-guests"><small>This match</small>${guests}</div>` : '';
  return `<aside class="traits"><h3>Synergies</h3>${tiles || '<p class="traits-empty">Put heroes on the board to start one.</p>'}${guestHtml}</aside>`;
}

type DescSource = { desc: string; values(): Record<string, string[]>; damage?: SkillDef['damage'] };

// Every level's value of one {placeholder}, `current` (1-based) highlighted; a value given once is the same at every level.
const levelsHtml = (vals: string[], current: number) =>
  vals.map((v, i) => `<span class="${i === current - 1 || (vals.length === 1 && current > 0) ? 'on' : ''}">${v}</span>`).join('<i> / </i>');

// A skill's damage numbers are coloured by damage type: red physical, teal magic, violet adaptive. 'attack' follows
// the hero's basic attack; adaptive shows as what it lands as when the hero's stats are known.
function damageClass(src: DescSource, key: string, attackType: DamageType, s?: Stats): string {
  const kind = src.damage?.[key];
  const type = kind === 'attack' ? attackType : kind === 'adaptive' && s ? adaptiveType(s) : kind;
  return type === 'physical' || type === 'magic' || type === 'adaptive' ? `dmg-${type}` : '';
}

const wrapDamage = (cls: string, html: string) => (cls ? `<em class="${cls}">${html}</em>` : html);

// Fills a trait's, item's or skill's {placeholders} with every level's value; `current` (1-based) is highlighted.
function descHtml(src: DescSource, current: number, attackType: DamageType = 'physical'): string {
  const values = src.values();
  return src.desc.replace(/\{(\w+)\}/g, (_, key: string) => wrapDamage(damageClass(src, key, attackType), levelsHtml(values[key], current)));
}

const STAT_NAMES: Partial<Record<StatKey, string>> = { atk: 'attack', ap: 'magic attack', hp: 'HP', armor: 'armor', mr: 'magic resist' };
const statName = (s: StatKey) => STAT_NAMES[s] ?? s;
const modText = (m: StatMod) => (m.add ? `+${m.add} ${statName(m.stat)}` : `+${Math.round((m.pct ?? 0) * 100)}% ${statName(m.stat)}`);

// "every Cult of Fire unit +122 attack (50% of 243)"
const auraText = (g: AuraGrant) =>
  `every ${TRAITS[g.to].name} unit +${g.amount} ${g.stats.map(statName).join(' and ')} (${Math.round(g.share * 100)}% of ${g.base} ${statName(g.from)})`;

// An item as player `p` sees it: Exclusive Offering raises every Pyre Offering's share.
function shownItem(def: ItemDef, p?: Player): ItemDef {
  const share = baseItemOf(def.id) === 'offering' && p ? offeringShareOf(p) : null;
  if (share === null) return def;
  return { ...def, values: () => ({ ...def.values(), share: def.values().share.map(() => `${Math.round(share * 100)}%`) }) };
}

// Plain text for one tier of an item, for tooltips (as player `p` sees it, when given).
const itemText = (src: ItemDef, tier: number, p?: Player) => {
  const def = shownItem(src, p);
  const values = def.values();
  return def.desc.replace(/\{(\w+)\}/g, (_, key: string) => values[key][tier - 1]);
};

// The items a trait hands out: chips that open the item's own popup, with your tier of each in a game.
function traitItemsHtml(itemIds: string[], p: Player, bare = false): string {
  const grants = auraGrants(p, playerTraits(p));
  const chips = itemIds
    .map((id) => {
      const def = ITEMS[id];
      const owned = p.items.find((it) => baseItemOf(it.id) === id);
      const grant = owned && grants.get(owned.uid);
      const state = bare ? '' : `<small class="item-chip-state">${owned ? `tier ${owned.tier}` : 'not yet'}</small>`;
      return `<li class="${owned ? 'owned' : ''}">
        <button class="item-chip" data-item-info="${def.id}" title="${def.name}: see what it does">${itemIcon(def.id)}<b>${def.name}</b><small>${def.kind}</small>${state}</button>
        ${grant ? `<p class="aura-line">Now: ${auraText(grant)}</p>` : ''}
      </li>`;
    })
    .join('');
  return `<h4>Items</h4><ul class="trait-items">${chips}</ul>`;
}

// Like descHtml, but only one level's numbers: the active one (or the first, muted, while inactive),
// with the next level's value after an arrow. The in-game popup uses it; galleries show every level.
function descNowHtml(src: DescSource, lvl: number): string {
  const values = src.values();
  return src.desc.replace(/\{(\w+)\}/g, (_, key: string) => {
    const vals = values[key];
    const i = Math.min(Math.max(lvl, 1), vals.length) - 1;
    // A '-' level means "not yet": show the first level that has it, muted.
    if (vals[i] === '-') return `<span>${vals.find((v, j) => j > i && v !== '-') ?? '-'}</span>`;
    const next = lvl > 0 && lvl < vals.length && vals[lvl] !== vals[i] ? `<i class="next">→${vals[lvl]}</i>` : '';
    return wrapDamage(damageClass(src, key, 'physical'), `<span class="${lvl > 0 ? 'on' : ''}">${vals[i]}</span>${next}`);
  });
}

// `bare`: no game running (home gallery), so no counts, progress or ownership, just the rules.
// Galleries show one level's numbers at a time; the breakpoint chips pick which (no re-render, see pickLevel).
// Remembered per trait so a re-render keeps the pick.
const LEVEL_PICKS = new Map<string, number>();

// Every level's value of each {placeholder}, one span per breakpoint; CSS shows the picked one.
// A '-' level (not yet) shows the first later level's value, muted.
function descPickHtml(src: DescSource, levels: number): string {
  const values = src.values();
  return src.desc.replace(/\{(\w+)\}/g, (_, key: string) => {
    const vals = values[key];
    const at = (i: number) => vals[Math.min(i, vals.length - 1)];
    const spans = Array.from({ length: levels }, (_, i) => {
      const v = at(i);
      const later = v === '-' ? (vals.find((x, j) => j > i && x !== '-') ?? '-') : null;
      return `<span class="lv lv-${i} ${later ? 'later' : 'on'}">${later ?? v}</span>`;
    }).join('');
    return wrapDamage(damageClass(src, key, 'physical'), spans);
  });
}

// A breakpoint chip was clicked: show that level's numbers in its card. True if it was one.
export function pickLevel(target: HTMLElement): boolean {
  const chip = target.closest<HTMLElement>('[data-lv-pick]');
  const scope = chip?.closest<HTMLElement>('[data-lv]');
  if (!chip || !scope) return false;
  scope.dataset.lv = chip.dataset.lvPick!;
  LEVEL_PICKS.set(scope.dataset.lvTrait!, Number(chip.dataset.lvPick));
  for (const c of scope.querySelectorAll<HTMLElement>('[data-lv-pick]')) c.setAttribute('aria-pressed', String(c === chip));
  return true;
}

type TraitCardOpts = { heading: 'h2' | 'h3'; compact?: boolean; dim?: boolean; bare?: boolean; season?: Season };

// Title plus everything about a trait, measured against the player's units. Shared by the single-trait
// popup (compact: current numbers only) and the galleries (every level) so they never drift apart.
// With `dim`, units the player doesn't have are greyed out; bench ones sit in between.
function traitCardHtml(traitId: string, p: Player, chosen: Record<string, string>, { heading, compact = false, dim = false, bare = false, season = CURRENT_SEASON }: TraitCardOpts): string {
  const t = TRAITS[traitId];
  const n = playerTraitCounts(p)[traitId] ?? 0;
  const lvl = traitLevel(traitId, n);
  const onBoard = new Set(p.board.flatMap((u) => (u ? [u.defId] : [])));
  const onBench = new Set(p.bench.flatMap((u) => (u ? [u.defId] : [])));
  const next = t.breakpoints[lvl];
  const picked = LEVEL_PICKS.get(traitId) ?? Math.max(lvl - 1, 0);
  const bpClass = (i: number) => `${i < lvl ? 'on' : ''}${i === lvl - 1 ? ' current' : ''}`;
  // The in-game popup (compact) shows the active level; galleries let you pick one.
  const bps = compact
    ? t.breakpoints.map((b, i) => `<span class="${bpClass(i)}">${b}</span>`).join('')
    : t.breakpoints
        .map((b, i) => `<button class="lv-pick ${bpClass(i)}" data-lv-pick="${i}" aria-pressed="${i === picked}" title="Show the numbers with ${b}">${b}</button>`)
        .join('');
  // A match's random members (Dragonslayer's) join the list, tagged.
  const granted = new Set((p.grants ?? []).filter((g) => g.trait === traitId).map((g) => g.defId));
  const tile = (u: UnitDef) => {
    const mine = Object.values(p.rewardUnit ?? {}).includes(u.id);
    const where = onBoard.has(u.id) ? 'board' : onBench.has(u.id) ? 'bench' : 'none';
    const chips = [
      ...u.traits.filter((id) => id !== traitId).map((id) => traitChipHtml(id, true)),
      // A bearer unit (e.g. a Plane Wanderer) links to the trait it carries, from its other cards.
      u.honorary && u.honorary.trait !== traitId ? bearerChipHtml(u.honorary, true) : '',
    ].join('');
    const tag = where === 'bench' ? 'bench' : u.shop === false ? (mine ? 'yours' : 'not in shop') : granted.has(u.id) ? 'this match' : '';
    return `<li class="tier-${u.tier}${dim ? ` at-${where}` : ''}${where === 'board' ? ' owned' : ''}" title="${u.name} · ${u.tier}g${where === 'board' ? ' · on your board' : where === 'bench' ? ' · on your bench' : ''}">
        <button class="unit-link" data-unit-info="${u.id}">${portraitHtml(u.id, 'unit-face')}<span class="unit-text"><span class="unit-name">${u.name}</span><span class="unit-sub"><b class="unit-cost">${u.tier}g</b>${tag ? `<small class="unit-tag">${tag}</small>` : ''}</span></span></button>
        <span class="unit-traits">${chips}</span>
      </li>`;
  };
  const byCost = (a: UnitDef, b: UnitDef) => a.tier - b.tier || a.name.localeCompare(b.name);
  const members = UNITS.filter((u) => (u.traits.includes(traitId) || granted.has(u.id)) && unitInSeason(u, season)).sort(byCost);
  const fielded = members.filter((u) => onBoard.has(u.id)).length;
  const units = members.map(tile).join('');
  const bearers = UNITS.filter((u) => u.honorary?.trait === traitId && unitInSeason(u, season)).sort(byCost).map(tile).join('');
  const count = bare ? '' : next ? ` · ${n} / ${next}` : ` · ${n} · max`;
  const desc = compact ? descNowHtml(t, lvl) : descPickHtml(t, t.breakpoints.length);
  return `<${heading} class="trait-title"><span class="trait-icon">${traitBadgeHtml(t.id)}</span> ${t.name} <small>${t.kind}${count}</small></${heading}>
    <div class="lv-scope" data-lv="${picked}" data-lv-trait="${traitId}">
    <div class="trait-bps">${bps}</div>
    <p class="trait-desc">${desc}</p>
    </div>
    ${chosen[traitId] ? `<p class="trait-stacks">👑 This game: <b>${UNIT_BY_ID[chosen[traitId]].name}</b></p>` : ''}
    ${t.leader && !bare ? leaderLineHtml(traitId, p) : ''}
    ${p.orb?.trait === traitId ? `<p class="trait-stacks">🔮 Magic Orb: <b>${UNIT_BY_ID[p.orb.defId].name}</b> counts +1</p>` : ''}
    ${p.twilight?.trait === traitId && blessedUnit(p) ? `<p class="trait-stacks">🌗 Twilight Blessing: <b>${UNIT_BY_ID[blessedUnit(p)!.defId].name}</b> counts +1</p>` : ''}
    ${t.stacks ? stacksHtml(traitId, p, bare) : ''}
    ${unlockHtml(traitId, p)}
    ${t.items ? traitItemsHtml(t.items.pool, p, bare) : ''}
    <h4>Units${dim ? ` <small>${fielded} / ${members.length} on board</small>` : ''}</h4>
    <ul class="trait-units${dim ? ' dim-missing' : ''}">${units}</ul>
    ${bearers ? `<h4>Bearers <small>get the bonus, don't count</small></h4><ul class="trait-units${dim ? ' dim-missing' : ''}">${bearers}</ul>` : ''}`;
}

// Locked units of this trait the player has unlocked, and free units waiting for bench room.
function unlockHtml(traitId: string, p: Player): string {
  const unlocked = UNITS.filter((u) => u.locked && u.traits.includes(traitId) && p.unlocked?.includes(u.id));
  const waiting = (p.gifts ?? []).filter((id) => UNIT_BY_ID[id].traits.includes(traitId));
  return [
    ...unlocked.map((u) => `<p class="trait-stacks">🔓 <b>${u.name}</b> is in your shop now</p>`),
    waiting.length ? `<p class="trait-stacks">🎁 Waiting for bench room: <b>${waiting.map((id) => UNIT_BY_ID[id].name).join(', ')}</b></p>` : '',
  ].join('');
}

// A counting trait's number, and its rewards: done, or how far off.
function stacksHtml(traitId: string, p: Player, bare = false): string {
  const rule = TRAITS[traitId].stacks!;
  const n = p.stacks[traitId] ?? 0;
  const claimed = p.rewards?.[traitId] ?? 0;
  const unit = p.rewardUnit?.[traitId];
  const name = bare ? `your ${rule.rewardName ?? 'reward hero'}` : unit ? rewardLabel(UNIT_BY_ID[unit]) : p.rewardOffer?.[traitId] ? 'your pick (choose it at the grave)' : 'offered when it first appears';
  const rewards = (rule.rewards ?? [])
    .map((r, i) => `<li class="${!bare && i < claimed ? 'done' : ''}"><b class="reward-at">${r.at}</b><span>${rewardText(r, name)}${!bare && i < claimed ? ' ✓' : ''}</span></li>`)
    .join('');
  const list = rewards ? `<ul class="stack-rewards">${rewards}</ul>` : '';
  // Outside a game there's no counter: just the milestones.
  if (bare) return list ? `<h4>${rule.label} rewards</h4>${list}` : '';
  return `<p class="trait-stacks">${rule.label}: <b>${n}</b> / ${rule.max}</p>${list}`;
}

// The Mist Shop beside the board, while any Mistbender is fielded: coins, the 3 wares, what's been bought.
// Luo Yi's Essence Altar, beside the board: the hero on it, and what its core gives.
export function essenceAltarHtml(p: Player): string {
  if (!powersOf(p).essence) return '';
  const hero = p.essence?.hero;
  const def = hero ? UNIT_BY_ID[hero.defId] : null;
  const holder = coreHolder(p);
  const body = hero
    ? `<div class="essence-hero">${portraitHtml(hero.defId, 'tiny')}<b>${def!.name}</b> ${starsHtml(hero)}</div>
      <p class="essence-roles">${essenceRoles(p).map((r) => `${traitBadgeHtml(r)} ${ESSENCE_ROLES[r].text}`).join('<br>') || 'No role effect (factions have none).'}</p>
      <p class="essence-holder">🔶 Core ${holder ? `on <b>${UNIT_BY_ID[holder.defId].name}</b>` : 'not on a fielded hero: put it on in 🎒 Equipment'}</p>
      <div class="essence-actions"><button data-action="openEssence">Swap</button><button data-action="essenceOut">Take out</button></div>`
    : `<p class="essence-empty">Empty. Put a hero on it to make an Essence Core.</p>
      <div class="essence-actions"><button class="primary" data-action="openEssence">Put a hero on</button></div>`;
  return `<section class="essence-altar"><h4>⛰️ Essence Altar</h4>${body}</section>`;
}

// What the core is giving now, for its item popup.
function essenceFacts(p: Player): string[] {
  const hero = p.essence?.hero;
  if (!hero) return [];
  const show: Partial<Record<string, string>> = { hp: 'HP', atk: 'attack', ap: 'magic attack', armor: 'armor', mr: 'magic resist' };
  const flat = new Map<string, number>();
  for (const m of essenceMods(p)) if (m.add && show[m.stat]) flat.set(m.stat, (flat.get(m.stat) ?? 0) + m.add);
  return [
    `Essence of <b>${UNIT_BY_ID[hero.defId].name} ${starsHtml(hero)}</b>${p.essence!.items.length ? ` and its ${p.essence!.items.map((i) => itemIcon(i.id)).join('')}` : ''}.`,
    [...flat].map(([k, v]) => `+${Math.round(v)} ${show[k]}`).join(', ') + (p.essence!.items.length ? ', and a share of the items\' other stats' : '') + '.',
    ...essenceRoles(p).map((r) => `${traitBadgeHtml(r)} ${ESSENCE_ROLES[r].text}.`),
  ];
}

export function essencePickHtml(p: Player): string {
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u && !essenceBlock(p, u.uid) ? [u] : []))
    .map((u) => {
      const def = UNIT_BY_ID[u.defId];
      const roles = def.traits.filter((t) => ESSENCE_ROLES[t]);
      return `<button class="chip" data-action="essenceIn" data-unit="${u.uid}" title="${roles.map((r) => `${TRAITS[r].name}: ${ESSENCE_ROLES[r].text}`).join('. ') || 'No role effect'}">${def.name} ${starsHtml(u)} <small>${roles.map((t) => traitBadgeHtml(t)).join('')}</small></button>`;
    });
  return modalHtml(
    'closeEssence',
    'trait-popup',
    `<h2 class="trait-title">⛰️ Essence Altar</h2>
    <p class="trait-desc">The hero leaves your board and becomes the Essence Core (its items go in with it). Whoever holds the core gets ${Math.round((powersOf(p).essence?.share ?? 0) * 100)}% of the hero's HP, attack, magic attack, armor, magic resist and items' stats, plus an effect for each of its roles. ${p.essence?.hero ? `${UNIT_BY_ID[p.essence.hero.defId].name} comes back to the picked hero's place.` : ''}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No hero to put on.</p>'}</div>`,
  );
}

export function sideShopsHtml(p: Player): string {
  const t = TRAITS.mistbender;
  if (!p.mistShop || !p.board.some((u) => u && UNIT_BY_ID[u.defId].traits.includes(t.id))) return '';
  const coins = mistCoins(p);
  const wares = p.mistShop
    .map((id, slot) => {
      const w = MIST_WARES[id];
      return `<button class="mist-ware" data-action="mistBuy" data-slot="${slot}" ${coins < w.price ? 'disabled' : ''} title="${w.desc}">
        <span class="mist-ware-icon">${w.icon}</span>
        <span class="mist-ware-name">${w.name}</span>
        <b class="mist-ware-price">${w.price}</b>
      </button>`;
    })
    .join('');
  const owned = [
    p.mistBonus?.atk ? `🗡️ +${Math.round(p.mistBonus.atk * 100)}% atk & ap` : '',
    p.mistBonus?.def ? `🛡️ +${Math.round(p.mistBonus.def * 100)}% def` : '',
    ...(p.mistOrbs ?? []).map((o) => {
      const holder = [...p.board, ...p.bench].find((u) => u?.uid === o.holder);
      return `${traitBadgeHtml(o.trait)} ${holder ? `on ${UNIT_BY_ID[holder.defId].name}` : 'in inventory: put it on in 🎒 Equipment'}`;
    }),
  ].filter(Boolean);
  return `<section class="side-shop">
    <button class="side-shop-head" data-trait="${t.id}">${traitBadgeHtml(t.id)} ${t.sideShop!.title}</button>
    <p class="side-shop-coins"><b>${coins}</b> ${t.stacks?.label ?? ''}</p>
    <div class="mist-wares">${wares}</div>
    ${owned.length ? `<p class="mist-owned">${owned.join(' · ')}</p>` : ''}
  </section>`;
}

// The pick for a Mist ware that needs one: one of your units (Mirror), or a faction / role (orbs).
export function mistChoiceHtml(p: Player, slot: number, season: Season): string {
  const w = MIST_WARES[p.mistShop![slot]];
  const options =
    w.choose === 'unit'
      ? [...p.board, ...p.bench]
          .flatMap((u) => (u && UNIT_BY_ID[u.defId].shop !== false ? [u] : []))
          .map((u) => `<button class="chip" data-action="mistPick" data-choice="${u.uid}">${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}</button>`)
      : orbTraits(season, w.choose).map((t) => `<button class="chip" data-action="mistPick" data-choice="${t}">${traitBadgeHtml(t)} ${TRAITS[t].name}</button>`);
  return modalHtml(
    'closeMistPick',
    'trait-popup',
    `<h2 class="trait-title">${w.icon} ${w.name} <small>${w.price} Mist coins</small></h2>
    <p class="trait-desc">${w.desc}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">Nothing to pick.</p>'}</div>`,
  );
}

// A reward unit by its role icon and name: the names are new to the player, the role icons aren't.
function rewardLabel(def: UnitDef): string {
  const roles = def.traits.filter((id) => TRAITS[id].kind === 'role').map((id) => traitBadgeHtml(id));
  return `${roles.join('') || (def.honorary ? bearerBadgeHtml(def.honorary.trait) : '🎁')} ${def.name}`;
}

// The grave beside the board: every counting trait with rewards, once it has shown up this game.
// It names the reward unit rolled for this player (e.g. their Plane Wanderer), which opens its card,
// so they can decide early whether it's worth building toward.
export function graveHtml(p: Player): string {
  return Object.entries(p.stacks)
    .filter(([id]) => TRAITS[id].stacks?.rewards)
    .map(([id, n]) => {
      const rule = TRAITS[id].stacks!;
      const next = rule.rewards![p.rewards?.[id] ?? 0];
      const reward = p.rewardUnit?.[id] ? UNIT_BY_ID[p.rewardUnit[id]] : null;
      const grave = `<button class="grave" data-trait="${id}" title="${TRAITS[id].name}: ${rule.label.toLowerCase()}">
        <span class="grave-icon">${traitBadgeHtml(id)}</span>
        <b class="grave-count">${n}</b>
        <small>${next ? `next ${next.at}: ${'star' in next ? '★'.repeat(next.star) : rewardText(next, '')}` : 'complete'}</small>
        ${reward ? `<span class="grave-unit" data-unit-info="${reward.id}" title="Your reward unit: click to see it">${rewardLabel(reward)}</span>` : ''}
      </button>`;
      // Still to pick (the offer): a button beside the grave opens the choice. Not inside it: the grave opens its trait.
      const offer = p.rewardOffer?.[id];
      return offer
        ? `<div class="grave-wrap">${grave}<button class="grave-choose primary" data-action="openRewardPick" data-pick-trait="${id}" title="Pick your reward unit: one of ${offer.length}">🧭 Choose (${offer.length})</button></div>`
        : grave;
    })
    .join('');
}

// The reward-unit choice (the Necromancer's Plane Wanderer): a card per option, with its role, 1★ stats and
// skill, and a button to take it. Its full card opens from the name.
export function rewardPickHtml(p: Player, traitId: string): string {
  const offer = p.rewardOffer?.[traitId] ?? [];
  const rule = TRAITS[traitId].stacks!;
  const at = rule.rewards!.find((r) => 'star' in r)?.at ?? 0;
  const cards = offer.map((id) => {
    const def = UNIT_BY_ID[id];
    const s = unitStats(def, 1);
    const chips = def.traits.map((t) => `<span class="rp-chip">${traitBadgeHtml(t)} ${TRAITS[t].name}</span>`).join('');
    const honorary = def.honorary ? `<span class="rp-chip muted">${bearerBadgeHtml(def.honorary.trait)} ${TRAITS[def.honorary.trait].name} bonus</span>` : '';
    const stat = (label: string, value: string) => `<div class="rp-stat"><small>${label}</small><b>${value}</b></div>`;
    const skill = def.skill
      ? `<section class="rp-skill">
          <h4>${skillIcon(def.skill)} ${SKILLS[def.skill].name}</h4>
          <p>${descHtml(SKILLS[def.skill], 0, def.attackType)}</p>
        </section>`
      : '';
    return `<article class="rp-card">
      <header class="rp-head">
        ${portraitHtml(id, 'rp-face')}
        <div class="rp-id">
          <h3>${def.name}</h3>
          <div class="rp-chips">${chips}${honorary}</div>
        </div>
      </header>
      <div class="rp-stats" aria-label="1-star stats">
        ${stat('HP', String(Math.round(s.hp)))}
        ${stat('Attack', String(Math.round(s.atk)))}
        ${stat('Armor / MR', `${s.armor} / ${s.mr}`)}
        ${stat('Range', def.range <= 1 ? 'Melee' : String(def.range))}
      </div>
      ${skill}
      <footer class="rp-actions">
        <button class="rp-more" data-unit-info="${id}">Full card</button>
        <button class="rp-take" data-action="pickReward" data-trait="${traitId}" data-unit="${id}" aria-label="Choose ${def.name}">Choose</button>
      </footer>
    </article>`;
  });
  return modalHtml(
    'closeRewardPick',
    'reward-pick',
    `<header class="rp-title">
      <h2>${traitBadgeHtml(traitId)} Choose your Plane Wanderer</h2>
      <p>Joins you at <b>${at} ${rule.label.toLowerCase()}</b>, then rises with the grave. Takes no board slot. The choice is for the whole game.</p>
    </header>
    <div class="rp-cards" style="--rp-n: ${Math.max(1, cards.length)}">${cards.join('')}</div>`,
  );
}

// Who leads a trait on the player's board right now.
function leaderLineHtml(traitId: string, p: Player): string {
  const leader = TRAITS[traitId].leader!;
  const uids = fieldLeaders(p, playerTraits(p))[traitId] ?? [];
  const names = uids
    .map((uid) => p.board.find((x) => x?.uid === uid))
    .filter((u) => !!u)
    .map((u) => `${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}`);
  return `<p class="trait-stacks">${leaderBadgeHtml(traitId)} ${leader.title}: <b>${names.length ? names.join(', ') : 'none yet'}</b></p>`;
}

// Modal shell: backdrop and × both fire `closeAction`.
// `scrollKey` names the dialog's scroll position so re-renders keep it (see app.ts); defaults to the close action.
const modalHtml = (closeAction: string, className: string, body: string, scrollKey = closeAction) =>
  `<div class="overlay" data-action="${closeAction}"><div class="dialog modal ${className}" data-keep-scroll="${scrollKey}">
    <button class="close" data-action="${closeAction}" aria-label="Close">×</button>
    ${body}
  </div></div>`;

// `live`: in a game, so show current numbers only and grey out the units the player doesn't have.
export function traitDetailHtml(traitId: string, p: Player, chosen: Record<string, string>, live = true, season: Season = CURRENT_SEASON): string {
  return modalHtml('closeTrait', 'trait-popup', traitCardHtml(traitId, p, chosen, { heading: 'h2', compact: live, dim: live, season }));
}

// Like a trait chip, for a unit that carries a trait's bonus without being a member.
const bearerChipHtml = (h: { trait: string }, mini = false) =>
  `<button class="trait-chip bearer-chip${mini ? ' mini' : ''}" data-trait="${h.trait}" title="Gets the ${TRAITS[h.trait].name} bonus, doesn't count">${bearerBadgeHtml(h.trait)}${mini ? '' : ` ${TRAITS[h.trait].name} bearer`}</button>`;

// A small button naming a trait; clicking it opens that trait's popup.
// `mini`: badge only (the name is in the tooltip).
const traitChipHtml = (id: string, mini = false) =>
  `<button class="trait-chip${mini ? ' mini' : ''}" data-trait="${id}" title="${TRAITS[id].name}">${traitBadgeHtml(id)}${mini ? '' : ` ${TRAITS[id].name}`}</button>`;

export type GalleryTab = 'cards' | 'grid' | 'deck';

// Every trait in the game: as cards (factions then roles), or as a role x faction grid
// showing which units sit at each crossing.
export function galleryHtml(p: Player, chosen: Record<string, string>, tab: GalleryTab = 'cards', tiers?: (PowerTier | null)[], cardTier: PowerTier = 'blue', wheel?: WheelRule, season: Season = CURRENT_SEASON): string {
  const label = { cards: 'Synergies', grid: 'Crossovers', deck: 'Cards' };
  const tabs = (['cards', 'grid', 'deck'] as const)
    .map((t) => `<button class="gallery-tab${t === tab ? ' on' : ''}" data-action="galleryTab" data-tab="${t}">${label[t]}</button>`)
    .join('');
  const body =
    tab === 'grid' ? crossoverGridHtml(p, season)
    : tab === 'deck' ? cardGalleryHtml(p, cardTier, tiers, wheel)
    : traitJumpHtml(season) + gallerySection(p, chosen, 'faction', 'Factions', true, season) + gallerySection(p, chosen, 'role', 'Roles', true, season);
  // Each tab keeps its own scroll position.
  return modalHtml('closeGallery', 'gallery', `<h2>📖 Synergies</h2><nav class="gallery-tabs">${tabs}</nav>${body}`, `gallery-${tab}`);
}

// The Cards tab: every power card (each tier) and every commander card (both faces). The player's own are
// marked: the power cards they hold, their commander's card, the commander card they took.
function cardGalleryHtml(p: Player, shown: PowerTier, tiers?: (PowerTier | null)[], wheel?: WheelRule): string {
  const rounds = powerRoundsOf(wheel);
  const tierName = (t: PowerTier) => `${t[0].toUpperCase()}${t.slice(1)}`;
  const plan = tiers?.length
    ? `<p class="meta">This match: ${rounds.map((r, i) => { const t = tiers[i]; return t ? `${roundLabel(r)} <span class="tier-${t} tier-text">★ ${tierName(t)}</span>` : `${roundLabel(r)} commander card`; }).join(' · ')}</p>`
    : '';
  // One tier at a time (pills switch): every card offered at it, with that tier's numbers. A card offered at several
  // tiers shows under each (with its numeral); one offered at a single tier, only there (no numeral).
  const count = (t: PowerTier) => Object.values(POWER_CARDS).filter((c) => cardTiers(c.id).includes(t)).length;
  const pills = POWER_TIERS.map(
    (t) => `<button class="card-tier-pill tier-${t}${t === shown ? ' on' : ''}" data-action="cardTier" data-tier="${t}">★ ${tierName(t)} <small>${count(t)}</small></button>`,
  ).join('');
  const power = [shown].map((t) => {
    const cards = Object.values(POWER_CARDS).filter((c) => cardTiers(c.id).includes(t));
    const entries = cards
      .map((c) => {
        const mine = (p.powerCards ?? []).some((h) => h.id === c.id && h.tier === t);
        const only = cardTiers(c.id).length === 1;
        return `<article class="gallery-card card-entry tier-${t}${mine ? ' mine' : ''}">
          <h3 class="trait-title"><span class="commander-portrait">${powerCardIcon(c.id)}</span><span>${powerCardName(c.id, t)}${mine ? ' <small class="card-mine">Yours</small>' : ''}${only ? ` <small class="card-only tier-text">${tierName(t)} only</small>` : ''}</span></h3>
          <p class="trait-desc">${c.desc(t)}</p>
        </article>`;
      })
      .join('');
    return `<section class="card-tier-section tier-${t}"><div class="gallery-grid">${entries}</div></section>`;
  }).join('');
  const commander = Object.values(COMMANDERS)
    .map((c) => {
      const taken = p.commanderCard === c.id;
      const own = p.commander === c.id;
      return `<article class="gallery-card card-entry tier-gold${taken ? ' mine' : ''}">
        <h3 class="trait-title"><span class="commander-portrait">${commanderCardIcon(c.id)}</span><span>${c.card.name}${taken ? ' <small class="card-mine">Yours</small>' : ''}<br><small>${commanderIcon(c.id)} ${c.name}'s card${own ? ' · your commander' : ''}</small></span></h3>
        <p class="commander-text"><b>On ${c.name}:</b> ${c.card.selfDesc}</p>
        <p class="commander-text"><b>On another commander:</b> ${c.card.otherDesc ?? c.desc}</p>
      </article>`;
    })
    .join('');
  return `<h3 class="gallery-section">Power cards</h3>
    <p class="meta">Picked on ${rounds.map(roundLabel).join(', ')} (I-2 is the commander card instead when the wheel lands on Commander), from the tier the match rolled for that round. A card offered at several tiers is stronger at each (I, II, III).</p>
    ${plan}
    <nav class="card-tier-pills">${pills}</nav>
    ${power}
    <h3 class="gallery-section">Commander cards</h3>
    <p class="meta">Picked on ${roundLabel(COMMANDER_CARD_ROUND)}, only when the wheel lands on Commander. Commander cards count as gold cards. Your own commander's card upgrades its power; another's lends you that power.</p>
    <div class="gallery-grid">${commander}</div>`;
}

// --- Home screen gallery (no game running: nothing is owned) ---

export type HomeTab = 'heroes' | 'commanders' | 'cards' | 'items' | 'synergies' | 'crossovers';
export const HOME_TABS: { id: HomeTab; label: string }[] = [
  { id: 'heroes', label: 'Heroes' },
  { id: 'commanders', label: 'Commanders' },
  { id: 'cards', label: 'Cards' },
  { id: 'items', label: 'Items' },
  { id: 'synergies', label: 'Synergies' },
  { id: 'crossovers', label: 'Crossovers' },
];

// Bot difficulties on the home screen, in order.
export const DIFFICULTIES: { id: BotLevel; label: string; hint: string }[] = [
  { id: 'easy', label: 'Easy', hint: 'Bots buy whatever they can afford and place it anywhere.' },
  { id: 'normal', label: 'Normal', hint: 'Bots build toward traits and star-ups, put tanks in front and manage their gold.' },
];

export function homeHtml(difficulty: BotLevel = 'normal', season: Season = CURRENT_SEASON): string {
  const picks = DIFFICULTIES.map(
    (d) => `<button class="difficulty-btn${d.id === difficulty ? ' on' : ''}" data-action="difficulty" data-level="${d.id}">${d.label}</button>`,
  ).join('');
  return `<div class="home">
    <h1 class="home-title">Autochess</h1>
    <div class="home-buttons">
      <div class="difficulty">
        <small>Bot difficulty</small>
        <div class="difficulty-picks">${picks}</div>
        <p class="difficulty-hint">${DIFFICULTIES.find((d) => d.id === difficulty)!.hint}</p>
      </div>
      <div class="difficulty">
        <small>Season</small>
        <div class="difficulty-picks">${SEASONS.map((s) => `<button class="difficulty-btn${s === season ? ' on' : ''}" data-action="matchSeason" data-season="${s}" aria-pressed="${s === season}">Season ${s}</button>`).join('')}</div>
      </div>
      <button class="primary home-btn" data-action="play">▶ Play</button>
      <button class="home-btn" data-action="openGallery">📖 Gallery</button>
      <button class="home-btn" data-action="openBuilder">🧩 Team Builder</button>
    </div>
  </div>`;
}

// `p` is a blank player: trait cards and unit popups need one, but nothing is on its board.
// Heroes, Synergies and Crossovers show one season at a time (seasons.ts), picked by the season pills.
export function homeGalleryHtml(p: Player, tab: HomeTab, cardTier: PowerTier = 'blue', season: Season = CURRENT_SEASON): string {
  const tabs = HOME_TABS.map((t) => `<button class="gallery-tab${t.id === tab ? ' on' : ''}" data-action="homeTab" data-tab="${t.id}">${t.label}</button>`).join('');
  const seasonal = tab === 'heroes' || tab === 'synergies' || tab === 'crossovers';
  const pills = seasonal
    ? `<nav class="card-tier-pills">${SEASONS.map((s) => `<button class="card-tier-pill season-pill${s === season ? ' on' : ''}" data-action="season" data-season="${s}" aria-pressed="${s === season}">Season ${s}</button>`).join('')}</nav>`
    : '';
  const body =
    tab === 'heroes' ? heroGalleryHtml(season)
    : tab === 'commanders' ? commanderGalleryHtml()
    : tab === 'cards' ? cardGalleryHtml(p, cardTier)
    : tab === 'items' ? itemGalleryHtml()
    : tab === 'crossovers' ? crossoverGridHtml(p, season)
    : traitJumpHtml(season) + gallerySection(p, {}, 'faction', 'Factions', false, season) + gallerySection(p, {}, 'role', 'Roles', false, season);
  return `<div class="dialog gallery home-gallery" data-keep-scroll="home-${tab}${seasonal ? `-s${season}` : ''}">
    <div class="home-gallery-head">
      <button data-action="home">← Back</button>
      <h2>📖 Gallery</h2>
    </div>
    <nav class="gallery-tabs">${tabs}</nav>
    ${pills}
    ${body}
  </div>`;
}

// Every hero a player can own, by cost; then the ones only handed out.
function heroGalleryHtml(season: Season): string {
  const heroes = UNITS.filter((u) => !u.summon && !u.monster && !u.piece && unitInSeason(u, season)).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
  if (!heroes.length) return '<p class="meta">No heroes in this season yet.</p>';
  const card = (u: UnitDef) =>
    `<button class="hero-card tier-${u.tier}" data-unit-info="${u.id}">
      ${portraitHtml(u.id, 'big')}
      <span class="hero-card-cost" title="${u.tier} gold">💰${u.tier}</span>
      <span class="hero-card-text">
        <b>${u.name}</b>
        <span class="hero-card-traits">${u.traits.map((id) => traitBadgeHtml(id)).join('')}</span>
        <small class="hero-card-range" title="${u.range <= 1 ? 'Melee' : `Range ${u.range}`}">${u.range <= 1 ? '⚔️' : `🏹 ${u.range}`}</small>
      </span>
    </button>`;
  const section = (title: string, list: UnitDef[]) =>
    list.length ? `<h3 class="gallery-section">${title}</h3><div class="hero-grid">${list.map(card).join('')}</div>` : '';
  const inShop = heroes.filter((u) => u.shop !== false);
  const tiers = [...new Set(inShop.map((u) => u.tier))];
  return (
    tiers.map((t) => section(`${t} gold`, inShop.filter((u) => u.tier === t))).join('') +
    section('Not in the shop', heroes.filter((u) => u.shop === false))
  );
}

// Tables the UI adds under a glossary term's body (they need trait badges, which the game layer can't draw).
export const TERM_TABLES: Record<string, () => string> = {
  // Titan: the effect each mecha gives the super mecha.
  supermecha: () =>
    Object.entries(MECHA_TEXT)
      .map(([id, { name, desc }]) => `<tr><td>${UNIT_BY_ID[id] ? portraitHtml(id, 'unit-face') : ''} <b>${name}</b></td><td>${desc}</td></tr>`)
      .join(''),
  // Freya: what blessing each role adds at its 2/4/6, and who gets it.
  specialBonus: () =>
    Object.entries(FREYA.enhance.traits)
      .map(([id, t]) => `<tr><td>${traitBadgeHtml(id)} <b>${TRAITS[id].name}</b></td><td class="bonus-val">${enhanceValues(t.mods[0])}</td><td>${t.text}</td><td class="bonus-who">${t.members ? `${TRAITS[id].name}s` : 'All allies'}</td></tr>`)
      .join(''),
  // Luo Yi: the Enhancement Effect each role of the hero on the altar lends the core's holder.
  essenceCore: () =>
    `<tr><td colspan="2"><b>Enhancement Effects</b></td></tr>` +
    Object.entries(ESSENCE_ROLES)
      .map(([id, r]) => `<tr><td>${traitBadgeHtml(id)} <b>${TRAITS[id].name}</b></td><td>${r.text}</td></tr>`)
      .join(''),
};

// A commander's glossary term (the underlined links in its texts), over whatever text opened it.
export function termPopupHtml(id: string): string {
  // A commander's term, or a synergy's (shown with its badge).
  const owner = TERMS[id] ? null : Object.values(TRAITS).find((tr) => tr.terms?.[id]);
  const t = TERMS[id] ?? owner?.terms?.[id];
  if (!t) return '';
  const table = TERM_TABLES[id]?.();
  return modalHtml(
    'closeTerm',
    'term-popup',
    `<h2 class="trait-title">${owner ? `<span class="trait-icon">${traitBadgeHtml(owner.id)}</span>` : t.icon} ${t.title}</h2>
    <div class="term-body">${t.body}</div>
    ${table ? `<table class="bonus-table"><tbody>${table}</tbody></table>` : ''}`,
  );
}

// A commander's two texts, folded: its innate power, and its card (both faces). Native <details> sharing a
// name, so opening one closes the other; no app state needed.
function commanderFoldsHtml(c: (typeof COMMANDERS)[string], scope: string): string {
  const group = `${scope}-${c.id}`;
  return `<div class="commander-folds">
    <details name="${group}"><summary>${commanderIcon(c.id)} Power</summary><p class="commander-text">${c.desc}</p></details>
    <details name="${group}"><summary>${commanderCardIcon(c.id)} Card: ${c.card.name}</summary>
      <p class="commander-text"><b>On ${c.name}:</b> ${c.card.selfDesc}</p>
      <p class="commander-text"><b>On another commander:</b> ${c.card.otherDesc ?? c.desc}</p>
    </details>
  </div>`;
}

function commanderGalleryHtml(): string {
  const cards = Object.values(COMMANDERS)
    .map(
      (c) => `<article class="gallery-card commander-entry">
        <h3 class="trait-title"><span class="commander-portrait">${commanderIcon(c.id)}</span><span>${c.name}<br><small>${c.title}</small></span></h3>
        ${commanderFoldsHtml(c, 'gallery')}
      </article>`,
    )
    .join('');
  return `<p class="meta">Pick one at the start of a game. On round I-2 you pick a commander card: your own commander's card upgrades its power, another's lends you that power.</p>
    <div class="gallery-grid">${cards}</div>`;
}

// Every item, grouped by where it comes from. Tiered values show every tier.
const itemBodyHtml = (def: ItemDef) =>
    `<h3 class="trait-title"><span class="trait-icon">${itemIcon(def.id)}</span> ${def.name} <small>${def.kind}${def.maxTier > 1 ? ` · ${def.maxTier} tiers` : ''}</small></h3>
      <p class="trait-desc">${descHtml(def, 0)}</p>
      ${def.membersOnly && def.trait ? `<p class="meta">Only ${TRAITS[def.trait].name} units can hold it.</p>` : ''}
      ${def.forbidden ? `<p class="meta">${TRAITS[def.forbidden].name} units can't hold it.</p>` : ''}`;

// An item's gallery card. With an enhanced version, Base / Enhanced pills switch it (radio inputs, no app state);
// `key` keeps the radio names apart when the same item shows twice (gallery and popup).
function itemCardHtml(def: ItemDef, key = ''): string {
  const plus = canEnhance(def.id) ? ITEMS[enhancedId(def.id)] : null;
  if (!plus) return `<article class="gallery-card item-entry">${itemBodyHtml(def)}</article>`;
  const name = `enh-${key}${def.id}`;
  return `<article class="gallery-card item-entry has-enhanced">
      <input type="radio" class="enh-b" name="${name}" id="${name}-b" checked hidden>
      <input type="radio" class="enh-e" name="${name}" id="${name}-e" hidden>
      <nav class="enh-pills"><label class="pill-b" for="${name}-b">Base</label><label class="pill-e" for="${name}-e">✦ Enhanced</label></nav>
      <div class="enh-base">${itemBodyHtml(def)}</div>
      <div class="enh-plus">${itemBodyHtml(plus)}</div>
    </article>`;
}

// An item by type (not one you hold), e.g. from a trait card's item chips.
export function itemInfoHtml(id: string): string {
  return modalHtml('closeItemInfo', 'trait-popup item-info', itemCardHtml(ITEMS[id], 'pop-'));
}

function itemGalleryHtml(): string {
  // Base items only: an enhanced version shows on its base's card, behind the Enhanced pill.
  const all = Object.values(ITEMS).filter((i) => !i.enhancedFrom);
  const card = (def: ItemDef) => itemCardHtml(def);
  const section = (title: string, list: ItemDef[], note = '') =>
    list.length ? `<h3 class="gallery-section">${title}</h3>${note ? `<p class="meta">${note}</p>` : ''}<div class="gallery-grid">${list.map(card).join('')}</div>` : '';
  const traitIds = [...new Set(all.flatMap((i) => (i.trait ? [i.trait] : [])))];
  return (
    section('Basic items', all.filter((i) => i.basic), 'Round I-1\'s creeps drop them: pick one on I-2.') +
    EQUIPMENT_GROUPS.map((g, i) =>
      section(`${g.name} equipment`, all.filter((it) => !it.trait && !it.basic && !it.exclusive && it.group === g.id), i === 0 ? 'Dropped by the monsters on round 3 of every stage from II; anyone can hold them.' : ''),
    ).join('') +
    section('Commander items', all.filter((i) => i.exclusive)) +
    // Pacquiao's gloves: used from the inventory, not held by a hero.
    `<h3 class="gallery-section">Pacquiao's gloves</h3><p class="meta">Used from the inventory on one of your heroes; never held.</p><div class="gallery-grid">${Object.values(GLOVES)
      .map(
        (g) => `<article class="gallery-card item-entry ${gloveClass(g)}">
      <h3 class="trait-title"><span class="trait-icon">${gloveIcon(g.id, g.icon)}</span> ${g.name} <small>usable</small></h3>
      <p class="trait-desc">${gloveText(g)}</p>
      <p class="meta">${g.id === 'glory' ? "From Pacquiao's card." : `From Pacquiao, on ${roundLabel(PACQUIAO.gloveRounds.find((r) => r.glove === g.id)!.round)}.`}</p>
    </article>`,
      )
      .join('')}</div>` +
    traitIds.map((t) => section(`${TRAITS[t].name} items`, all.filter((i) => i.trait === t))).join('')
  );
}

// A trait's accent: its badge's icon colour (bright), or white.
const traitInk = (id: string) => {
  const b = TRAIT_BADGES[id];
  const ch = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const lum = (c: number) => ch(c).reduce((n, v, i) => n + v * [0.299, 0.587, 0.114][i], 0) / 255;
  // The brighter of the icon and badge colours; a dark one (Astral's ink) is lifted toward white so it reads.
  const c = !b ? 0xffffff : b.ink === undefined ? 0xffffff : lum(b.ink) >= lum(b.color) ? b.ink : b.color;
  if (lum(c) >= 0.45) return hex(c);
  const [r, g, bl] = ch(c).map((v) => Math.round(v + (255 - v) * 0.55));
  return hex((r << 16) | (g << 8) | bl);
};

// `dim` is the in-game gallery (fade units you don't own); without it there's no game, so cards are bare.
function gallerySection(p: Player, chosen: Record<string, string>, kind: 'faction' | 'role', title: string, dim = false, season: Season = CURRENT_SEASON): string {
  const traits = Object.values(TRAITS).filter((t) => t.kind === kind && traitInSeason(t, season));
  if (!traits.length) return '';
  const cards = traits
    .map((t) => `<article class="gallery-card trait-card" id="gtrait-${t.id}" style="--trait:${traitInk(t.id)}">${traitCardHtml(t.id, p, chosen, { heading: 'h3', dim, bare: !dim, season })}</article>`)
    .join('');
  return `<h3 class="gallery-section">${title} <small>${traits.length}</small></h3><div class="trait-gallery">${cards}</div>`;
}

// Every trait as a badge link, jumping to its card further down.
function traitJumpHtml(season: Season = CURRENT_SEASON): string {
  const links = (kind: 'faction' | 'role') =>
    Object.values(TRAITS)
      .filter((t) => t.kind === kind && traitInSeason(t, season))
      .map((t) => `<a class="trait-jump-link" href="#gtrait-${t.id}" style="--trait:${traitInk(t.id)}">${traitBadgeHtml(t.id)}<span>${t.name}</span></a>`)
      .join('');
  const rows = (['faction', 'role'] as const).map(links).filter(Boolean);
  return `<nav class="trait-jump" aria-label="Jump to a synergy">${rows.map((r) => `<div>${r}</div>`).join('')}</nav>`;
}

// Roles down the side, factions across the top, plus a "none" row and column. A unit with
// two roles shows up in both rows.
function crossoverGridHtml(p: Player, season: Season = CURRENT_SEASON): string {
  const owned = new Set(p.board.flatMap((u) => (u ? [u.defId] : [])));
  const ids = (kind: 'faction' | 'role') => Object.values(TRAITS).filter((t) => t.kind === kind && traitInSeason(t, season)).map((t) => t.id);
  const heroes = UNITS.filter((u) => !u.summon && unitInSeason(u, season));
  if (!heroes.length) return '<p class="meta">No heroes in this season yet.</p>';
  const factions = [...ids('faction'), null];
  // A bearer sits in the column of the trait it carries (e.g. Plane Wanderers under Necromancer).
  const traitsOf = (u: UnitDef) => [...u.traits, ...(u.honorary ? [u.honorary.trait] : [])];
  const rolesOf = (u: UnitDef) => traitsOf(u).filter((t) => TRAITS[t].kind === 'role');
  // Roles that share a two-role hero sit next to each other, so that hero's two cells can merge into one.
  const roles: (string | null)[] = [];
  for (const r of ids('role')) {
    if (roles.includes(r)) continue;
    roles.push(r);
    const partners = heroes.filter((u) => rolesOf(u).length === 2 && rolesOf(u).includes(r)).map((u) => rolesOf(u).find((x) => x !== r)!);
    for (const q of partners) if (!roles.includes(q)) roles.push(q);
  }
  roles.push(null);
  const has = (traits: string[], id: string | null, kind: 'faction' | 'role') =>
    id === null ? !traits.some((t) => TRAITS[t].kind === kind) : traits.includes(id);
  const unitsAt = (role: string | null, faction: string | null) =>
    heroes.filter((u) => has(traitsOf(u), role, 'role') && has(traitsOf(u), faction, 'faction')).sort(
      (a, b) => a.tier - b.tier || a.name.localeCompare(b.name),
    );
  // How many heroes a row or column holds (a two-role hero counts in each of its rows).
  const count = (id: string | null, kind: 'faction' | 'role') =>
    kind === 'faction' ? roles.reduce((n, r) => n + unitsAt(r, id).length, 0) : factions.reduce((n, f) => n + unitsAt(id, f).length, 0);
  const key = (id: string | null) => id ?? 'none';
  const head = (id: string | null, kind: 'faction' | 'role') =>
    id === null
      ? `<span class="grid-none">No ${kind}<small>${count(id, kind)}</small></span>`
      : `<button class="grid-head" data-trait="${id}" title="${TRAITS[id].name}: open it">${traitBadgeHtml(id)}<span>${TRAITS[id].name}</span><small>${count(id, kind)}</small></button>`;
  const tint = (id: string | null) => (id ? ` style="--trait:${traitInk(id)}"` : '');
  // `both`: the cell spans the hero's two role rows, so its chip shows both role badges.
  const chip = (u: UnitDef, faction: string | null, both: boolean) => {
    const bearer = u.honorary && u.honorary.trait === faction ? bearerBadgeHtml(u.honorary.trait) : '';
    const note = bearer ? ` · ${TRAITS[u.honorary!.trait].name} bearer, not in shop` : '';
    const two = both ? rolesOf(u) : [];
    const roleNote = two.length ? ` · ${two.map((t) => TRAITS[t].name).join(' and ')}` : '';
    return `<button class="grid-unit tier-${u.tier}${owned.has(u.id) ? ' owned' : ''}" data-unit-info="${u.id}" title="${u.name} · ${u.tier}g${roleNote}${note}">${portraitHtml(u.id, 'grid-face')}<span class="grid-name">${u.name}${two.length ? `<span class="grid-roles">${two.map((t) => traitBadgeHtml(t)).join('')}</span>` : ''}</span>${bearer}</button>`;
  };
  // A cell and the one below it merge when both hold exactly the same heroes, each with both rows' roles.
  const sameIds = (a: UnitDef[], b: UnitDef[]) => a.length === b.length && a.every((u, i) => u.id === b[i].id);
  const merges = (i: number, f: string | null) => {
    const [r, below] = [roles[i], roles[i + 1]];
    if (!r || !below) return false;
    const here = unitsAt(r, f);
    return here.length > 0 && sameIds(here, unitsAt(below, f)) && here.every((u) => rolesOf(u).includes(below));
  };
  const rows = roles
    .map((r, i) => {
      const cells = factions
        .map((f) => {
          if (i > 0 && merges(i - 1, f)) return ''; // covered by the merged cell above
          const span = merges(i, f);
          return `<td data-f="${key(f)}"${span ? ` rowspan="2" class="merged"` : ''}>${unitsAt(r, f).map((u) => chip(u, f, span)).join('')}</td>`;
        })
        .join('');
      return `<tr data-r="${key(r)}"><th scope="row"${tint(r)}>${head(r, 'role')}</th>${cells}</tr>`;
    })
    .join('');
  // Hovering a cell lights its column's header too (its row's comes from tr:hover).
  const crosshair = factions
    .map((f) => `.crossover:has(td[data-f="${key(f)}"]:hover) th[data-f="${key(f)}"]`)
    .join(',');
  const legend = [1, 2, 3, 4, 5, 7].map((t) => `<span class="grid-cost tier-${t}"><i></i>${t}g</span>`).join('');
  return `<style>${crosshair} { background: color-mix(in srgb, var(--trait, var(--muted)) 22%, var(--panel)); }</style>
  <p class="grid-legend">${legend}<span class="grid-legend-sep"></span><span>${bearerBadgeHtml('necromancer')} Plane Wanderer (Necromancer reward, not in shop)</span>${owned.size ? '<span class="grid-legend-sep"></span><span><b>Lit</b> = on your board</span>' : ''}<span class="grid-legend-hint">Click a synergy or hero to open it</span></p>
  <div class="crossover-wrap" data-keep-scroll="crossover"><table class="crossover">
    <colgroup><col class="role-col">${factions.map(() => '<col>').join('')}</colgroup>
    <thead><tr><th class="grid-corner"><span>Role ↓</span><span>Faction →</span></th>${factions.map((f) => `<th scope="col" data-f="${key(f)}"${tint(f)}>${head(f, 'faction')}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

// The gold popover: what the end of this round pays, win or lose (or, on a monster round, either way). Counts
// the gold banked right now; spending it changes the interest.
function incomePopHtml(p: Player, round: number): string {
  const base = baseReward(round);
  const streak = p.streak ?? 0;
  const row = (label: string, value: number, note = '') =>
    `<div class="income-row"><span>${label}${note ? `<small>${note}</small>` : ''}</span><b>+${value}</b></div>`;
  const interestNote = (gold: number) => {
    const cap = interestCapOf(p);
    const next = interest(gold, cap) >= cap ? '' : `, ${10 - (gold % 10)} more for +${interest(gold, cap) + 2}`;
    return `${gold} banked${next}`;
  };
  const noInterest = !!powersOf(p).noInterest;
  const streakNote = (n: number) => (n === 0 ? 'no streak' : n > 0 ? `${n} win${n === 1 ? '' : 's'} in a row` : `${-n} loss${n === -1 ? '' : 'es'} in a row`);
  const stage = `Basic reward<small>stage ${roman(stageOf(round))}${stageOf(round) < BASE_REWARD.length ? `; stage ${roman(stageOf(round) + 1)}: ${baseReward(roundAt(stageOf(round) + 1, 1))}` : ''}</small>`;
  const baseRow = `<div class="income-row"><span>${stage}</span><b>+${base}</b></div>`;
  const block = (title: string, cls: string, gold: number, next: number, winGold: number) => {
    const bonus = commanderGold(p, round);
    const total = winGold + base + interestOf(p, gold) + streakBonus(next) + paydayGold(p) + bonus;
    return `<section class="income-case ${cls}">
      <h4>${title}<b>+${total}</b></h4>
      ${winGold ? row('Win gold', winGold, 'right away, before interest') : ''}
      ${baseRow}
      ${noInterest ? '' : row('Interest', interestOf(p, gold), interestNote(gold))}
      ${row(next > 0 ? 'Win streak' : next < 0 ? 'Lose streak' : 'Streak', streakBonus(next), streakNote(next))}
      ${bonus ? row('Commander', bonus, COMMANDERS[p.commander ?? '']?.name ?? '') : ''}
      ${p.payday?.length ? row('Payday', paydayGold(p), `${Math.max(...p.payday.map((d) => d.rounds))} round${Math.max(...p.payday.map((d) => d.rounds)) > 1 ? 's' : ''} left`) : ''}
    </section>`;
  };
  const cases = isMonsterRound(round)
    ? block('After this round', 'even', p.gold, streak, 0) + '<p class="income-note">Monster round: no win gold, and your streak stays as it is.</p>'
    : block('If you win', 'win', p.gold + WIN_GOLD, Math.max(0, streak) + 1, WIN_GOLD) +
      block('If you lose', 'lose', p.gold, Math.min(0, streak) - 1, 0);
  return `<div class="income-pop" role="dialog">
    <header><b>Next round's gold</b><small>💰 ${p.gold} now · ${roundLabel(round)}</small></header>
    ${cases}
    <p class="income-note">${powersOf(p).burnGold ? 'Lance: no interest, and all gold you still hold when the round ends is spent on leveling up.' : noInterest ? 'No interest for you.' : 'Interest counts the gold you still hold when the round ends: spend it and it drops.'} A draw counts as a loss.</p>
  </div>`;
}

// Hand-drawn dock icons, 24x24 strokes in currentColor (tinted per button by CSS).
const DOCK_ICONS = {
  levelUp: '<path d="M6 13.5l6-6 6 6M6 19.5l6-6 6 6"/>',
  reroll: '<path d="M19.5 11A7.5 7.5 0 0 0 6.2 6.8M4.5 13a7.5 7.5 0 0 0 13.3 4.2"/><path d="M5 2.8v4.4h4.4M19 21.2v-4.4h-4.4"/>',
  locked: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  unlocked: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 6.7-1.4"/>',
  pool: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
};
const dockIcon = (name: keyof typeof DOCK_ICONS) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DOCK_ICONS[name]}</svg>`;

// The dock along the bottom: leveling, the shop and the fight button, always in view so buying never
// hides the board. Drop a unit anywhere on it to sell.
// `wanted`: heroes in the loaded lineup (Lineups panel); their cards glow gold with a thumbs up.
export function shopDockHtml(p: Player, round: number, locked: boolean, chosen: Record<string, string>, incomeOpen = false, pool: Record<string, number> = {}, wanted: Set<string> = new Set()): string {
  const levelCost = levelUpCost(p);
  const bloodRoll = !!p.bloodRefreshes && p.hp > DEATH_ORACLE.hp; // Death Oracle
  const levelBtn =
    levelCost === null
      ? `<button class="dock-icon level" disabled title="${p.levelCap && p.level < MAX_LEVEL ? `Capped at level ${p.levelCap} (Territory Agreement)` : 'Max level'}">${dockIcon('levelUp')}<small>Max</small></button>`
      : `<button class="dock-icon level" data-action="levelUp" title="Level up: ${levelCost}g (F)" ${locked || p.gold < levelCost ? 'disabled' : ''}>${dockIcon('levelUp')}<small>${levelCost}g</small><kbd>F</kbd></button>`;
  const lockTitle = p.shopLocked ? 'Locked: keeps this shop next round (click to unlock)' : 'Lock: keep this shop next round';
  const frozen = !!powersOf(p).frost && p.boughtRound !== round; // Aurora: the round is still idle
  const income = roundIncome(p, round);
  const streak = p.streak ?? 0;
  const streakText = streak > 0 ? `${streak} win${streak === 1 ? '' : 's'} in a row` : streak < 0 ? `${-streak} loss${streak === -1 ? '' : 'es'} in a row` : 'no streak';
  const incomeTitle =
    `End of round: +${income.base} basic reward, +${income.interest} interest (2 per 10 gold banked, up to ${MAX_INTEREST}), ` +
    `+${income.streak} streak bonus (${streakText})${income.payday ? `, +${income.payday} Payday` : ''}${income.bonus ? `, +${income.bonus} commander gold` : ''}. Winning a fight against a player also pays +${WIN_GOLD} right away.`;
  return `<section class="dock${locked ? ' fighting' : ''}" data-sell>
    <div class="dock-side">
      <div class="dock-gold" title="${incomeTitle}"><b>💰 ${p.gold}</b><small>+${income.total} next</small><button class="income-help${incomeOpen ? ' on' : ''}" data-action="toggleIncome" title="What next round pays">?</button></div>
      ${incomeOpen ? incomePopHtml(p, round) : ''}
      <div class="dock-icons">
        ${levelBtn}
        <button class="dock-icon reroll${p.freeRerolls ? ' free' : ''}" data-action="reroll" title="${p.freeRerolls ? `Reroll: free (${p.freeRerolls} banked)` : bloodRoll ? `Reroll: ${DEATH_ORACLE.hp} HP (Death Oracle, ${p.bloodRefreshes} left)` : `Reroll: ${REROLL_COST}g`} (D)" ${locked ? 'disabled' : ''}>${dockIcon('reroll')}<small>${p.freeRerolls ? `Free×${p.freeRerolls}` : bloodRoll ? `${DEATH_ORACLE.hp}HP×${p.bloodRefreshes}` : `${REROLL_COST}g`}</small><kbd>D</kbd></button>
        <button class="dock-icon lock${p.shopLocked ? ' on' : ''}" data-action="toggleLock" title="${lockTitle}">${dockIcon(p.shopLocked ? 'locked' : 'unlocked')}<small>${p.shopLocked ? 'Locked' : 'Lock'}</small></button>
        ${fullHouseButtonsHtml(p, locked)}
        <button class="dock-icon pool" data-action="openPool" title="Shop pool: how many copies of every hero are left">${dockIcon('pool')}<small>Pool</small></button>
      </div>
    </div>
    <div class="shop-cards${p.shopLocked ? ' locked' : ''}${frozen ? ' frozen' : ''}"${frozen ? ` title="Frozen: buy no hero this round for ${powersOf(p).frost!.gain} Frost Energy"` : ''}>${shopCardsHtml(p, locked, chosen, pool, wanted)}</div>
    ${
      locked
        ? `<button data-action="skip" class="fight-btn skip">Skip <kbd>Space</kbd></button>`
        : `<button data-action="endTurn" class="fight-btn">⚔️ Fight! <kbd>Space</kbd></button>`
    }
  </section>`;
}

// The shop pool: every shop hero by cost, the copies left of the full set, the ones you own marked, and your
// shop's odds for each cost at your level.
export function poolHtml(p: Player, pool: Record<string, number>): string {
  const owned = new Map<string, number>();
  for (const u of [...p.board, ...p.bench]) if (u) owned.set(u.defId, (owned.get(u.defId) ?? 0) + copiesOf(u));
  const shopUnits = UNITS.filter((u) => u.shop !== false && !u.piece && u.id in pool);
  const tiers = [...new Set(shopUnits.map((u) => u.tier))].sort((a, b) => a - b);
  const odds = shopOdds(p.level, p);
  const sections = tiers
    .map((tier) => {
      const units = shopUnits.filter((u) => u.tier === tier).sort((a, b) => a.name.localeCompare(b.name));
      const full = POOL_SIZE[tier];
      const left = units.reduce((n, u) => n + pool[u.id], 0);
      const chance = odds[tier - 1]; // a percentage; none for costs the shop odds don't roll (7)
      const rows = units
        .map((u) => {
          const n = pool[u.id];
          const mine = owned.get(u.id) ?? 0;
          return `<button class="pool-row${n === 0 ? ' empty' : ''}${mine ? ' owned' : ''}" data-unit-info="${u.id}" title="${u.name}: ${n} of ${full} left${mine ? `, you have ${mine}` : ''}">
            ${portraitHtml(u.id, 'tiny')}<span class="pool-name">${u.name}</span>
            <span class="pool-bar"><i style="width:${Math.round((n / full) * 100)}%"></i></span>
            <b class="pool-count">${n}<small>/${full}</small></b>${mine ? `<span class="pool-mine" title="Yours">✋${mine}</span>` : ''}
          </button>`;
        })
        .join('');
      return `<section class="pool-tier tier-${tier}">
        <h3><span class="pool-cost">${tier}g</span> ${left} left${chance === undefined ? '' : ` <small>· ${Math.round(chance)}% of your shop slots at level ${p.level}</small>`}</h3>
        <div class="pool-grid">${rows}</div>
      </section>`;
    })
    .join('');
  return modalHtml(
    'closePool',
    'pool-popup',
    `<h2 class="trait-title">Shop pool</h2>
    <p class="meta">Every player shops from this one pool. Copies come back when someone sells. ✋ = copies you have (board and bench).</p>
    ${sections}`,
  );
}

// What buying one more copy of `id` would do: the star it makes (if any) and the 1★ copies held toward it.
function starUp(p: Player, id: string): { makes: number; ones: number; size: number } {
  const size = mergeSize(id);
  if (p.blood?.blessed.includes(id)) return { makes: 0, ones: 0, size };
  const ones = findCopies(p, id, 1).length;
  const twos = findCopies(p, id, 2).length;
  const makes = ones + 1 < size ? 0 : twos + 1 < size ? 2 : 3;
  return { makes, ones, size };
}

// Copies of `id` this player holds, board and bench, by star.
function ownedStars(p: Player, id: string): number[] {
  return [...p.board, ...p.bench].flatMap((u) => (u?.defId === id ? [u.star] : [])).sort((a, b) => b - a);
}

function shopCardsHtml(p: Player, locked: boolean, chosen: Record<string, string>, pool: Record<string, number>, wanted: Set<string>): string {
  const counts = playerTraitCounts(p);
  return p.shop
    .map((id, slot) => {
      if (!id) return `<div class="shop-card empty"></div>`;
      if (isItemCard(id)) {
        const item = ITEMS[cardItem(id)];
        const tier = p.items.find((it) => baseItemOf(it.id) === item.id)?.tier ?? 0;
        return `<button class="shop-card item-card" data-action="buy" data-slot="${slot}" ${locked ? 'disabled' : ''} title="${item.name} tier ${tier + 1}: ${itemText(item, tier + 1)}">
          <span class="portrait shop-face">${itemIcon(item.id)}</span>
          <span class="shop-body">
            <span class="unit-name">${item.name}</span>
            <span class="traits"><span class="shop-trait">Tier ${tier} → ${tier + 1}</span></span>
          </span>
          <b class="cost">Free</b>
        </button>`;
      }
      const def = UNIT_BY_ID[id];
      const up = starUp(p, id);
      const stars = ownedStars(p, id);
      const fielded = p.board.some((u) => u?.defId === id);
      // Traits you already field are lit up: what buying (and fielding) this one brings the count to,
      // and whether that reaches the trait's next breakpoint.
      const traits = def.traits
        .map((t) => {
          const n = counts[t] ?? 0;
          if (!n) return `<span class="shop-trait"><span class="t-name">${traitBadgeHtml(t)} ${TRAITS[t].name}</span></span>`;
          const next = fielded ? n : n + 1;
          const hits = !fielded && traitLevel(t, next) > traitLevel(t, n);
          const title = fielded ? `You field ${n} ${TRAITS[t].name}; this hero already counts` : `You field ${n} ${TRAITS[t].name}; fielding this makes ${next}${hits ? ', reaching the next bonus' : ''}`;
          return `<span class="shop-trait have${hits ? ' hits' : ''}" title="${title}"><span class="t-name">${traitBadgeHtml(t)} ${TRAITS[t].name}</span><em>${fielded ? `✓${n}` : `${n}→${next}`}</em></span>`;
        })
        .join('');
      // Star-up progress: pips for the 1★ copies held toward the next merge (this one would be the next).
      const pips = stars.length && !up.makes
        ? `<span class="shop-pips" title="${up.ones} of ${up.size} copies toward 2★">${Array.from({ length: up.size }, (_, i) => `<i class="${i < up.ones ? 'on' : i === up.ones ? 'next' : ''}"></i>`).join('')}</span>`
        : '';
      const where = fielded ? 'on board' : 'on bench';
      const tag = up.makes
        ? `<span class="shop-flag up" title="Buying this makes a ${up.makes}-star">${'★'.repeat(up.makes)} STAR UP</span>`
        : stars.length
          ? `<span class="shop-flag owned" title="You have ${stars.map((x) => `${x}★`).join(', ')} ${where}">✓ Have ${stars.map((x) => `${x}★`).join(' ')}</span>`
          : '';
      const left = id in pool ? pool[id] + p.shop.filter((x) => x === id).length : null;
      const leftTag =
        left === null ? '' : ` <small class="shop-left${left <= 2 ? ' low' : ''}" title="Copies left to buy (the pool plus this shop) of ${POOL_SIZE[def.tier]}">(${left}/${POOL_SIZE[def.tier]})</small>`;
      const cls = (up.makes ? ' upgrade' : stars.length ? ' have' : '') + (wanted.has(id) ? ' wanted' : '');
      const thumb = wanted.has(id) ? '<span class="shop-thumb" title="In your loaded lineup">👍</span>' : '';
      return `<button class="shop-card tier-${def.tier}${cls}" data-action="buy" data-slot="${slot}" ${locked || p.gold < shopPrice(p, slot) ? 'disabled' : ''}>
        ${portraitHtml(id, 'shop-face')}
        <span class="shop-body">
          <span class="unit-name">${isChosen(chosen, id) ? '👑 ' : ''}${def.name}${leftTag}</span>
          <span class="traits">${traits || '<span class="shop-trait none">no traits</span>'}</span>
        </span>
        <b class="cost">${shopPrice(p, slot)}g</b>${p.freeSlot === slot || p.freeBuy ? '<span class="free-tag">FREE</span>' : ''}${tag}${pips}${thumb}
      </button>`;
    })
    .join('');
}

export type RailPanel = 'synergy' | 'damage' | 'equipment' | 'lineup';

const RAIL: { id: RailPanel; icon: string; name: string }[] = [
  { id: 'synergy', icon: '🧩', name: 'Synergies' },
  { id: 'damage', icon: '📊', name: 'Damage' },
  { id: 'equipment', icon: '🎒', name: 'Equipment' },
  { id: 'lineup', icon: '📋', name: 'Lineups' },
];

// The sidebar's icons. Equipment counts what's waiting for a hero, so new loot isn't missed while
// another panel is open.
export function railHtml(open: RailPanel | null, p: Player): string {
  const loose = p.items.filter((it) => it.holder === null).length + p.orbs.length + (p.mistOrbs ?? []).filter((o) => o.holder === null).length + (p.mirrors ?? 0) + (p.duplicators ?? 0) + (p.enhancers ?? 0) + (p.gloves?.length ?? 0);
  const buttons = RAIL.map(({ id, icon, name }) => {
    const badge = id === 'equipment' && loose ? `<b class="rail-badge">${loose}</b>` : '';
    return `<button class="rail-btn${id === open ? ' on' : ''}" data-action="rail" data-panel="${id}" title="${name}" aria-label="${name}">${icon}${badge}</button>`;
  }).join('');
  return `<nav class="rail">${buttons}</nav>`;
}

// A Mist Shop orb by what it boosts. The Magic Orb is the other kind: always 🔮, whatever trait it's set to.
const orbName = (trait: string) => (TRAITS[trait].kind === 'faction' ? 'Faction Orb' : 'Role Orb');

// Something on its way to a slot: an item (uid), a Mist orb (uid) or an unused Magic Orb.
export type GearPick = { kind: 'item'; uid: number } | { kind: 'orb'; orb: number | 'magic' };

const samePick = (a: GearPick | null, b: GearPick) =>
  a?.kind === b.kind && (a.kind === 'item' ? a.uid === (b as { uid: number }).uid : a.orb === (b as { orb: number | 'magic' }).orb);

// The player's equipment on top, then every deployed hero with its slots. Equipping happens here:
// drag an item into a hero's slot, or back to the top to take it off. Clicking one shows what it does.
export function armoryHtml(p: Player, picked: GearPick | null = null, dragging: GearPick | null = null): string {
  const levels = playerTraits(p);
  const grants = auraGrants(p, levels);
  const units = [...p.board, ...p.bench];
  const nameOf = (uid: number | null) => {
    const u = units.find((x) => x?.uid === uid);
    return u ? UNIT_BY_ID[u.defId].name : null;
  };
  // An equipped chip in the stash: its holder's face in the corner.
  const holderTag = (uid: number | null) => {
    const u = units.find((x) => x?.uid === uid);
    return u ? `<span class="stash-holder" aria-hidden="true">${portraitHtml(u.defId)}</span>` : '';
  };

  const itemChip = (it: Item, inSlot: boolean) => {
    const def = ITEMS[it.id];
    const tier = effectiveTier(it, levels);
    const holder = nameOf(it.holder);
    const grant = grants.get(it.uid);
    const state = !def.trait ? 'equipment' : tier ? `tier ${tier}` : `inactive: needs ${TRAITS[def.trait].name}`;
    const selected = samePick(picked, { kind: 'item', uid: it.uid });
    return `<div class="item-chip${tier ? '' : ' inactive'}${holder && !inSlot ? ' equipped' : ''}${selected ? ' selected' : ''}${def.enhancedFrom ? ' enhanced' : ''}" data-item="${it.uid}"
      title="${def.name} (${state})${holder ? ` on ${holder}` : ''}. ${itemText(def, tier || it.tier, p)}${grant ? ` Now: ${auraText(grant)}.` : ''}">
      <span class="item-icon">${itemIcon(def.id)}</span>${def.trait ? `<b>T${tier || it.tier}</b>` : ''}
      ${def.counted ? `<b class="item-count" title="Counter">${it.count ?? 0}</b>` : ''}
      ${holder && !inSlot ? holderTag(it.holder) : ''}
      ${grant && !inSlot ? `<small class="aura-line">+${grant.amount}</small>` : ''}
    </div>`;
  };
  const mistChip = (o: NonNullable<Player['mistOrbs']>[number], inSlot: boolean) => {
    const holder = nameOf(o.holder);
    const selected = samePick(picked, { kind: 'orb', orb: o.uid });
    return `<div class="item-chip orb-chip${holder && !inSlot ? ' equipped' : ''}${selected ? ' selected' : ''}" data-orb="${o.uid}" title="${orbName(o.trait)}: +1 ${TRAITS[o.trait].name}${holder ? ` on ${holder}` : ''}">
      <span class="item-icon">${traitBadgeHtml(o.trait)}</span>
      ${holder && !inSlot ? holderTag(o.holder) : ''}
    </div>`;
  };
  const magicChip = p.orbs.length
    ? `<div class="item-chip orb-chip magic-chip${samePick(picked, { kind: 'orb', orb: 'magic' }) ? ' selected' : ''}" data-orb="magic" title="Magic Orb: put it in a hero's orb slot, then pick a trait">
        <span class="item-icon">🔮</span>${p.orbs.length > 1 ? `<b>×${p.orbs.length}</b>` : ''}
      </div>`
    : '';
  // Mirror Devices: click to pick a unit to copy.
  const mirrorChip = p.mirrors
    ? `<button class="usable-chip" data-action="openMirror" title="${MIRROR.name}: ${MIRROR.desc} Click to use.">
        <span class="item-icon">${MIRROR.icon}</span>${p.mirrors > 1 ? `<b>×${p.mirrors}</b>` : ''}
      </button>`
    : '';
  // Equipment Duplicators: click to pick an item to copy.
  const dupChip = p.duplicators
    ? `<button class="usable-chip" data-action="openDuplicator" title="${DUPLICATOR.name}: ${DUPLICATOR.desc} Click to use.">
        <span class="item-icon">${DUPLICATOR.icon}</span>${p.duplicators > 1 ? `<b>×${p.duplicators}</b>` : ''}
      </button>`
    : '';
  // Minos's Enhancement Charges: click to pick an item to enhance.
  const enhChip = p.enhancers
    ? `<button class="usable-chip" data-action="openEnhancer" title="${ENHANCER.name}: ${ENHANCER.desc} Click to use.">
        <span class="item-icon">${ENHANCER.icon}</span>${p.enhancers > 1 ? `<b>×${p.enhancers}</b>` : ''}
      </button>`
    : '';
  // Pacquiao's boxing gloves: one chip per kind, click to pick a hero.
  const gloveChips = [...new Set(p.gloves ?? [])].map((id) => {
    const g = GLOVES[id];
    const n = p.gloves!.filter((x) => x === id).length;
    return `<button class="usable-chip ${gloveClass(g)}" data-action="openGlove" data-glove="${id}" title="${g.name}: ${gloveText(g)} Click to use.">
        <span class="item-icon">${gloveIcon(g.id, g.icon)}</span><b>${g.orLower ? `≤${g.cost}` : g.cost}</b>${n > 1 ? `<b>×${n}</b>` : ''}
      </button>`;
  });
  // Free things on top; what's already on a hero below a divider, each with its holder's face.
  const orbs = p.mistOrbs ?? [];
  const free = [...p.items.filter((it) => it.holder === null).map((it) => itemChip(it, false)), magicChip, mirrorChip, dupChip, enhChip, ...gloveChips, ...orbs.filter((o) => o.holder === null).map((o) => mistChip(o, false))].join('');
  const worn = [...p.items.filter((it) => it.holder !== null).map((it) => itemChip(it, false)), ...orbs.filter((o) => o.holder !== null).map((o) => mistChip(o, false))].join('');
  const stash = free + (worn ? `<div class="stash-split" title="Equipped on a hero"><span>ON</span></div>${worn}` : '');

  // Geared heroes first (an item or a faction/role orb), then by star, then by cost; ties keep board order.
  const geared = (u: Unit) => p.items.some((it) => it.holder === u.uid) || (p.mistOrbs ?? []).some((o) => o.holder === u.uid);
  const heroes = p.board
    .flatMap((u) => (u && !UNIT_BY_ID[u.defId].piece ? [u] : []))
    .sort((a, b) => Number(geared(b)) - Number(geared(a)) || b.star - a.star || UNIT_BY_ID[b.defId].tier - UNIT_BY_ID[a.defId].tier)
    .map((u) => {
      const def = UNIT_BY_ID[u.defId];
      const mist = (p.mistOrbs ?? []).find((o) => o.holder === u.uid);
      const orb = mist
        ? mistChip(mist, true)
        : p.orb?.defId === def.id
          ? `<span class="magic-orb" title="Magic Orb: +1 ${TRAITS[p.orb.trait].name}, every ${def.name} you field">🔮${traitBadgeHtml(p.orb.trait)}</span>`
          : '';
      const held = heldBy(p, u.uid);
      const slots: string[] = held.flatMap((it) => [
        `<div class="gear-slot" data-gear-unit="${u.uid}">${itemChip(it, true)}</div>`,
        // An item that takes more than one slot fills the rest.
        ...Array.from({ length: (ITEMS[it.id].slots ?? 1) - 1 }, () => `<div class="gear-slot taken" data-gear-unit="${u.uid}"></div>`),
      ]);
      while (slots.length < MAX_ITEMS_PER_UNIT) slots.push(`<div class="gear-slot" data-gear-unit="${u.uid}"></div>`);
      return `<li class="gear-hero tier-${def.tier}">
        <div class="gear-row">
          <button class="gear-face-btn" data-select-unit="${u.uid}" title="${def.name} ${'★'.repeat(u.star)}" aria-label="${def.name}, ${u.star} star">${portraitHtml(def.id, 'gear-face')}<i class="gear-stars">${starsHtml(u)}</i></button>
          <div class="gear-slot orb-slot" data-orb-unit="${u.uid}" title="Magic, faction or role orb">${orb}</div>
          <div class="gear-slots">${slots.join('')}</div>
        </div>
      </li>`;
    })
    .join('');

  const moving = picked ?? dragging;
  return `<section class="armory${moving ? ` picking-${moving.kind}` : ''}">
    <div class="armory-stash" aria-label="Equipment"><div class="armory-items">${stash}</div></div>
    <div class="armory-heroes" aria-label="Heroes">
      ${heroes ? `<ul class="gear-heroes">${heroes}</ul>` : '<p class="traits-empty">Deploy heroes to equip them.</p>'}
    </div>
  </section>`;
}

// Hand-drawn round icons, 24x24, filled with currentColor so CSS colours them (past / current / ahead).
const ROUND_ICONS = {
  // A sword, point up-right: blade, crossguard, grip, pommel.
  fight:
    '<path d="M20.5 3.5v4.2L11 17.2 6.8 13 16.3 3.5z"/><path d="M4.4 11.6 5.9 10.1 13.9 18.1 12.4 19.6z"/><path d="M7 15.6 8.4 17 4.9 20.5 3.5 19.1z"/><circle cx="3.6" cy="20.4" r="1.7"/>',
  // A horned monster head; eyes and fangs cut out (evenodd).
  // A gift box with a ribbon cut through it, and a bow on top.
  box: '<path fill-rule="evenodd" d="M3 8h18v4H3zM4.5 13h15v8h-15zM11 8h2v13h-2z"/><path d="M12 7.6C10.2 3.6 6.2 3.8 6.8 6.4 7.2 8 10 8 12 7.6ZM12 7.6C13.8 3.6 17.8 3.8 17.2 6.4 16.8 8 14 8 12 7.6Z"/>',
  monster:
    '<path fill-rule="evenodd" d="M4.5 3 8 8.2Q12 6.4 16 8.2L19.5 3 19 10.2Q20.6 12.4 20 15.6 19.2 20.6 12 21.5 4.8 20.6 4 15.6 3.4 12.4 5 10.2ZM7.6 11.6 11 13.4 7.6 15.2ZM16.4 11.6 13 13.4 16.4 15.2ZM9 17.4H15L14.2 19.2 13.1 18.2 12 19.5 10.9 18.2 9.8 19.2Z"/>',
};

// The current stage's rounds in a row: sword for a fight, monster for creeps or monsters. Past rounds dim,
// the current one gold.
// The player's streak, right of the stage legend: fights against players won (or lost) in a row, and its bonus.
function streakHtml(streak: number): string {
  const n = Math.abs(streak);
  if (streak === 0) return `<div class="hud-chip hud-streak none" title="No streak: win or lose 2 fights against players in a row for a bonus"><svg viewBox="0 0 24 24" aria-hidden="true">${HUD_ICONS.flame}</svg><span><small>Streak</small><b>—</b></span></div>`;
  const win = streak > 0;
  const title = `${n} ${win ? `win${n === 1 ? '' : 's'}` : `loss${n === 1 ? '' : 'es'}`} in a row: +${streakBonus(streak)} gold at the end of every round while it lasts`;
  return `<div class="hud-chip hud-streak ${win ? 'win' : 'lose'}" title="${title}"><svg viewBox="0 0 24 24" aria-hidden="true">${win ? HUD_ICONS.flame : HUD_ICONS.drop}</svg><span><small>${win ? 'Win' : 'Lose'} streak</small><b>${n}</b></span></div>`;
}

// The HUD's own glyphs, 24x24, filled with currentColor.
const HUD_ICONS = {
  flame: '<path d="M12 2.5c.6 3.2 2.6 4.9 4.3 6.8 1.6 1.8 2.7 3.6 2.7 6.1A7 7 0 0 1 12 22a7 7 0 0 1-7-6.6c0-2.6 1.3-4.6 3-6.1-.1 1.9.5 3.3 1.8 4C9.6 9.4 10.6 5.4 12 2.5Zm.2 10.6c-1.7 1.6-2.7 3-2.7 4.6a2.5 2.5 0 0 0 5 0c0-1.6-.9-3-2.3-4.6Z"/>',
  drop: '<path d="M12 2.8c3.4 4.4 6.5 8.3 6.5 12A6.5 6.5 0 0 1 5.5 14.8c0-3.7 3.1-7.6 6.5-12Zm-2.6 11.6a1 1 0 0 0-1.4 1A4 4 0 0 0 11 18.9a1 1 0 1 0 .4-2 2 2 0 0 1-1.5-1.8 1 1 0 0 0-.5-.7Z"/>',
  // A helmet, visor slit cut out.
  hero: '<path fill-rule="evenodd" d="M12 2.5c4.4 0 7.5 3.3 7.5 7.8V20l-3 1.5V16h-9v5.5l-3-1.5v-9.7c0-4.5 3.1-7.8 7.5-7.8ZM6.5 11.5v2h11v-2Z"/><path d="M11 3h2v5h-2z" opacity=".55"/>',
  // An open book.
  book: '<path d="M3 5.2C5.6 4.3 8.6 4.4 11 6v14c-2.4-1.5-5.4-1.6-8-.8ZM21 5.2c-2.6-.9-5.6-.8-8 .8v14c2.4-1.5 5.4-1.6 8-.8Z"/>',
  // A cup on a stem and base, with handles.
  trophy: '<path fill-rule="evenodd" d="M7 3h10v1.5h3.5V7a4.5 4.5 0 0 1-4.1 4.5A5 5 0 0 1 13 14.4V17h3v2H8v-2h3v-2.6a5 5 0 0 1-3.4-2.9A4.5 4.5 0 0 1 3.5 7V4.5H7Zm-1.5 3.5V7a2.5 2.5 0 0 0 1.6 2.3A7 7 0 0 1 7 8V6.5Zm13 0H17V8c0 .5 0 .9-.1 1.3A2.5 2.5 0 0 0 18.5 7Z"/><path d="M6 20h12v1.5H6z"/>',
};

// A power card round's star, colored by the tier this match rolled for it.
function powerStar(round: number, tiers: (PowerTier | null)[] | undefined, rounds: readonly number[] = POWER_CARD_ROUNDS): string {
  const t = tiers?.[rounds.indexOf(round)];
  return t ? `<span class="power-star tier-${t}">★</span>` : '';
}
const powerTitle = (round: number, tiers: (PowerTier | null)[] | undefined, rounds: readonly number[] = POWER_CARD_ROUNDS) => {
  const t = tiers?.[rounds.indexOf(round)];
  return t ? ` · ${t[0].toUpperCase()}${t.slice(1)} power card` : '';
};

// `box`: the Box round is under way (after the stage's last fight).
// The HUD's centre: the round pill, the timer bar and the arrow that shows/hides the round icons beneath.
function stageLegendHtml(round: number, tiers: (PowerTier | null)[] | undefined, box: boolean, fightTick: number | null, open: boolean, wheel?: WheelRule): string {
  const rounds = powerRoundsOf(wheel);
  const { stage } = stageRound(round);
  const count = stage === 1 ? STAGE_ONE_ROUNDS : STAGE_ROUNDS;
  const icons = Array.from({ length: count }, (_, i) => {
    const r = roundAt(stage, i + 1);
    const kind = isMonsterRound(r) ? 'monster' : 'fight';
    const what = r === CREEP_ROUND ? 'Creeps: they drop a basic item pick' : kind === 'monster' ? 'Monsters: equipment, win or lose' : 'Fight another player';
    const state = r < round || (r === round && box) ? 'past' : r === round ? 'current' : 'ahead';
    return `<span class="legend-round ${state}" title="${roundLabel(r)} · ${what}${powerTitle(r, tiers, rounds)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ROUND_ICONS[kind]}</svg>${powerStar(r, tiers, rounds)}</span>`;
  }).concat(
    // After the stage's last fight: the Box round.
    `<span class="legend-round box ${box ? 'current' : 'ahead'}" title="Box round, after ${roundLabel(roundAt(stage, count))} · everyone takes a prize, lowest HP first"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ROUND_ICONS.box}</svg></span>`,
  ).join('');
  const creeps = round === CREEP_ROUND;
  const monster = isMonsterRound(round);
  const title = box ? 'Box round: everyone takes a prize, lowest HP first' : creeps ? 'Creep round: everyone fights creeps; they drop a basic item pick' : monster ? 'Monster round: everyone fights monsters for equipment' : `Round ${roundLabel(round)} (stage ${roman(stage)})`;
  return `<div class="stage-legend${open ? '' : ' closed'}">
    <div class="legend-top">
      <div class="legend-round-label" title="${title}">${box ? '📦 Box' : roundLabel(round)}</div>
      ${roundTimerHtml(fightTick)}
      <button class="legend-toggle" data-action="toggleLegend" title="${open ? 'Hide' : 'Show'} this stage's rounds" aria-expanded="${open}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>
    </div>
    <div class="legend-icons" aria-hidden="${!open}">${icons}</div>
  </div>`;
}

// The round timer bar: a fight's seconds left, the bar draining as it runs (red in the last OVERTIME seconds,
// as everyone speeds up); shopping has no limit, so the bar sits full.
export function roundTimerHtml(fightTick: number | null): string {
  if (fightTick === null) return `<div class="round-timer idle" id="round-timer" title="Shopping has no time limit"><span class="round-timer-fill" style="width:100%"></span><b>∞</b></div>`;
  const total = MAX_COMBAT_TICKS / TICKS_PER_SECOND;
  const left = Math.max(0, Math.ceil((MAX_COMBAT_TICKS - fightTick) / TICKS_PER_SECOND));
  const over = fightTick >= OVERTIME_TICKS;
  return `<div class="round-timer${over ? ' overtime' : ''}" id="round-timer" title="${over ? 'Overtime: everyone attacks faster and hits harder' : `Fight time left (overtime in the last ${(MAX_COMBAT_TICKS - OVERTIME_TICKS) / TICKS_PER_SECOND}s)`}"><span class="round-timer-fill" style="width:${(left / total) * 100}%"></span><b>${left}</b></div>`;
}

export function hudHtml(state: GameState, p: Player, opponentName: string | null, fightTick: number | null = null, legendOpen = true): string {
  const need = xpToNext(p);
  const cap = heroCapOf(p);
  const count = boardCount(p);
  const free = cap - count;
  const benched = p.bench.some(Boolean);
  const extra = freeSlotCount(p);
  const xpPct = need === null ? 100 : (p.xp / need) * 100;
  const warn = free < 0 ? `${-free} too many` : free > 0 && benched ? `${free} free` : '';
  const warnTitle = free < 0 ? ` ${-free} too many: the weakest leave at the fight.` : warn ? ` ${free} free slot${free === 1 ? '' : 's'}.` : '';
  const iconBtn = (action: string, label: string, title: string, icon: string) =>
    `<button class="hud-icon-btn" data-action="${action}" aria-label="${label}" title="${title}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></button>`;
  return `<header class="hud">
    <div class="hud-side hud-left">
      <div class="hud-level" title="${need === null ? 'Max level' : `${p.xp}/${need} XP to level ${p.level + 1}`}">
        <div class="level-badge" style="--xp:${xpPct}"><b>${p.level}</b></div>
        <div class="level-xp"><small>Level</small><small class="xp-num">${need === null ? 'Max' : `${p.xp}<i>/${need}</i> XP`}</small></div>
      </div>
      <div class="hud-chip hud-heroes${free < 0 ? ' over' : ''}" title="Heroes on the board / how many you may field. Past the limit, the weakest go to the bench (or are sold if it is full) when the fight starts.${warnTitle}">
        <svg viewBox="0 0 24 24" aria-hidden="true">${HUD_ICONS.hero}</svg>
        <span><small>Heroes${warn ? ` <span class="hud-warn">· ${warn}</span>` : ''}</small><b>${count}<i>/${cap}</i>${extra ? `<em>+${extra}</em>` : ''}</b></span>
      </div>
      ${state.wheel ? `<div class="hud-chip hud-wheel" title="This match's wheel: ${WHEEL_FACES[state.wheel].desc}"><span class="wheel-dot" style="background:${WHEEL_FACES[state.wheel].color}" aria-hidden="true">${svgImg(WHEEL_SVGS[state.wheel])}</span><span><small>Wheel</small><b>${WHEEL_FACES[state.wheel].name}</b></span></div>` : ''}
      ${p.orbs.length ? `<div class="hud-chip hud-orbs" title="Magic Orb ready: put it on a hero in the Equipment panel">🔮<b>${p.orbs.length}</b></div>` : ''}
    </div>
    ${stageLegendHtml(state.round, state.powerTiers, !!state.box, fightTick, legendOpen, state.wheel)}
    <div class="hud-side hud-right">
      ${opponentName ? `<div class="hud-chip vs" title="Fighting"><span><small>Fighting</small><b>${opponentName}</b></span></div>` : ''}
      ${streakHtml(p.streak ?? 0)}
      <div class="hud-btns">
        ${iconBtn('openGallery', 'Synergies', 'Synergies: all factions and roles', HUD_ICONS.book)}
        ${iconBtn('openMatch', 'Match', "Match: every player's standing, cards, heroes and synergies", HUD_ICONS.trophy)}
      </div>
    </div>
  </header>`;
}

// Right-column card for one of the player's units: stats as it would fight right now.
export function unitDetailHtml(p: Player, uid: number, chosen: Record<string, string>, skillOpen = false): string {
  const area = p.board.some((u) => u?.uid === uid) ? 'board' : 'bench';
  const slots = area === 'board' ? p.board : p.bench;
  const cell = slots.findIndex((u) => u?.uid === uid);
  const u = slots[cell]!;
  const def = UNIT_BY_ID[u.defId];
  const base = unitStats(def, u.star);
  // Bench units don't fight, so only fielded ones get trait and item bonuses.
  const levels = area === 'board' ? playerTraits(p) : {};
  const held = heldBy(p, uid);
  const s = area === 'board' ? fieldStats(p, levels, chosen).get(uid)! : base;

  const fmt = (n: number) => String(+n.toFixed(2));
  const pctS = (n: number) => `${fmt(n * 100)}%`;
  // One stat: its icon and number (the full name and any bonus in the tooltip; a bonus marks the number).
  // `short`: the label under the number, so no stat needs a hover to read.
  const stat = (icon: string, label: string, key: keyof Stats, show = (n: number) => fmt(n), short = label) => {
    const diff = s[key] - base[key];
    const bonus = Math.abs(diff) > 1e-9 ? ` (${diff > 0 ? '+' : ''}${show(diff)} from bonuses)` : '';
    return `<span class="stat-cell${bonus ? (diff > 0 ? ' up' : ' down') : ''}" title="${label}: ${show(s[key])}${bonus}"><b><i aria-hidden="true">${icon}</i>${show(s[key])}${bonus ? `<em aria-hidden="true">${diff > 0 ? '▲' : '▼'}</em>` : ''}</b><small>${short}</small></span>`;
  };
  const optStat = (icon: string, label: string, key: keyof Stats, show?: (n: number) => string, short?: string) => (s[key] ? stat(icon, label, key, show, short) : '');
  const perSec = (ticks: number) => (TICKS_PER_SECOND / ticks).toFixed(2);
  const position = `${def.range <= 1 ? 'Frontline · melee' : `Backline · range ${def.range}`} · ${def.attackType ?? 'physical'} attacks`;
  const honorary = held.flatMap((it) => {
    const grant = ITEMS[it.id].grantsMembership;
    return grant && effectiveTier(it, levels) ? [grant] : [];
  });
  // Traits as big rows: badge, then name. Bearer (honorary) and leader titles follow.
  const traitRow = (trait: string, badge: string, name: string, title = '') =>
    `<button class="detail-trait" data-trait="${trait}"${title ? ` title="${title}"` : ''}><span class="detail-trait-badge">${badge}</span><span>${name}</span></button>`;
  const traits = [
    ...def.traits.map((id) => traitRow(id, traitBadgeHtml(id), TRAITS[id].name)),
    ...[...honorary, ...(def.honorary ? [def.honorary] : [])].map((g) => traitRow(g.trait, bearerBadgeHtml(g.trait), `${TRAITS[g.trait].name} <small>bearer</small>`, "Gets the bonuses, doesn't count")),
    ...(area === 'board' ? leadsOf(p, levels, uid) : []).map((id) => traitRow(id, leaderBadgeHtml(id), TRAITS[id].leader!.title)),
  ].join('');

  // Armor and magic resist also show how much damage they cut.
  const cut = (n: number) => `${Math.round((1 - defenseMult(n)) * 100)}%`;
  const defStat = (icon: string, label: string, key: 'armor' | 'mr') => {
    const diff = s[key] - base[key];
    const bonus = Math.abs(diff) > 1e-9 ? ` (${diff > 0 ? '+' : ''}${fmt(diff)} from bonuses)` : '';
    return `<span class="stat-cell${bonus ? (diff > 0 ? ' up' : ' down') : ''}" title="${label}: ${fmt(s[key])}, cuts ${key === 'armor' ? 'physical' : 'magic'} damage by ${cut(s[key])}${bonus}"><b><i aria-hidden="true">${icon}</i>${fmt(s[key])}<span class="stat-pct">(${cut(s[key])})</span>${bonus ? `<em aria-hidden="true">${diff > 0 ? '▲' : '▼'}</em>` : ''}</b></span>`;
  };
  const speedUp = attackInterval(s) !== attackInterval(base);
  const extras = [
    optStat('🔋', 'Mana regen', 'manaRegen', (n) => `${fmt(n)}/s`, 'Regen'),
    optStat('💥', 'Damage amp', 'damageAmp', pctS, 'Dmg amp'),
    optStat('🔻', 'Damage taken', 'damageTaken', pctS, 'Dmg taken'),
    optStat('🔨', 'Armor shred', 'armorShred', undefined, 'Shred'),
    optStat('🌀', 'Magic pen', 'magicPen', pctS, 'M. pen'),
    optStat('🗡️', 'Armor pen', 'armorPen', pctS, 'A. pen'),
    optStat('🎲', 'Crit chance', 'critChance', pctS, 'Crit'),
    s.critChance ? stat('💢', 'Crit damage', 'critDamage', pctS, 'Crit dmg') : '',
    optStat('📜', 'Skill damage', 'skillAmp', pctS, 'Skill dmg'),
    optStat('👊', 'Basic attack damage', 'basicAmp', pctS, 'Basic dmg'),
    optStat('🔁', 'Hit-again chance', 'hitAgain', pctS, 'Hit again'),
    optStat('🔰', 'Starting shield (of max HP)', 'startShield', pctS, 'Shield'),
    optStat('❣️', 'Lifesteal', 'lifesteal', pctS),
    optStat('💞', 'Spell lifesteal', 'spellLifesteal', pctS, 'Spell vamp'),
  ].join('');
  const hpUp = s.hp - base.hp;
  const front = def.range <= 1;
  const price = unitPrice(u.defId) * copiesOf(u);
  const notes = [
    ...markKinds(p).map((k) =>
      markedUid(p, k) === uid
        ? `<p class="orb-line">${MARKS[k].icon} ${MARKS[k].name}</p>`
        : (k === 'halo' || k === 'halo2') && autoHalo(p) === uid
        ? ''
        : `<button class="orb-use" data-action="mark" data-kind="${k}" data-unit="${uid}">${MARKS[k].icon} ${MARKS[k].action}</button>`,
    ),
    scoutButtonHtml(p, uid),
    def.piece ? beastNoteHtml(p) : '',
    duelLineHtml(p, u, area === 'board' && cell === powersOf(p).duel?.cell),
    autoHalo(p) === uid ? `<p class="orb-line">${MARKS.halo.icon} Protected: the hero with the most items</p>` : '',
    p.orb?.defId === def.id ? `<p class="orb-line">🔮 Magic Orb: +1 ${TRAITS[p.orb.trait].name}${area === 'bench' ? ' (when fielded)' : ''}</p>` : '',
    p.twilight?.trait && p.twilight.holder === uid ? `<p class="orb-line twilight-line">🌗 Twilight Blessing: +1 ${TRAITS[p.twilight.trait].name}${area === 'bench' ? ' (when fielded)' : ''}</p>` : '',
    ...(p.mistOrbs ?? [])
      .filter((o) => o.holder === uid)
      .map(
        (o) => `<p class="orb-line">${traitBadgeHtml(o.trait)} ${orbName(o.trait)}: +1 ${TRAITS[o.trait].name}${area === 'bench' ? ' (when fielded)' : ''}
          <button class="chip" data-action="unequipMistOrb" data-orb="${o.uid}" title="Back to the inventory">✕</button></p>`,
      ),
    u.turretFrom !== undefined ? `<p class="commander-text">🗼 <b>Turret:</b> never moves in a fight. ${u.star < 3 ? `Next star on round ${roundLabel(u.turretFrom + TURRET_OF_GUARDIANS.starRounds * u.star)}.` : 'At its highest star.'}</p>` : '',
    u.signature ? `<p class="commander-text">🏅 <b>Hero card:</b> permanently has ${SIGNATURE.atk * 100}% more hybrid attack and ${SIGNATURE.hp * 100}% more max HP (included above).</p>` : '',
    u.merc ? `<p class="commander-text">💼 <b>Rogue Mercenary:</b> permanently deals ${ROGUE_MERCENARY.damage * 100}% more damage and has ${ROGUE_MERCENARY.hp} more max HP (included above). It stays through merges.</p>` : '',
  ].join('');

  // It covers the players list in the right column; the sell bar hangs off its bottom edge.
  return `<section class="unit-detail tier-${def.tier}" aria-label="${def.name} details">
    <div class="detail-scroll">
      <button class="close" data-action="closeUnit" aria-label="Close" title="Close (Esc)">×</button>
      <div class="detail-head">${portraitHtml(def.id, 'big')}<div class="detail-title">
        <h3>${isChosen(chosen, def.id) ? '<span title="Chosen">👑</span> ' : ''}${def.name}</h3>
        <p class="detail-tags"><span class="unit-star">${starsHtml(u)}</span><span class="detail-cost" title="${def.tier}-cost hero">${def.tier}g</span>${area === 'bench' ? '<span class="detail-bench">On bench</span>' : ''}</p>
      </div></div>
      <div class="detail-bars">
        <div class="detail-bar hp${hpUp > 1e-9 ? ' up' : ''}" title="HP: ${fmt(s.hp)}${hpUp > 1e-9 ? ` (+${fmt(hpUp)} from bonuses)` : ''}"><span style="width:100%"></span><b>${fmt(s.hp)}/${fmt(s.hp)}</b></div>
        <div class="detail-bar mana" title="Mana: starts empty; the skill casts when it is full"><span style="width:0%"></span><b>0/${fmt(s.maxMana)}</b></div>
      </div>
      <p class="detail-row" title="${position}"><svg class="row-glyph ${front ? 'front' : 'back'}" viewBox="0 0 30 20" aria-hidden="true"><circle cx="10" cy="5" r="3.6"/><circle cx="20" cy="5" r="3.6"/><circle cx="5" cy="15" r="3.6"/><circle cx="15" cy="15" r="3.6"/><circle cx="25" cy="15" r="3.6"/></svg><span>${front ? 'Front Row' : 'Back Row'}</span><small>${def.attackType ?? 'physical'}</small></p>
      <div class="detail-sec stat-grid">
        ${stat('🗡️', 'Attack', 'atk')}
        ${stat('✨', 'Magic attack', 'ap')}
        ${defStat('🛡️', 'Armor', 'armor')}
        ${defStat('💠', 'Magic resist', 'mr')}
        <span class="stat-cell${speedUp ? ' up' : ''}" title="Attack speed: ${perSec(attackInterval(s))} attacks a second${speedUp ? ` (+${fmt((s.attackSpeed - base.attackSpeed) * 100)}% from bonuses)` : ''}"><b><i aria-hidden="true">⚡</i>${perSec(attackInterval(s))}${speedUp ? '<em aria-hidden="true">▲</em>' : ''}</b></span>
        ${stat('🎯', 'Range', 'range')}
      </div>
      ${extras ? `<div class="stat-grid extra">${extras}</div>` : ''}
      ${traits ? `<div class="detail-sec detail-traits">${traits}</div>` : ''}
      <div class="detail-sec">
        <button class="detail-skill${skillOpen ? ' on' : ''}" data-action="toggleSkill" aria-expanded="${skillOpen}" title="Click for details"><span class="detail-skill-icon">${skillIcon(def.skill)}</span><span>${def.skill ? SKILLS[def.skill].name : 'Basic attacks'}</span></button>
        ${skillOpen ? `<div class="skill-pop">${skillHtml(def.skill, u.star, s, def.attackType ?? 'physical')}</div>` : ''}
      </div>
      ${def.piece ? '' : `<div class="detail-sec detail-equip">
        <p class="detail-equip-head">Equipment</p>
        <div class="kit-slots">${detailSlots(p, uid, levels)}</div>
      </div>`}
      ${notes.trim() ? `<div class="detail-sec detail-notes">${notes}</div>` : ''}
    </div>
    ${def.piece ? '' : `<button class="unit-sell" data-action="sellUnit" data-uid="${u.uid}" aria-label="Sell for ${price} gold" title="Sell (R)"><kbd>R</kbd><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7zm4 2v8h1.6v-8zm2.4 0v8H14v-8z"/></svg><span class="sell-price"><span class="sell-coin" aria-hidden="true"></span><b>${price}</b></span></button>`}
  </section>`;
}

// Choose which trait a Magic Orb boosts through this unit type, with the count it would give.
export function orbChoiceHtml(p: Player, uid: number, season: Season): string {
  const unit = [...p.board, ...p.bench].find((u) => u?.uid === uid)!;
  const def = UNIT_BY_ID[unit.defId];
  const before = playerTraitCounts(p);
  const rows = orbOptions(p.orbs[0], def.id, season)
    .map((id) => {
      const t = TRAITS[id];
      const after = traitCounts(p.board, { defId: def.id, trait: id }, fieldedMistOrbs(p), blessedTraits(p))[id] ?? 0;
      const from = before[id] ?? 0;
      const bp = traitLevel(id, after) > traitLevel(id, from) ? ` · reaches ${t.breakpoints[traitLevel(id, after) - 1]}!` : '';
      const own = def.traits.includes(id) ? 'counts double' : 'random pick';
      // Not data-trait: that attribute means "open this trait's popup" to the click handler.
      return `<button class="orb-option" data-action="useOrb" data-orb-trait="${id}">
        <span class="trait-icon">${traitBadgeHtml(t.id)}</span>
        <span><b>${t.name}</b> <small>${own}</small><br><small>${from} → ${after}${bp}</small></span>
      </button>`;
    })
    .join('');
  const replaces = p.orb ? `<p class="meta">Replaces your orb on ${UNIT_BY_ID[p.orb.defId].name} (+1 ${TRAITS[p.orb.trait].name}).</p>` : '';
  const benched = p.board.some((u) => u?.uid === uid) ? '' : '<p class="meta">Counts once this unit is on the board.</p>';
  return modalHtml(
    'closeOrb',
    'orb-popup',
    `<h2>🔮 Magic Orb: ${def.name}</h2>
    <p class="meta">Pick a trait. Every ${def.name} you field counts +1 for it, all game, until you use another orb.</p>
    ${replaces}${benched}
    <div class="orb-options">${rows}</div>`,
  );
}

// Gallery popup for any unit type: what it is, its numbers at every star, and its skill. Icons over labels:
// every icon says what it is on hover.
export function unitInfoHtml(defId: string, p: Player): string {
  const def = UNIT_BY_ID[defId];
  const stars = ([1, 2, 3] as const).map((star) => unitStats(def, star));
  const fmt = (n: number) => String(+n.toFixed(2));
  const row = (icon: string, title: string, value: (s: Stats) => string) =>
    `<tr><th title="${title}">${icon}</th>${stars.map((s) => `<td>${value(s)}</td>`).join('')}</tr>`;
  // Two stats that match at every star share a row.
  const pair = (a: [string, string, keyof Stats], b: [string, string, keyof Stats]) =>
    stars.every((s) => s[a[2]] === s[b[2]])
      ? row(a[0] + b[0], `${a[1]} and ${b[1].toLowerCase()}`, (s) => fmt(s[a[2]] as number))
      : row(a[0], a[1], (s) => fmt(s[a[2]] as number)) + row(b[0], b[1], (s) => fmt(s[b[2]] as number));
  const badges = [
    ...def.traits.map((id) => `<button class="info-trait" data-trait="${id}" title="${TRAITS[id].name}">${traitBadgeHtml(id)}</button>`),
    def.honorary ? `<button class="info-trait" data-trait="${def.honorary.trait}" title="${TRAITS[def.honorary.trait].name} bearer: gets the bonus, doesn't count">${bearerBadgeHtml(def.honorary.trait)}</button>` : '',
  ].join('');
  const magic = def.attackType === 'magic';
  const facts = [
    `<span title="${def.range <= 1 ? 'Melee' : `Range ${def.range}`}">${def.range <= 1 ? '⚔️' : `🏹 ${def.range}`}</span>`,
    `<span title="${magic ? 'Magic' : 'Physical'} basic attacks">${magic ? '✨' : '🗡️'}</span>`,
  ];
  const reward = Object.values(p.rewardUnit ?? {}).includes(def.id);
  const where = def.shop === false ? (reward ? 'Your grave reward · not in the shop' : 'Not in the shop: a trait reward') : def.locked ? 'In your shop only once unlocked' : '';
  const skill = def.skill
    ? `<h4>${skillIcon(def.skill)} ${SKILLS[def.skill].name}</h4><p class="skill trait-desc">${descHtml(SKILLS[def.skill], 0, def.attackType)}</p>`
    : `<h4>${skillIcon(undefined)} <small>placeholder</small></h4>
      <p class="skill trait-desc">At full mana, the next attack deals ${Math.round(stars[0].castMult * 100)}% magic attack
      (${stars.map((s) => `<span>${Math.round(s.ap * s.castMult)}</span>`).join('<i> / </i>')}) as magic damage.</p>`;
  return modalHtml(
    'closeUnitInfo',
    'trait-popup unit-info',
    `<span class="unit-info-cost" title="${unitPrice(def.id)} gold">💰${unitPrice(def.id)}</span>
    <h2 class="trait-title tier-${def.tier}">${portraitHtml(def.id, 'big')} ${def.name}</h2>
    <div class="info-row"><span class="info-traits">${badges}</span><span class="info-facts">${facts.join('')}</span></div>
    ${where ? `<p class="meta">${where}</p>` : ''}
    <table class="unit-stats">
      <thead><tr><th></th><th>★</th><th>★★</th><th>★★★</th></tr></thead>
      <tbody>
        ${row('❤️', 'HP', (s) => fmt(s.hp))}
        ${pair(['🗡️', 'Attack', 'atk'], ['✨', 'Magic attack', 'ap'])}
        ${pair(['🛡️', 'Armor', 'armor'], ['💠', 'Magic resist', 'mr'])}
        ${row('⚡', 'Attack speed', (s) => `${(TICKS_PER_SECOND / attackInterval(s)).toFixed(2)}/s`)}
        ${row('💧', 'Mana', (s) => fmt(s.maxMana))}
      </tbody>
    </table>
    ${skill}`,
  );
}

// The unit's skill, its current star's numbers highlighted; or the placeholder cast.
function skillHtml(skillId: string | undefined, star: number, s: Stats, attackType: DamageType): string {
  if (!skillId) {
    return `<h4>✨ Skill <small>placeholder</small></h4>
      <p class="skill">At full mana, the next attack deals ${Math.round(s.castMult * 100)}% magic attack (${Math.round(s.ap * s.castMult * (1 + s.skillAmp))}) as magic damage.</p>`;
  }
  const skill = SKILLS[skillId];
  return `<h4>${skillIcon(skillId)} ${skill.name}</h4><p class="skill trait-desc">${skillDescHtml(skill, star, s, attackType)}</p>`;
}

// A skill's text at every star (this one highlighted), and where a value is a share of attack, magic attack or
// max HP, the number it comes to now: "80% (124) of attack".
function skillDescHtml(src: DescSource, star: number, s: Stats, attackType: DamageType): string {
  const values = src.values();
  const base: [RegExp, (s: Stats) => number][] = [
    [/^ of (?:its )?higher of attack and magic attack/, (x) => Math.max(x.atk, x.ap)],
    [/^ of (?:its )?magic attack/, (x) => x.ap],
    [/^ of (?:its )?attack/, (x) => x.atk],
    [/^ of its max HP/, (x) => x.hp],
  ];
  return src.desc.replace(/\{(\w+)\}/g, (match: string, key: string, offset: number, whole: string) => {
    const after = whole.slice(offset + match.length);
    const cls = damageClass(src, key, attackType, s);
    const shown = wrapDamage(cls, levelsHtml(values[key], star));
    const cur = values[key][star - 1] ?? values[key][0];
    // A threshold ('left below 8% of its max HP') is the enemy's HP, not a number this hero has.
    const threshold = /below $/.test(whole.slice(0, offset));
    const rule = cur?.endsWith('%') && !threshold ? base.find(([re]) => re.test(after)) : undefined;
    if (!rule) return shown;
    // Skill damage gets the skill and damage bonuses, as in combat (before the target's defenses).
    const damage = /^[^.]*?damage/.test(after.slice(0, 60)) ? (1 + s.skillAmp) * (1 + s.damageAmp) : 1;
    const n = Math.round((parseFloat(cur) / 100) * rule[1](s) * damage);
    return `${shown} <b class="calc${cls ? ` ${cls}` : ''}" title="Now, with this hero's stats">(${n})</b>`;
  });
}

// The hero card's item slots, as in the Equipment panel: click an item for its details; with an item picked up,
// click a slot to equip it here.
function detailSlots(p: Player, uid: number, levels: TraitLevels): string {
  const slots: string[] = heldBy(p, uid).flatMap((it) => {
    const def = ITEMS[it.id];
    const tier = effectiveTier(it, levels);
    const chip = `<div class="item-chip${tier ? '' : ' inactive'}" data-item="${it.uid}" title="${def.name}${def.trait ? ` (${tier ? `tier ${tier}` : 'inactive'})` : ''}. ${itemText(def, tier || it.tier, p)}"><span class="item-icon">${itemIcon(def.id)}</span>${def.trait ? `<b>T${tier || it.tier}</b>` : ''}</div>`;
    return [`<div class="gear-slot" data-gear-unit="${uid}">${chip}</div>`, ...Array.from({ length: (def.slots ?? 1) - 1 }, () => `<div class="gear-slot taken" data-gear-unit="${uid}"></div>`)];
  });
  while (slots.length < MAX_ITEMS_PER_UNIT) slots.push(`<div class="gear-slot" data-gear-unit="${uid}"></div>`);
  return slots.join('');
}

// Popup for a bearer: who holds a membership-granting item, what it gets, what it gives.
export function bearerDetailHtml(p: Player, itemUid: number, chosen: Record<string, string>): string {
  const it = p.items.find((i) => i.uid === itemUid)!;
  const def = ITEMS[it.id];
  const grant = def.grantsMembership!;
  const trait = TRAITS[grant.trait];
  const levels = playerTraits(p);
  const level = levels[grant.trait] ?? 0;
  const holder = [...p.board, ...p.bench].find((u) => u?.uid === it.holder);
  const aura = auraGrants(p, levels, chosen).get(itemUid);
  const bonus = level
    ? trait.mods({ level, member: true, cell: -1, chosen: false, stacks: 0, leader: false }).map(modText).join(', ')
    : `nothing until ${trait.name} is active`;
  const who = holder ? `${UNIT_BY_ID[holder.defId].name} ${starsHtml(holder)}` : 'nobody';
  return modalHtml(
    'closeBearer',
    'trait-popup',
    `<h2 class="trait-title"><span class="trait-icon">${bearerBadgeHtml(grant.trait)}</span> ${def.name} bearer <small>1/1</small></h2>
    <p class="trait-desc"><b>${who}</b> holds the ${itemIcon(def.id)} ${def.name}.</p>
    <ul class="bearer-facts">
      <li>Gets the ${traitBadgeHtml(trait.id)} ${trait.name} unit bonus: <b>${bonus}</b>.</li>
      <li>Does <b>not</b> count toward ${trait.name}.</li>
      ${aura ? `<li>Gives ${auraText(aura)}, to ${aura.receivers} unit${aura.receivers === 1 ? '' : 's'} now.</li>` : ''}
      ${def.forbidden ? `<li>${TRAITS[def.forbidden].name} units can't hold it.</li>` : ''}
    </ul>`,
  );
}

// What an item does, who holds it and who can. `actions`: offer to equip or take it off (not in a fight).
export function itemDetailHtml(p: Player, uid: number, actions: boolean, chosen: Record<string, string> = {}): string {
  const it = p.items.find((i) => i.uid === uid)!;
  const def = ITEMS[it.id];
  const levels = playerTraits(p);
  const tier = effectiveTier(it, levels);
  const holder = [...p.board, ...p.bench].find((u) => u?.uid === it.holder);
  const aura = auraGrants(p, levels, chosen).get(uid);
  const trait = def.trait ? TRAITS[def.trait] : null;
  const facts = [
    holder ? `Held by <b>${UNIT_BY_ID[holder.defId].name} ${starsHtml(holder)}</b>.` : 'Not equipped.',
    trait && !tier ? `<b>Inactive:</b> works once ${traitBadgeHtml(trait.id)} ${trait.name} is active.` : '',
    def.membersOnly ? `Only ${traitBadgeHtml(trait!.id)} ${trait!.name} units can hold it.` : '',
    def.forbidden ? `${traitBadgeHtml(def.forbidden)} ${TRAITS[def.forbidden].name} units can't hold it.` : '',
    def.slots && def.slots > 1 ? `Takes ${def.slots} item slots.` : '',
    def.gift ? `Counter: <b>${it.count ?? 0}</b> execution${it.count === 1 ? '' : 's'}, +${Math.round(giftDamage(it.count ?? 0) * 100)}% damage.` : '',
    def.plunder ? `Plundered: <b>${it.count ?? 0}</b> / ${def.plunder.goldCap} gold${plunderDamage(it.count ?? 0) ? `, now +${Math.round(plunderDamage(it.count ?? 0) * 100)}% damage` : ''}.` : '',
    aura ? `Gives ${auraText(aura)}, to ${aura.receivers} unit${aura.receivers === 1 ? '' : 's'} now.` : '',
  ].filter(Boolean);
  if (baseItemOf(def.id) === ESSENCE_CORE) facts.unshift(...essenceFacts(p));
  return modalHtml(
    'closeItem',
    'trait-popup',
    `<h2 class="trait-title"><span class="trait-icon">${itemIcon(def.id)}</span> ${def.name}${trait ? ` <small>tier ${tier || it.tier}</small>` : ''}</h2>
    <p class="meta">${trait ? `${trait.name} item` : def.exclusive ? 'Commander item' : def.basic ? 'Basic item' : `${EQUIPMENT_GROUPS.find((g) => g.id === def.group)?.name ?? ''} equipment`.trim()} · ${def.kind}</p>
    <p class="trait-desc">${itemText(def, tier || it.tier, p)}</p>
    <ul class="bearer-facts">${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
    ${actions ? `<div class="item-actions">
      <button class="primary" data-action="pickUpItem" data-item-uid="${uid}">${holder ? 'Move' : 'Equip'}</button>
      ${holder ? `<button data-action="takeOffItem" data-item-uid="${uid}">Take off</button>` : ''}
    </div>` : ''}`,
  );
}

// --- Commanders ---

// The pick at the start of the game. It can't be dismissed: every player needs a commander.
// The start-of-game pick: a roster of small tiles on the left (click to look), the one looked at in full
// on the right with its Choose button. Nothing folds, so the grid never shifts.
// The wheel, after the commander pick: it spins onto the match's power card rule, then Start closes it.
export const WHEEL_FACES: Record<WheelRule, { name: string; desc: string; color: string }> = {
  gold: { name: 'All Gold', color: '#b8892a', desc: 'Every power card is gold (III), on I-2, II-3 and III-3.' },
  economic: { name: 'Economy', color: '#2f8a55', desc: 'Every power card is gold (III) and an economic card, on I-2, II-3 and III-3.' },
  commander: { name: 'Commander', color: '#6a4fc4', desc: 'I-2 is the commander card pick. Power cards come on II-3 and III-3.' },
  blessing1: { name: 'Blessing', color: '#2f78b8', desc: 'I-2 deals only Badges (purple) or Blessings (gold), its tier rolled between the two. II-3 and III-3 as usual.' },
  hero: { name: 'Hero Gift', color: '#c06a2a', desc: 'Every time you pick a power card, also gain a random hero: 3-gold on I-2, 4-gold on II-3, 5-gold on III-3.' },
  early: { name: 'Early Cards', color: '#3a9aa0', desc: 'Power cards come on I-2, I-3 and I-4 instead of I-2, II-3 and III-3.' },
  blessing2: { name: 'Synergy', color: '#b8434f', desc: 'II-3 deals only synergy cards (purple): the ones that boost a synergy, like KO Punch or Titan Uplink. I-2 and III-3 as usual.' },
};
export function wheelHtml(rule: WheelRule, done: boolean): string {
  const seg = 360 / WHEEL_RULES.length;
  const mid = (i: number) => seg * i + seg / 2;
  // One equal slice per rule; spin a few turns, then stop with `rule`'s slice centred under the pointer.
  const turn = 360 * 5 - mid(WHEEL_RULES.indexOf(rule));
  const labels = WHEEL_RULES.map((r, i) => `<span class="wheel-label" style="--at:${mid(i)}deg">${svgImg(WHEEL_SVGS[r])}</span>`).join('');
  const slices = WHEEL_RULES.map((r, i) => `${WHEEL_FACES[r].color} ${seg * i}deg ${seg * (i + 1)}deg`).join(', ');
  return `<div class="overlay commander-overlay"><div class="dialog modal wheel-dialog" role="dialog" aria-modal="true" aria-labelledby="wheel-title">
    <h2 class="trait-title" id="wheel-title">Spin the wheel</h2>
    <p class="meta">It sets how power cards work this match, for everyone.</p>
    <div class="wheel-wrap"><span class="wheel-pointer" aria-hidden="true"></span>
      <div class="wheel${done ? '' : ' spinning'}" style="--turn:${turn}deg; background: conic-gradient(${slices})" aria-hidden="true">${labels}</div>
    </div>
    <div class="wheel-result" aria-live="polite">${
      done ? `<h3><span class="wheel-dot" style="background:${WHEEL_FACES[rule].color}" aria-hidden="true">${svgImg(WHEEL_SVGS[rule])}</span>${WHEEL_FACES[rule].name}</h3><p class="commander-text">${WHEEL_FACES[rule].desc}</p><button data-action="wheelDone">Start</button>` : ''
    }</div>
  </div></div>`;
}

export function commanderPickHtml(selected: string | null = null): string {
  const all = Object.values(COMMANDERS);
  const c = (selected && COMMANDERS[selected]) || all[0];
  const tiles = all
    .map(
      (o) => `<button class="commander-tile${o.id === c.id ? ' on' : ''}" data-action="previewCommander" data-commander="${o.id}" aria-pressed="${o.id === c.id}" title="${o.name}, ${o.title}">
        <span class="commander-portrait">${commanderIcon(o.id)}</span>
        <b>${o.name}</b><small>${o.title}</small>
      </button>`,
    )
    .join('');
  return `<div class="overlay commander-overlay"><div class="dialog modal commander-start" role="dialog" aria-modal="true" aria-labelledby="commander-start-title">
    <header class="commander-start-head">
      <div>
        <h2 class="trait-title" id="commander-start-title">Choose your commander</h2>
        <p class="meta">Your commander is you: it holds your HP, and its power works for you all game.</p>
      </div>
      <span class="commander-count">${all.length} commanders · arrow keys to browse</span>
    </header>
    <div class="commander-roster" role="group" aria-label="Commanders" data-keep-scroll="commander-roster">${tiles}</div>
    <section class="commander-detail" aria-live="polite">
      <div class="commander-detail-body" data-keep-scroll="commander-detail">
        <div class="commander-hero">
          <span class="commander-hero-portrait">${commanderIcon(c.id)}</span>
          <div>
            <h3>${c.name}</h3>
            <small>${c.title}</small>
          </div>
        </div>
        <div class="commander-block">
          <h4 class="commander-label">Power</h4>
          <p class="commander-text">${c.desc}</p>
        </div>
        <div class="commander-block commander-card-block">
          <h4 class="commander-label">Commander card</h4>
          <div class="commander-card-name"><span class="commander-card-icon">${commanderCardIcon(c.id)}</span>${c.card.name}</div>
          <div class="commander-face">
            <span class="card-tag own">⬆ On ${c.name}</span>
            <p class="commander-text">${c.card.selfDesc}</p>
          </div>
          <div class="commander-face">
            <span class="card-tag">🤝 On another commander</span>
            <p class="commander-text">${c.card.otherDesc ?? c.desc}</p>
          </div>
        </div>
      </div>
      <footer class="commander-detail-foot">
        <button class="primary commander-choose" data-action="pickCommander" data-commander="${c.id}">Choose ${c.name}</button>
      </footer>
    </section>
  </div></div>`;
}

// A card pick (the commander card, the power cards): the offered cards side by side, in full. Each has one
// reroll; the dialog can be minimized and reopened from the card tray in the commander panel.
interface PickCard {
  icon: string;
  name: string;
  sub: string;
  tag: string;
  cls: string; // 'own' for the commander's own card, 'tier-…' for a power card
  desc: string;
  take: string; // data attributes of the card itself: clicking it takes it
  reroll: string | null; // data attributes of its reroll button; null: no reroll left
  rerollWhy: string; // why the reroll is off; '' with no reroll: no button at all
  rerollTitle?: string; // the button's tooltip; default: once per card
}
function pickDialogHtml(title: string, meta: string, cards: PickCard[]): string {
  const html = cards
    .map(
      (c) => `<div class="pick-slot">
        <article class="pick-card ${c.cls}" ${c.take} role="button" tabindex="0" title="Take ${c.name}">
          <span class="pick-card-icon">${c.icon}</span>
          <h3>${c.name}</h3>
          <small>${c.sub}</small>
          ${c.tag}
          <p class="commander-text">${c.desc}</p>
        </article>
        ${c.rerollWhy || c.reroll ? `<button class="pick-card-reroll" ${c.reroll ?? 'disabled'} title="${c.reroll ? c.rerollTitle ?? 'Reroll this card (once)' : c.rerollWhy}" aria-label="Reroll this card">↻</button>` : ''}
      </div>`,
    )
    .join('');
  return `<div class="overlay"><div class="dialog modal card-pick">
    <header class="card-pick-head">
      <div>
        <h2 class="trait-title">${title}</h2>
        <p class="meta">${meta}</p>
      </div>
      <button class="card-pick-min" data-action="hideCards" title="Minimize: pick later from the card tray" aria-label="Minimize">—</button>
    </header>
    <div class="card-pick-row">${html}</div>
  </div></div>`;
}

// The commander card pick (round 2).
export function cardOfferHtml(p: Player): string {
  const cards = (p.cardOffer ?? []).map((id, slot): PickCard => {
    const c = COMMANDERS[id];
    const face = cardFace(p, id);
    const used = p.cardRerolled?.[slot];
    return {
      icon: commanderCardIcon(c.id),
      name: c.card.name,
      sub: `${commanderIcon(c.id)} ${c.name}'s card`,
      tag: `<span class="card-tag tier-gold">★ Gold</span> <span class="card-tag${face.self ? ' own' : ''}">${face.self ? '⬆ Upgrade' : '🤝 Borrow power'}</span>`,
      cls: `tier-gold${face.self ? ' own' : ''}`, // commander cards count as gold cards
      desc: face.desc,
      take: `data-action="pickCard" data-card="${id}"`,
      reroll: used ? null : `data-action="rerollCard" data-slot="${slot}"`,
      rerollWhy: 'Already rerolled',
    };
  });
  return pickDialogHtml(
    'Choose a commander card',
    "Your own commander's card upgrades its power; another's lends you that power.  No time limit: it waits until you pick.",
    cards,
  );
}

// A power card pick, at the tier the match rolled for this round.
export function powerOfferHtml(state: GameState, p: Player): string {
  const offer = p.powerOffer!;
  const others = canRerollPower(state, p); // a card not shown in this offer yet
  const left = offer.cards.length - offer.rerolls; // one per card, spent on any of them
  const cards = offer.cards.map((id, slot): PickCard => {
    const c = POWER_CARDS[id];
    return {
      icon: powerCardIcon(id),
      name: powerCardName(id, offer.tier),
      sub: 'Power card',
      tag: `<span class="card-tag tier-${offer.tier}">★ ${offer.tier[0].toUpperCase()}${offer.tier.slice(1)}</span>`,
      cls: `tier-${offer.tier}`,
      desc: c.desc(offer.tier, seasonOf(state)),
      take: `data-action="pickPower" data-card="${id}"`,
      reroll: left === 0 || !others ? null : `data-action="rerollPower" data-slot="${slot}"`,
      rerollWhy: others ? 'No rerolls left' : 'No other power cards left',
      rerollTitle: `Reroll this card (${left} left, shared by both cards)`,
    };
  });
  const raised = offer.from ? ` 🐉 Raised from ${offer.from[0].toUpperCase()}${offer.from.slice(1)} by Zhu Yong.` : '';
  return pickDialogHtml('Choose a power card', `Yours for the rest of the game. No time limit: it waits until you pick, but nothing comes if the game ends first.${raised}`, cards);
}

// Prime Selection: choose a faction or role orb. Each option shows how many of the player's heroes are in it.
export function factionOrbOfferHtml(p: Player): string {
  const mine = new Set([...p.board, ...p.bench].flatMap((u) => (u ? [u.defId] : [])));
  const cards = (p.factionOrbOffer ?? []).map((id): PickCard => {
    const n = [...mine].filter((d) => UNIT_BY_ID[d].traits.includes(id)).length;
    return {
      icon: `<span class="pick-card-badge">${traitBadgeHtml(id)}</span>`,
      name: TRAITS[id].name,
      sub: orbName(id),
      tag: `<span class="card-tag${n ? ' own' : ''}">${n ? `${n} of your heroes` : 'None of yours yet'}</span>`,
      cls: '',
      desc: `Put it on a hero like an item: +1 to ${TRAITS[id].name} while that hero is fielded.`,
      take: `data-action="pickFactionOrb" data-trait="${id}"`,
      reroll: null,
      rerollWhy: '',
    };
  });
  return pickDialogHtml('Choose an orb', 'Prime Selection. No time limit: it waits until you pick.', cards);
}

// Johnson's Den: pick one of the Johnnies on offer (each a different faction and role).
// The Johnnies all share a name and face, so each card is its two traits (with how many of the player's own
// heroes, board and bench, already share each), then the shop heroes that have both: its twins, a full
// overlap that takes both traits up together.
export function johnnieOfferHtml(p: Player): string {
  const mine = new Set([...p.board, ...p.bench].flatMap((u) => (u ? [u.defId] : [])));
  const have = (t: string) => [...mine].filter((id) => UNIT_BY_ID[id].traits.includes(t)).length;
  // With Johnnie added: does a trait reach a breakpoint (the next one up, or the first)?
  const reaches = (t: string) => TRAITS[t].breakpoints.includes(have(t) + 1);
  const offer = p.johnnie?.offer ?? [];
  // The best fit: the most of your heroes sharing its traits, a breakpoint reached counting extra. Only when
  // the options differ, so a fresh board gets no ribbon.
  const fit = (id: string) => UNIT_BY_ID[id].traits.reduce((s, t) => s + have(t) + (reaches(t) && have(t) ? 2 : 0), 0);
  const fits = offer.map(fit);
  const best = Math.max(0, ...fits);
  const ribbon = best > Math.min(...fits);
  const cards = offer
    .map((id, i) => {
      const traits = UNIT_BY_ID[id].traits;
      const faction = traits.find((t) => TRAITS[t].kind === 'faction') ?? traits[0];
      const lines = traits
        .map((t) => {
          const n = have(t);
          const next = TRAITS[t].breakpoints.find((b) => b >= n + 1);
          const status = reaches(t)
            ? `<b class="johnnie-reach" title="With this Johnnie, ${TRAITS[t].name} reaches ${n + 1}">▲ ${n + 1}</b>`
            : next
              ? `<span class="johnnie-progress" title="With this Johnnie: ${n + 1} of ${next} for the next level">${n + 1}/${next}</span>`
              : '';
          return `<span class="johnnie-trait">${traitBadgeHtml(t)}<span class="johnnie-trait-name">${TRAITS[t].name}<small>${TRAITS[t].kind === 'faction' ? 'Faction' : 'Role'}${n ? ` · <b class="johnnie-have" title="${n} of your heroes have it">${n} owned</b>` : ''}</small></span>${status}</span>`;
        })
        .join('');
      const twins = UNITS.filter((u) => u.shop !== false && !u.piece && traits.every((t) => u.traits.includes(t))).sort((x, y) => x.tier - y.tier);
      const twinHtml = twins.length
        ? twins.map((u) => `<span class="johnnie-twin${mine.has(u.id) ? ' owned' : ''}">${portraitHtml(u.id, 'tiny')}<span class="johnnie-twin-name">${u.name}</span><small>${u.tier}g</small>${mine.has(u.id) ? '<small class="johnnie-owned">owned</small>' : ''}</span>`).join('')
        : '<span class="johnnie-twin none">No hero shares both</span>';
      const isBest = ribbon && fits[i] === best;
      const label = traits.map((t) => TRAITS[t].name).join(' ');
      return `<button class="johnnie-option${isBest ? ' best' : ''}" data-action="pickJohnnie" data-johnnie="${id}" style="--faction:${hex(TRAIT_BADGES[faction].color)}" aria-label="Take the ${label} Johnnie">
        ${isBest ? '<span class="johnnie-ribbon">Best fit</span>' : ''}
        <span class="johnnie-traits">${lines}</span>
        <span class="johnnie-twins"><small class="johnnie-label">Same pair in the shop</small>${twinHtml}</span>
        <span class="johnnie-take">Take</span>
      </button>`;
    })
    .join('');
  return `<div class="overlay"><div class="dialog modal johnnie-den" role="dialog" aria-modal="true" aria-labelledby="johnnie-den-title">
    <header class="card-pick-head">
      <span class="johnnie-den-icon">${commanderIcon('johnson')}</span>
      <div>
        <h2 class="trait-title" id="johnnie-den-title">Johnnie's Den</h2>
        <p class="meta">Pick one Johnnie: yours free now, then it turns up in your shop for 0g. It keeps this faction and role.</p>
      </div>
      <button class="card-pick-min" data-action="hideDen" title="Minimize: pick later from your commander panel" aria-label="Minimize">—</button>
    </header>
    <div class="johnnie-options">${cards}</div>
  </div></div>`;
}

// The basic item pick (round 2): a few random basic items, take one.
export function itemOfferHtml(p: Player): string {
  const cards = (p.itemOffer ?? [])
    .map((id) => {
      const def = ITEMS[id];
      const group = def.group ? EQUIPMENT_GROUPS.find((g) => g.id === def.group)!.name : def.kind;
      return `<button class="commander-option" data-action="pickItem" data-item-id="${id}">
        <span class="commander-portrait">${itemIcon(def.id)}</span>
        <b>${def.name}</b><small>${group}</small>
        <span class="commander-text">${itemText(def, 1)}</span>
      </button>`;
    })
    .join('');
  return `<div class="overlay"><div class="dialog modal commander-pick item-pick">
    <header class="card-pick-head">
      <div>
        <h2 class="trait-title">${p.offerFrom === 'basic' || ITEMS[p.itemOffer?.[0] ?? '']?.basic ? 'Choose a basic item' : p.offerFrom === 'loot' ? `Monster loot: choose one${p.loot ? ` (${p.loot} more after this)` : ''}` : p.offerFrom === 'enhancedChest' ? 'Enhanced Equipment Chest: choose one' : 'Equipment Chest: choose one'}</h2>
        <p class="meta">It goes to your items: equip it on any hero.</p>
      </div>
      <button class="card-pick-min" data-action="hideItems" title="Minimize: check your heroes and items, then pick from your commander panel" aria-label="Minimize">—</button>
    </header>
    <div class="commander-options">${cards}</div>
  </div></div>`;
}

// The Box round. Top: a turn banner and the pick order (lowest HP first), each seat filling in with what it took.
// Below: the prizes by kind (heroes, orbs, items), each saying how it fits the player's board. Picks are revealed one
// at a time (`shown` of them; `fresh` is the one just revealed, stamped with a little motion). On the person's turn
// a click selects (`selected`), and Take confirms: a pick can't be undone.
export function boxHtml(state: GameState, me: Player, shown: number, selected: number | null, fresh: number | null): string {
  const box = state.box!;
  shown = Math.min(shown, box.picks.length); // only picks already made can be shown
  const nameOf = (id: string) => (id === me.id ? 'You' : state.players.find((x) => x.id === id)!.name);
  const turn = box.order[shown] ?? null;
  const mine = turn === me.id && shown === box.picks.length;
  const takenBy = (i: number) => {
    const k = box.picks.slice(0, shown).indexOf(i);
    return k >= 0 ? box.order[k] : null;
  };
  const owned = [...me.board, ...me.bench].filter((u): u is NonNullable<typeof u> => !!u);
  const active = playerTraits(me);
  const heroesWith = (trait: string) => new Set(owned.filter((u) => UNIT_BY_ID[u.defId].traits.includes(trait)).map((u) => u.defId)).size;
  const face = (prize: BoxPrize): { icon: string; title: string; sub: string; text: string; tag: string } => {
    if (prize.kind === 'hero') {
      const def = UNIT_BY_ID[prize.defId];
      const have = owned.filter((u) => u.defId === def.id).reduce((n, u) => n + copiesOf(u), 0);
      // Its synergies' badges (ringed when active on your board), named on hover.
      const traits = def.traits.map((t) => `<span class="box-trait${active[t] ? ' on' : ''}">${traitBadgeHtml(t)}</span>`).join('');
      return { icon: portraitHtml(def.id, 'big'), title: def.name, sub: `${def.tier}-cost`, text: `<span class="box-traits">${traits}</span>`, tag: have ? `You have ${have}` : '' };
    }
    if (prize.kind === 'item') {
      const def = ITEMS[prize.id];
      const group = def.group ? EQUIPMENT_GROUPS.find((g) => g.id === def.group)!.name : def.kind;
      return { icon: itemIcon(def.id), title: def.name, sub: group, text: '', tag: '' };
    }
    if (prize.kind === 'orb') {
      const n = heroesWith(prize.trait);
      return {
        icon: `<span class="box-orb">${traitBadgeHtml(prize.trait)}</span>`,
        title: TRAITS[prize.trait].name,
        sub: orbName(prize.trait),
        text: '',
        tag: n ? `${n} of your heroes` : '',
      };
    }
    return { icon: '<span class="box-orb capacity" aria-label="+1"><i class="plus"></i></span>', title: 'Capacity Orb', sub: '+1 hero slot, once a game', text: '', tag: '' };
  };
  const card = (i: number) => {
    const prize = box.prizes[i];
    const by = takenBy(i);
    const f = face(prize);
    const had = !by && !canTake(box, me, i); // a Capacity Orb, and I already took one
    const pickable = mine && !by && !had;
    const cls = ['box-prize', prize.kind, by || had ? 'taken' : '', pickable ? 'pickable' : '', selected === i ? 'selected' : '', by && fresh === i ? 'fresh' : ''].filter(Boolean).join(' ');
    const tier = prize.kind === 'hero' ? ` style="--tier-color: var(--tier-${UNIT_BY_ID[prize.defId].tier})"` : '';
    return `<button class="${cls}"${tier} ${pickable ? `data-action="boxSelect" data-prize="${i}" aria-pressed="${selected === i}"` : 'disabled'} aria-label="${f.title}, ${f.sub}${by ? `, taken by ${nameOf(by)}` : had ? ', you already have one' : ''}">
      ${f.tag && !by ? `<span class="box-tag">${f.tag}</span>` : ''}
      <span class="box-icon">${f.icon}</span>
      <span class="box-name"><b>${f.title}</b><small>${f.sub}</small></span>
      ${f.text ? `<span class="box-text">${f.text}</span>` : ''}
      ${by ? `<span class="box-stamp">${by === me.id ? 'Yours' : `Taken · ${nameOf(by)}`}</span>` : had ? '<span class="box-stamp">Already have one</span>' : ''}
    </button>`;
  };
  const section = (title: string, kinds: BoxPrize['kind'][], cls: string) => {
    const ids = box.prizes.flatMap((x, i) => (kinds.includes(x.kind) ? [i] : []));
    if (!ids.length) return '';
    const left = ids.filter((i) => !takenBy(i)).length;
    return `<section class="box-group ${cls}" style="--n:${ids.length}"><h3>${title}<small>${left} of ${ids.length} left</small></h3><div class="box-grid">${ids.map(card).join('')}</div></section>`;
  };
  // The pick order: a seat per player, filling in with what they took; bonus picks (Vex) come last.
  const firstBonus = box.order.length - (box.bonus ?? 0);
  const seats = box.order
    .map((id, k) => {
      const p = state.players.find((x) => x.id === id)!;
      const got = k < shown ? face(box.prizes[box.picks[k]]) : null;
      const bonus = k >= firstBonus;
      const cls = ['box-seat', id === me.id ? 'me' : '', k === shown ? 'now' : '', got ? 'done' : '', bonus ? 'bonus' : ''].filter(Boolean).join(' ');
      return `<li class="${cls}" title="${nameOf(id)}: ${p.hp} HP${bonus ? ' · bonus pick' : ''}${got ? ` · took ${got.title}` : ''}">
        <span class="box-seat-n">${bonus ? '🎁' : k + 1}</span>
        <span class="box-seat-who"><b>${nameOf(id)}</b><small>♥ ${p.hp}</small></span>
        <span class="box-seat-got">${got ? `<span class="box-seat-icon">${got.icon}</span>` : k === shown ? '<span class="box-dots"><i></i><i></i><i></i></span>' : ''}</span>
      </li>`;
    })
    .join('');
  // My next pick still to come (a bonus pick can follow my own).
  const myAt = box.order.indexOf(me.id, shown);
  const before = myAt < 0 ? 0 : myAt - shown;
  const banner =
    turn === null
      ? { cls: 'done', head: 'All picks are in', sub: 'What nobody took is gone; heroes go back to the pool.' }
      : mine
        ? { cls: 'mine', head: shown >= firstBonus ? 'Your bonus pick' : 'Your pick', sub: 'Choose a prize, then Take it.' }
        : before > 0
          ? { cls: 'wait', head: `${nameOf(turn)} is picking`, sub: `${before} ${before === 1 ? 'pick' : 'picks'} before yours` }
          : { cls: 'wait', head: `${nameOf(turn)} is picking`, sub: 'You already picked.' };
  const chosen = selected !== null && mine ? face(box.prizes[selected]).title : null;
  const action =
    turn === null
      ? '<button class="box-cta" data-action="boxDone">Continue</button>'
      : mine
        ? `<button class="box-cta" ${chosen ? 'data-action="pickBox"' : 'disabled'}>${chosen ? `Take ${chosen}` : 'Select a prize'}</button>`
        : '';
  return `<div class="overlay"><div class="dialog modal box-round" role="dialog" aria-labelledby="box-title" data-keep-scroll="box">
    <header class="box-head">
      <div class="box-title"><span class="box-kicker">Stage ${roman(box.stage)}</span><h2 id="box-title">Box Round</h2></div>
      <div class="box-banner ${banner.cls}" aria-live="polite"><b>${banner.head}</b><small>${banner.sub}</small></div>
    </header>
    <ol class="box-seats" aria-label="Pick order, lowest HP first">${seats}</ol>
    <div class="box-row">${section('Heroes', ['hero'], 'heroes')}${section('Orbs', ['capacity', 'orb'], 'orbs')}</div>
    ${section('Items', ['item'], 'items')}
    ${action ? `<footer class="box-foot"><small>Lowest HP picks first</small>${action}</footer>` : ''}
  </div></div>`;
}

// You, beside the board: your commander, your HP, its power and its card.
// Which part of the commander panel is unfolded: the innate power's text, or the card's. Null: both folded.
export type CommanderSection = 'innate' | 'card' | 'power1' | 'power2' | 'power3';

// Its status lines and buttons always show; the two descriptions fold away behind tabs (one open at a time).
// `min`: folded to its head and HP bar, so the panels above it get the room.
export function commanderPanelHtml(p: Player, hp: number, round = 0, open: CommanderSection | null = null, tiers?: (PowerTier | null)[], shield = p.shield ?? 0, wheel?: WheelRule, season?: Season, min = false): string {
  if (!p.commander) return '';
  const c = COMMANDERS[p.commander];
  const card = p.commanderCard ? COMMANDERS[p.commanderCard] : null;
  tiers = tiers?.map((t) => t && raisedTier(p, t).tier); // Zhu Yong: the tier this player will be offered
  // HP in red, the shield in white after it; past full, the bar rescales to fit both.
  const full = Math.max(START_HP, hp + shield);
  const share = Math.max(0, hp / full);
  const tab = (section: CommanderSection, label: string) =>
    `<button class="commander-tab${open === section ? ' on' : ''}" data-action="commanderSection" data-section="${section}" aria-expanded="${open === section}">${label} <span class="caret">${open === section ? '▴' : '▾'}</span></button>`;
  const tabs = tab('innate', `${commanderIcon(c.id)} Power`);
  // The card tray: the commander card (I-2, commander wheel only), then a slot per power card round.
  const commanderRound = !tiers?.[0];
  const rounds = powerRoundsOf(wheel);
  const slots = rounds.map((r, k) => ({ r, t: tiers?.[k] })).filter((s, k) => (tiers ? s.t : k > 0));
  const cardSlot = card
    ? `<button class="card-slot filled tier-gold${open === 'card' ? ' on' : ''}" data-action="commanderSection" data-section="card" data-card-slot="0" title="${card.card.name}">
        <span>${commanderCardIcon(card.id)}</span><small>${card.card.name}</small></button>`
    : p.cardOffer
      ? `<button class="card-slot waiting tier-gold" data-action="showCards" data-card-slot="0" title="Pick your commander card"><span>🂠</span><small>Pick</small></button>`
      : `<div class="card-slot tier-gold" data-card-slot="0" title="Commander card (gold), on stage I-2"><span>🂠</span><small>I-2</small></div>`;
  const powerSlot = (i: number) => {
    const { r, t } = slots[i - 1];
    const have = p.powerCards?.[i - 1];
    if (have) {
      const section = `power${i}` as CommanderSection;
      return `<button class="card-slot filled tier-${have.tier}${open === section ? ' on' : ''}" data-action="commanderSection" data-section="${section}" data-card-slot="${i}" title="${powerCardName(have.id, have.tier)}">
        <span>${powerCardIcon(have.id)}</span><small>${powerCardName(have.id, have.tier)}</small></button>`;
    }
    const waiting = p.powerOffer ? [p.powerOffer, ...(p.powerQueue ?? [])][i - 1 - (p.powerCards?.length ?? 0)]?.tier : undefined;
    if (waiting) {
      return `<button class="card-slot waiting tier-${waiting}" data-action="showCards" data-card-slot="${i}" title="Pick your power card"><span>★</span><small>Pick</small></button>`;
    }
    return `<div class="card-slot${t ? ` tier-${t}` : ''}" data-card-slot="${i}" title="Power card on ${roundLabel(r)}${powerTitle(r, tiers, rounds)}"><span>★</span><small>${roundLabel(r)}</small></div>`;
  };
  const tray = `<div class="card-tray">${commanderRound ? cardSlot : ''}${slots.map((_, k) => powerSlot(k + 1)).join('')}</div>`;
  const body =
    open === 'innate'
      ? `<p class="commander-text">${c.desc}</p>`
      : open === 'card' && card
        ? `<p class="commander-text">${cardFace(p, p.commanderCard!).desc}</p>`
        : open?.startsWith('power')
          ? ((c) => (c ? `<p class="commander-text"><b>${powerCardName(c.id, c.tier)}:</b> ${POWER_CARDS[c.id].desc(c.tier, season)}</p>` : ''))(p.powerCards?.[Number(open.slice(5)) - 1])
          : '';
  // Something to pick: flagged on the expand button while folded.
  const waiting = !!(p.cardOffer || p.powerOffer || p.factionOrbOffer?.length || p.itemOffer?.length || p.johnnie?.offer.length);
  const head = `<div class="commander-head">
      <span class="commander-portrait">${commanderIcon(c.id)}</span>
      <div><b>${c.name}</b><small>${c.title}</small></div>
      <span class="commander-hp" title="Your HP${shield ? ` and commander shield (soaks damage first)` : ''}">❤️ ${hp}${shield ? ` <span class="commander-shield">🛡 ${shield}</span>` : ''}</span>
      <button class="commander-min${min && waiting ? ' alert' : ''}" data-action="commanderMin" aria-expanded="${!min}" aria-label="${min ? 'Expand' : 'Minimize'} commander panel" title="${min ? `Expand${waiting ? ': a pick is waiting' : ''}` : 'Minimize'}">${min ? '▴' : '▾'}</button>
    </div>
    <div class="commander-hpbar"><span style="width:${share * 100}%"></span>${shield ? `<span class="shield" style="width:${(shield / full) * 100}%"></span>` : ''}</div>`;
  if (min) return `<section class="commander-panel min">${head}</section>`;
  return `<section class="commander-panel">
    ${head}
    <div class="commander-tabs">${tabs}</div>
    ${tray}
    ${body ? `<div class="commander-fold">${body}</div>` : ''}
    ${markKinds(p).map((k) => markLineHtml(p, k)).join('')}
    ${powersOf(p).protect ? autoHaloLineHtml(p) : ''}
    ${chestLineHtml(p)}
    ${tricksterLineHtml(p)}
    ${twilightLineHtml(p)}
    ${p.echo ? `<p class="commander-card-line">🏔️ Earthen Echo: ${portraitHtml(p.echo.defId, 'tiny')} ${UNIT_BY_ID[p.echo.defId].name} <b>${p.echo.given}/${powersOf(p).echo?.total ?? p.echo.given}</b></p>` : ''}
    ${p.factionOrbOffer?.length ? `<button class="den-open" data-action="showCards">🔵 Orb: pick one</button>` : ''}
    ${p.itemOffer?.length ? `<button class="den-open" data-action="showItems">🎁 Equipment: pick one</button>` : ''}
    ${p.johnnie?.offer.length ? `<button class="den-open" data-action="showDen">🎩 Johnnie's Den: pick one</button>` : ''}
    ${p.johnnie?.defId ? `<p class="commander-card-line">🎩 Your Johnnie: ${portraitHtml(p.johnnie.defId, 'tiny')} ${UNIT_BY_ID[p.johnnie.defId].traits.map((t) => `${traitBadgeHtml(t)} ${TRAITS[t].name}`).join(' · ')}</p>` : ''}
    ${cyclopsLineHtml(p)}
    ${treasureLineHtml(p)}
    ${frostLineHtml(p, round)}
    ${fullHouseLineHtml(p, round)}
    ${scoutLineHtml(p)}
    ${demonAltarButtonsHtml(p, round)}
    ${freyaHtml(p)}
    ${odetteHtml(p)}
    ${mirrorBarLineHtml(p)}
    ${bloodLineHtml(p)}
    ${bountyLineHtml(p)}
    ${groveHtml(p, round)}
    ${altarsHtml(p, round)}
    ${beastLineHtml(p, round)}
    ${ritualHtml(p)}
    ${ladderLineHtml(p)}
  </section>`;
}

// Cyclops: the low-hp rally (waiting, or what it gave) and the gold from knockouts so far.
function cyclopsLineHtml(p: Player): string {
  const pw = powersOf(p);
  const lines: string[] = [];
  if (pw.rally) {
    const r = p.rallied;
    lines.push(
      r
        ? `<p class="commander-card-line">🧿 Rally: ${r.heroes.map((id) => portraitHtml(id, 'tiny')).join('') || 'no heroes left'}${r.trait ? ` (${TRAITS[r.trait].name})` : ''} + ${pw.rally.chests} chest</p>`
        : `<p class="commander-card-line">🧿 Rally at ${pw.rally.hp} HP: ${pw.rally.heroes} heroes of your biggest trait + ${pw.rally.chests} chest</p>`,
    );
  }
  const share = (pw.heirShare ?? 0) + (pw.heirShareCard ?? 0);
  if (share) lines.push(`<p class="commander-card-line">🍖 Knockouts: ${Math.round(share * 100)}% of their heroes' value · <b>${p.heirGold ?? 0}</b> gold so far</p>`);
  return lines.join('');
}

// Dracula's altars as they show in the UI.
const altarName = (key: DemonAltarKey) => (key === 'demonAltar' ? 'Demon Altar' : 'Second Demon Altar');

// The altar's activations: a rune per round of its (lit once reached) and the count ready.
function demonAltarCountHtml(p: Player, round: number, key: DemonAltarKey): string {
  const altar = p.demonAltars![key]!;
  const charges = altarCharges(round, p, key);
  const next = nextAltarRound(round, p, key);
  const runes = powersOf(p)[key]!.rounds.map((r) => `<i class="${r <= round ? 'lit' : ''}"></i>`).join('');
  const title = altar.rewards.length
    ? `${charges ? `${charges} activation${charges === 1 ? '' : 's'} ready. ` : ''}${next ? `Next on ${roundLabel(next)}` : 'No more activations to come'}`
    : 'Empty';
  return `<span class="altar-count" title="${title}"><span class="altar-runes">${runes}</span><b class="altar-uses${charges ? ' ready' : ''}">×${charges}</b></span>`;
}

// Dracula: a button per Demon Altar in the commander panel; it opens the altar (demonAltarModalHtml).
export function demonAltarButtonsHtml(p: Player, round: number): string {
  return DEMON_ALTAR_KEYS.flatMap((key) => {
    if (!p.demonAltars?.[key] || !powersOf(p)[key]) return [];
    const ready = altarCharges(round, p, key) > 0;
    return [
      `<button class="demon-altar-btn${ready ? ' ready' : ''}" data-action="openDemonAltar" data-altar="${key}">
        <span class="demon-altar-btn-icon">${svgImg(COMMANDER_CARD_SVGS.dracula)}</span><b>${altarName(key)}</b>${demonAltarCountHtml(p, round, key)}
      </button>`,
    ];
  }).join('');
}

// The spin after a discard (app.ts runs it): the rewards as they were, the discarded one, the tile the highlight is
// on, and once it stops, the one won and what it gave.
export interface AltarSpin {
  key: DemonAltarKey;
  tiles: string[];
  discarded: number;
  at: number | null;
  won: number;
  done: boolean;
  text: string;
}

const altarTileBody = (id: string) => {
  const r = ALTAR_REWARD_BY_ID[id];
  return `${svgImg(ALTAR_REWARD_SVGS[r.kind], 'altar-reward-icon')}<small>${r.short}</small>`;
};

// Dracula's altar, open: its rewards as tiles edged in their tier. With an activation ready, clicking one discards it
// and pays one of the others at random; `spin` shows that draw playing out over the rewards as they were.
export function demonAltarModalHtml(p: Player, round: number, key: DemonAltarKey, spin: AltarSpin | null): string {
  const altar = p.demonAltars?.[key];
  if (!altar) return '';
  const charges = altarCharges(round, p, key);
  const next = nextAltarRound(round, p, key);
  let tiles: string;
  let foot: string;
  if (spin) {
    tiles = spin.tiles
      .map((id, i) => {
        const cls = i === spin.discarded ? ' discarded' : spin.done && i === spin.won ? ' won' : !spin.done && i === spin.at ? ' spin-hi' : '';
        return `<div class="altar-reward tier-${ALTAR_REWARD_BY_ID[id].tier}${cls}" data-spin-idx="${i}">${altarTileBody(id)}${i === spin.discarded ? '<span class="altar-x" aria-hidden="true">✕</span>' : ''}</div>`;
      })
      .join('');
    foot = spin.done
      ? `<p class="altar-result">You got <b>${spin.text}</b></p><button class="grove-btn altar-done" data-action="altarSpinDone">${charges ? 'Continue' : 'Done'}</button>`
      : '<p class="altar-hint altar-rolling">The altar chooses…</p>';
  } else {
    tiles = altar.rewards
      .map((id, i) => {
        const r = ALTAR_REWARD_BY_ID[id];
        return charges
          ? `<button class="altar-reward tier-${r.tier}" data-action="demonAltar" data-altar="${key}" data-discard="${i}" title="${r.name}: discard it, and get one of the others at random">${altarTileBody(id)}<span class="altar-discard" aria-hidden="true">✕</span></button>`
          : `<div class="altar-reward tier-${r.tier}" title="${r.name}">${altarTileBody(id)}</div>`;
      })
      .join('');
    const hint = charges
      ? 'Pick a reward to <b>discard</b>: you get one of the others at random.'
      : altar.rewards.length
        ? next
          ? `Next activation on <b>${roundLabel(next)}</b>.`
          : 'No more activations.'
        : 'The altar is empty.';
    const last = altar.last ? `<p class="altar-last">Last: <s>${ALTAR_REWARD_BY_ID[altar.last.discarded].short}</s> → <b>${altar.last.text}</b></p>` : '';
    foot = `<p class="altar-hint">${hint}</p>${last}`;
  }
  return modalHtml(
    'closeDemonAltar',
    `trait-popup demon-altar-modal${charges && !spin ? ' ready' : ''}`,
    `<h2 class="trait-title demon-altar-title"><span class="demon-altar-btn-icon">${svgImg(COMMANDER_CARD_SVGS.dracula)}</span>${altarName(key)}${demonAltarCountHtml(p, round, key)}</h2>
    ${tiles ? `<div class="altar-rewards">${tiles}</div>` : ''}
    ${foot}`,
  );
}

// Lung: a hero's duel record (shown once it has won one, or while it holds the Dueling Ring) and what it's worth.
function duelLineHtml(p: Player, u: Unit, inRing: boolean): string {
  const duel = powersOf(p).duel;
  const wins = Math.min(u.duelWins ?? 0, duel?.maxWins ?? 0);
  if (!duel || (!wins && !inRing)) return '';
  const pctWon = Math.round(wins * duel.perWin * 100);
  const title = `${wins} duel${wins === 1 ? '' : 's'} won: +${pctWon}% attack and magic attack for good (up to ${duel.maxWins} wins)${inRing ? '. In the Dueling Ring: duels every fight, +' + Math.round(duel.attackSpeed * 100) + '% attack speed' : ''}`;
  return `<p class="orb-line duel-line" title="${title}"><span class="duel-line-icon">${svgImg(COMMANDER_SVGS.lung)}</span>Duels won <b>${wins}/${duel.maxWins}</b>${wins ? ` · +${pctWon}% ATK/MAG` : ''}</p>`;
}

// Val: Scout charges, and the levels still to give one.
function scoutLineHtml(p: Player): string {
  const scout = powersOf(p).scout;
  if (!scout) return '';
  const have = p.scoutCharges ?? 0;
  const next = scout.levels.filter((l) => l > p.level);
  return `<p class="commander-card-line">🔭 Scout: <b>${have}</b> charge${have === 1 ? '' : 's'}${have ? ' · open a hero to use one' : ''}${next.length ? ` · next at level <b>${next[0]}</b>` : ''}</p>`;
}

// Val: the Scout button on a hero of the player's (shown with the power; disabled without a charge).
function scoutButtonHtml(p: Player, uid: number): string {
  if (!powersOf(p).scout) return '';
  const why = scoutBlock(p, uid);
  if (why === 'No such unit' || why === 'That one has no traits to scout by') return '';
  const have = p.scoutCharges ?? 0;
  const traits = traitNames(UNIT_BY_ID[[...p.board, ...p.bench].find((u) => u?.uid === uid)!.defId].traits);
  return `<button class="orb-use" data-action="scout" data-unit="${uid}" title="Shop of heroes sharing a trait (${traits}), and a free buy" ${why ? 'disabled' : ''}>🔭 Scout by this hero (${have} charge${have === 1 ? '' : 's'})</button>`;
}

// Harley: each Full House's charges and a countdown to its next charge (his own, his card's).
function fullHouseLineHtml(p: Player, round: number): string {
  return nextFullHouses(p, round + 1)
    .map((n) => {
      const wait = n.round - round;
      const have = p.fullHouse?.[n.tier] ?? 0;
      return `<p class="commander-card-line">${n.card ? '🎴' : '🃏'} ${n.tier}-gold Full House: <b>${have}</b> charge${have === 1 ? '' : 's'} · next in <b>${wait} round${wait === 1 ? '' : 's'}</b> (${roundLabel(n.round)})</p>`;
    })
    .join('');
}

// Harley: a dock button per Full House power, by the shop. Disabled with no charge, or during a fight.
function fullHouseButtonsHtml(p: Player, fighting: boolean): string {
  return nextFullHouses(p, 1)
    .map(({ tier, card }) => {
      const have = p.fullHouse?.[tier] ?? 0;
      const title = have ? `Full House: fill the shop with ${tier}-gold heroes, and your next hero is free (${have} charge${have === 1 ? '' : 's'})` : `Full House (${tier}-gold): no charge yet`;
      return `<button class="dock-icon full-house${have ? ' ready' : ''}" data-action="fullHouse" data-tier="${tier}" title="${title}" aria-label="${title}" ${fighting || !have ? 'disabled' : ''}><span class="full-house-icon">${card ? '🎴' : '🃏'}</span><small>${tier}g×${have}</small></button>`;
    })
    .join('');
}

// Aurora: Frost Energy toward the next prize, her card's prizes (capped on another commander), whether this round
// is still idle, and the latest prize.
function frostLineHtml(p: Player, round: number): string {
  const pw = powersOf(p);
  if (!pw.frost && !pw.idlePrize) return '';
  const f = p.frost ?? { energy: 0, prizes: 0, last: null };
  const lines: string[] = [];
  if (pw.frost) lines.push(`<p class="commander-card-line">❄️ Frost Energy: <b>${f.energy}/${pw.frost.need}</b></p>`);
  if (pw.idlePrize?.times) lines.push(`<p class="commander-card-line">🧊 Permafrost prizes: <b>${f.prizes}/${pw.idlePrize.times}</b></p>`);
  if (round > 0) lines.push(`<p class="commander-card-line">${p.boughtRound === round ? '🛒 Bought a hero this round: no Frost for it' : '❄️ No hero bought this round yet'}</p>`);
  if (f.last) lines.push(`<p class="commander-card-line">🎁 Last prize: <b>${f.last}</b></p>`);
  return lines.join('');
}

// Zhu Yong: the Black Dragon Treasures opened so far, the latest first.
function treasureLineHtml(p: Player): string {
  if (!p.treasures?.length) return '';
  const [last, ...rest] = [...p.treasures].reverse();
  return `<p class="commander-card-line">🐉 Treasure: <b>${last}</b>${rest.length ? ` <small>(${p.treasures.length} opened)</small>` : ''}</p>`;
}

// Freya's blessing: the roles to bless (the blessed one lit), its extra, and any reward waiting to be claimed.
function freyaHtml(p: Player): string {
  const power = powersOf(p).enhance;
  if (!power) return '';
  const blessed = p.freya?.trait ?? null;
  const chips = Object.keys(power.traits)
    .map((id) => `<button class="freya-role${id === blessed ? ' on' : ''}" data-action="enhance" data-enhance="${id}" title="${TRAITS[id].name}: ${enhanceValues(power.traits[id].mods[0])} ${power.traits[id].text}" aria-label="Bless ${TRAITS[id].name}">${traitBadgeHtml(id)}</button>`)
    .join('');
  const t = blessed ? power.traits[blessed] : null;
  const level = blessed ? (playerTraits(p)[blessed] ?? 0) : 0;
  const extra = t ? `<p class="commander-text">🌸 <b>${TRAITS[blessed!].name}</b>: ${enhanceValues(t.mods[0])} ${t.text} (${t.members ? `${TRAITS[blessed!].name}s only` : 'all allies'})${level ? ` · working at ${TRAITS[blessed!].breakpoints[level - 1]}` : ' · not active yet'}</p>` : '<p class="commander-text">🌸 Pick a role to bless.</p>';
  const claims = claimable(p)
    .map((l) => `<button class="grove-btn" data-action="claimEnhance" data-level="${l}">🎁 Claim ${TRAITS[blessed!].breakpoints[l - 1]}-${TRAITS[blessed!].name} reward (2 heroes, ${power.rewardGold[l - 1]}g)</button>`)
    .join('');
  // Every reward's state: claimed, ready (the button above), or how many of the blessed role are still missing.
  const fielded = blessed ? (playerTraitCounts(p)[blessed] ?? 0) : 0;
  const steps = blessed
    ? TRAITS[blessed].breakpoints.slice(0, power.rewardGold.length).map((need, i) => {
        const l = i + 1;
        if (p.freya?.claimed.includes(l)) return `<span class="freya-step done">✔ ${need}</span>`;
        if (fielded >= need) return `<span class="freya-step ready">🎁 ${need}</span>`;
        return `<span class="freya-step">${need}: ${fielded}/${need}</span>`;
      })
    : [];
  const progress = steps.length ? `<p class="commander-text freya-steps">Rewards (field the blessed role): ${steps.join('')}</p>` : '';
  return `<div class="grove"><div class="freya-roles">${chips}</div>${extra}${progress}${claims ? `<div class="grove-actions">${claims}</div>` : ''}</div>`;
}

// Odette: the factions on offer until one is blessed, then its count and what its heroes get now.
function odetteHtml(p: Player): string {
  const pw = powersOf(p);
  const power = pw.blessing;
  if (!power || !p.odette) return '';
  const trait = p.odette.trait;
  if (!trait) {
    const chips = p.odette.offer
      .map((id) => `<button class="grove-btn" data-action="pickBlessing" data-trait="${id}">${traitBadgeHtml(id)} Bless ${TRAITS[id].name}</button>`)
      .join('');
    return `<div class="grove"><p class="commander-text">🦢 Pick a faction to bless (once):</p><div class="grove-actions">${chips}</div></div>`;
  }
  const n = playerTraitCounts(p)[trait] ?? 0;
  const i = Math.min(n - 2, power.hp.length - 1);
  const now = n >= 2 ? `+${pctOf(power.hp[i])} max HP, +${pctOf(power.hybridAtk[i])} attack and magic attack` : 'nothing yet (needs 2)';
  const reward = pw.blessingReward;
  const card = reward ? ` · ${p.odette.rewarded ? '✔ heroes given' : `${reward.tiers.join('g + ')}g heroes at ${reward.at}: ${n}/${reward.at}`}` : '';
  return `<p class="commander-card-line">🦢 Blessed: ${traitBadgeHtml(trait)} <b>${TRAITS[trait].name}</b> (${n}, Odette included) · its heroes get ${now}${card}</p>`;
}
const pctOf = (n: number) => `${Math.round(n * 100)}%`;

// Amon's Mirror Bar (steps toward the next Mirror Device) and his card's gold. Devices go to the inventory.
function mirrorBarLineHtml(p: Player): string {
  const pw = powersOf(p);
  const lines: string[] = [];
  const bar = pw.mirrorBar;
  if (bar && p.mirrorBar) {
    const done = p.mirrorBar.made >= bar.max;
    const pips = Array.from({ length: bar.steps }, (_, i) => `<span class="${done || i < p.mirrorBar!.steps ? 'on' : ''}"></span>`).join('');
    lines.push(`<div class="grove">
      <p class="commander-text">👥 <b>Mirror Bar</b> · ${done ? 'done' : `${p.mirrorBar.steps}/${bar.steps} heroes to 2★`} · ${p.mirrorBar.made}/${bar.max} devices made (+${bar.gold} gold each)</p>
      <div class="grove-track">${pips}</div>
    </div>`);
  }
  if (pw.starGold) lines.push(`<p class="commander-card-line">💠 Polished Reflection: +${pw.starGold.gold} gold per 2★ · <b>${p.starGold ?? 0}/${pw.starGold.max}</b></p>`);
  return lines.join('');
}

// Progress toward the next Equipment Chest, once the player owns a chest item.
function chestLineHtml(p: Player): string {
  const rule = p.items.map((i) => ITEMS[i.id].chests).find(Boolean);
  if (!rule) return '';
  const { kills, earned } = p.chests ?? { kills: 0, earned: 0 };
  return `<p class="commander-text">Equipment Chests: <b>${earned}/${rule.max}</b>${earned < rule.max ? ` · next at ${kills}/${rule.kills} kills` : ''}</p>`;
}

// Kaela's Treasure Grove: points on a track to the max, Roll (one a round, banked) and Open (cash in), what the
// latest roll did and the latest prize. (Mirror Devices it wins go to the inventory.)
function groveHtml(p: Player, round: number): string {
  const power = powersOf(p).trove;
  const last = p.luck?.last ? `<p class="commander-text">🍀 Last prize: <b>${p.luck.last}</b></p>` : '';
  if (!power) return last;
  const t = p.trove ?? { points: 0, rolls: 0, rolledRound: 0, opens: 0, lastRoll: null, bust: false };
  const left = Math.max(0, round - t.rolls);
  const spent = t.opens >= power.opens;
  const pips = Array.from({ length: power.max }, (_, i) => `<span class="${i < t.points ? 'on' : ''}"></span>`).join('');
  const rolled = t.rolledRound === round;
  const rollNote = rolled && t.lastRoll !== null ? (t.bust ? `Rolled ${t.lastRoll}: bust, back to 0!` : `Rolled ${t.lastRoll}.`) : '';
  return `<div class="grove">
    <p class="commander-text">🌳 <b>Treasure Grove</b> · ${t.points}/${power.max} points · worth ${power.value[t.points]} gold · ${power.opens - t.opens} open${power.opens - t.opens === 1 ? '' : 's'} left</p>
    <div class="grove-track">${pips}</div>
    ${rollNote ? `<p class="commander-text">${rollNote}</p>` : ''}
    <div class="grove-actions">
      <button class="grove-btn" data-action="rollDice" ${!left || spent ? 'disabled' : ''}>🎲 Roll${left > 1 ? ` ×${left}` : !left ? 'ed' : ''}</button>
      <button class="grove-btn" data-action="openTrove" ${spent || t.points <= 0 ? 'disabled' : ''}>💰 Open Trove</button>
    </div>
  </div>${last}`;
}

// Equipment Duplicator (from the inventory): pick one of your items to copy.
export function duplicatorPickHtml(p: Player): string {
  const options = p.items
    .filter((it) => !it.loan && canDuplicate(it.id))
    .map((it) => `<button class="chip" data-action="useDuplicator" data-item="${it.uid}">${itemIcon(it.id)} ${ITEMS[it.id].name}</button>`);
  return modalHtml(
    'closeDuplicator',
    'trait-popup',
    `<h2 class="trait-title">${DUPLICATOR.icon} ${DUPLICATOR.name}${p.duplicators! > 1 ? ` ×${p.duplicators}` : ''}</h2>
    <p class="trait-desc">${DUPLICATOR.desc}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No equipment to copy.</p>'}</div>`,
  );
}

// Minos's Enhancement Charge (from the inventory): pick one of your items to enhance.
export function enhancerPickHtml(p: Player): string {
  const options = p.items
    .filter((it) => canUseEnhancer(p, it.uid))
    .map((it) => `<button class="chip" data-action="useEnhancer" data-item="${it.uid}">${itemIcon(it.id)} ${ITEMS[it.id].name}</button>`);
  return modalHtml(
    'closeEnhancer',
    'trait-popup',
    `<h2 class="trait-title">${ENHANCER.icon} ${ENHANCER.name}${p.enhancers! > 1 ? ` ×${p.enhancers}` : ''}</h2>
    <p class="trait-desc">${ENHANCER.desc}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No item to enhance.</p>'}</div>`,
  );
}

// Pacquiao's boxing glove (from the inventory): pick one of your heroes of the right cost.
export function glovePickHtml(p: Player, id: string): string {
  const g = GLOVES[id];
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u && !gloveBlock(p, id, u.uid) ? [u] : []))
    .map((u) => `<button class="chip" data-action="useGlove" data-glove="${id}" data-unit="${u.uid}">${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}</button>`);
  return modalHtml(
    'closeGlove',
    'trait-popup',
    `<h2 class="trait-title ${gloveClass(g)}"><span class="trait-icon">${gloveIcon(g.id, g.icon)}</span> ${g.name}</h2>
    <p class="trait-desc">${gloveText(g)}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No hero it can go on.</p>'}</div>`,
  );
}

// Mirror Device (from the inventory): pick one of your units to copy.
export function mirrorPickHtml(p: Player): string {
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u ? [u] : []))
    .map((u) => `<button class="chip" data-action="useMirror" data-unit="${u.uid}">${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}</button>`);
  return modalHtml(
    'closeMirror',
    'trait-popup',
    `<h2 class="trait-title">${MIRROR.icon} ${MIRROR.name}${p.mirrors! > 1 ? ` ×${p.mirrors}` : ''}</h2>
    <p class="trait-desc">${MIRROR.desc}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">Nothing to copy.</p>'}</div>`,
  );
}

// Dyroth's altars beside the board: each says when it's ready and opens a hero picker; then the latest
// offering and what it gave.
// An altar's countdown to its next use: one rune per round of its cycle, lit for every round already waited.
// When they fill, a use is banked (the badge) and the runes start over. Uses stack.
function altarRunesHtml(every: number, uses: number, next: number, round: number): string {
  const left = Math.max(0, next - round);
  const lit = Math.max(0, Math.min(every, every - left));
  const runes = Array.from({ length: every }, (_, i) => `<i class="${i < lit ? 'lit' : ''}"></i>`).join('');
  const title = `${uses ? `${uses} use${uses === 1 ? '' : 's'} ready. ` : ''}Next use on round ${roundLabel(next)} (${left} more round${left === 1 ? '' : 's'})`;
  return `<span class="altar-count" title="${title}"><span class="altar-runes">${runes}</span><b class="altar-uses${uses ? ' ready' : ''}">×${uses}</b></span>`;
}

function altarsHtml(p: Player, round: number): string {
  const rows = ALTAR_KEYS.flatMap((key) => {
    const altar = altarOf(p, key);
    if (!altar) return [];
    const { uses, next } = altarStatus(p, key, round);
    const what = `${altar.gifts === 'traits' ? '2 heroes (its faction, its role)' : '1 random hero'}`;
    return [
      `<div class="altar">
        <p class="commander-text altar-line"><span>${altar.icon} <b>${altar.name}</b> · a hero for ${what}, 1 cost up, +${altar.xp} XP</span>${altarRunesHtml(altar.every, uses, next, round)}</p>
        <button class="grove-btn" data-action="openAltar" data-altar="${key}" ${uses ? '' : 'disabled'}>${altar.icon} Offer a hero${uses > 1 ? ` (${uses})` : ''}</button>
      </div>`,
    ];
  });
  const last = p.altarLast && altarOf(p, p.altarLast.key)
    ? `<p class="commander-text">Last offering: ${UNIT_BY_ID[p.altarLast.offered].name} → <b>${p.altarLast.gifts.map((id) => UNIT_BY_ID[id].name).join(', ') || 'nothing left in the pool'}</b></p>`
    : '';
  return rows.join('') + (rows.length ? last : '');
}

// Moscow's Shadow Altar: the named heroes (offered ones ticked), then the charge once the ritual is over.
function ritualHtml(p: Player): string {
  if (!powersOf(p).ritual || !p.ritual) return '';
  const r = p.ritual;
  const left = ritualLeft(p);
  const slots = r.want
    .map((id) => {
      const done = r.offered.includes(id);
      return `<span class="ritual-slot${done ? ' done' : ''}" title="${UNIT_BY_ID[id].name} (${UNIT_BY_ID[id].tier} gold)${done ? ': offered' : ''}">${portraitHtml(id, 'tiny')}<small>${done ? '✔' : `${UNIT_BY_ID[id].tier}g`}</small></span>`;
    })
    .join('');
  const canOffer = [...p.board, ...p.bench].some((u) => u && !ritualOfferBlock(p, u));
  const action = left.length
    ? `<button class="grove-btn" data-action="openRitual" data-mode="offer" ${canOffer ? '' : 'disabled'} title="${canOffer ? 'Offer a hero the altar asks for' : 'You own none of the heroes it asks for'}">🌑 Offer a hero</button>`
    : `<button class="grove-btn" data-action="openRitual" data-mode="copy" ${r.charges ? '' : 'disabled'}>🌑 Use Shadow charge${r.charges ? ` (${r.charges})` : ': spent'}</button>`;
  const last = r.last ? `<p class="commander-text">Last copied: <b>${UNIT_BY_ID[r.last].name}</b></p>` : '';
  return `<div class="altar">
    <p class="commander-text altar-line"><span>🌑 <b>Shadow Altar</b> · ${left.length ? `${r.offered.length}/${r.want.length} offered` : 'ritual complete'}</span></p>
    <div class="ritual-slots">${slots}</div>
    ${action}${last}
  </div>`;
}

// Moscow's card: the heroes given so far, the latest, and the next cost.
function ladderLineHtml(p: Player): string {
  const ladder = powersOf(p).ladder;
  if (!ladder || !p.ladder) return '';
  const { given, last } = p.ladder;
  const next = given < ladder.tiers.length ? ` · next round: a ${ladder.tiers[given]}-gold hero` : '';
  return `<p class="commander-card-line">🌘 Shadow Procession: <b>${given}/${ladder.tiers.length}</b>${last ? ` · last ${portraitHtml(last, 'tiny')} ${UNIT_BY_ID[last].name}` : ''}${next}</p>`;
}

// Moscow's picker: the heroes the altar would take, or every hero the charge could copy (with what it makes).
export function ritualPickHtml(p: Player, mode: 'offer' | 'copy'): string {
  const copies = powersOf(p).ritual?.copies ?? 0;
  const units = [...p.board, ...p.bench].flatMap((u) => (u ? [u] : []));
  const options = units
    .filter((u) => !(mode === 'offer' ? ritualOfferBlock(p, u) : ritualCopyBlock(p, u)))
    .map((u) => {
      const def = UNIT_BY_ID[u.defId];
      const note = mode === 'offer' ? `${def.tier}g` : `+${copies} copies`;
      return `<button class="chip" data-action="${mode === 'offer' ? 'ritualOffer' : 'ritualCopy'}" data-unit="${u.uid}" title="${traitNames(def.traits)}">${def.name} ${starsHtml(u)} <small>${note}</small></button>`;
    });
  const desc =
    mode === 'offer'
      ? 'The hero is gone: its copies go back to the pool, its items to your inventory. Offer all the heroes the altar names to end the ritual.'
      : `Gain ${copies} 1-star copies of the hero, made from nothing. A lone 1-star hero turns 2-star at once.`;
  return modalHtml(
    'closeRitual',
    'trait-popup',
    `<h2 class="trait-title">🌑 ${mode === 'offer' ? 'Shadow Altar' : 'Shadow charge'}</h2>
    <p class="trait-desc">${desc}</p>
    <div class="orb-options">${options.join('') || `<p class="meta">${mode === 'offer' ? 'No hero the altar asks for.' : 'No hero to copy (or no room).'}</p>`}</div>`,
  );
}

// The hero picker for one of Dyroth's altars: every unit it would take, with what cost it turns into.
export function altarPickHtml(p: Player, key: AltarKey): string {
  const altar = altarOf(p, key)!;
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u && !offerBlock(u) ? [u] : []))
    .map((u) => {
      const def = UNIT_BY_ID[u.defId];
      return `<button class="chip" data-action="offer" data-unit="${u.uid}" title="${traitNames(def.traits)}">${def.name} ${starsHtml(u)} <small>${def.tier}g → ${nextTier(def.tier)}g</small></button>`;
    });
  return modalHtml(
    'closeAltar',
    'trait-popup',
    `<h2 class="trait-title">${altar.icon} ${altar.name}</h2>
    <p class="trait-desc">${altar.gifts === 'traits' ? 'The hero is gone; you get a 1-star hero of the next cost up sharing its faction, and one sharing its role.' : 'The hero is gone; you get a random 1-star hero of the next cost up.'} Its copies go back to the pool, its items to your inventory.</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No hero to offer.</p>'}</div>`,
  );
}

// Ruby's card: gold earned so far from Cloak and Scythe wearers left standing.
function bountyLineHtml(p: Player): string {
  const rule = powersOf(p).survivorGold;
  if (!rule) return '';
  return `<p class="commander-text">💵 Bounty: <b>${p.survivorGold ?? 0}/${rule.max}</b> gold · +${rule.gold} per wearer standing after a fight</p>`;
}

// Nana: knockouts she can still survive, and her damage-gold progress.
// A unit's stars: plain ★ text, or for a Blood Pact hero red drawn stars with the last one partly filled.
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/></svg>';
export function starsHtml(u: { star: number; copies?: number }): string {
  if (u.copies === undefined) return '★'.repeat(u.star);
  const { full, frac } = bloodStars(u.copies);
  const stars = Array.from({ length: full }, () => `<span class="bstar">${STAR_SVG}</span>`);
  if (frac > 0) stars.push(`<span class="bstar part"><span class="bfill" style="width:${Math.round(frac * 100)}%">${STAR_SVG}</span>${STAR_SVG}</span>`);
  return `<span class="blood-stars" title="Blood Pact: ${u.copies} copies">${stars.join('')}</span>`;
}

// Alice's Blood Pacts: uses waiting (button) and the heroes under one.
function bloodLineHtml(p: Player): string {
  const blood = p.blood;
  if (!blood) return '';
  const heroes = blood.blessed.map((id) => {
    const u = [...p.board, ...p.bench].find((x) => x?.defId === id && x.copies !== undefined);
    return `${UNIT_BY_ID[id].name} ${u ? `${starsHtml(u)} <small>${u.copies}/13</small>` : '<small>(none owned)</small>'}`;
  });
  return `<div class="altar">
    <p class="commander-text">🦇 <b>Blood Pact</b>${heroes.length ? ` · ${heroes.join(' · ')}` : ''}</p>
    ${blood.uses ? `<button class="grove-btn" data-action="openBlood">🦇 Use a Blood Pact${blood.uses > 1 ? ` (${blood.uses})` : ''}</button>` : ''}
  </div>`;
}

// Picking the hero for a Blood Pact.
export function bloodPickHtml(p: Player): string {
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u && !bloodBlock(p, u.uid) ? [u] : []))
    .map((u) => `<button class="chip" data-action="bloodPact" data-unit="${u.uid}">${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}</button>`);
  return modalHtml(
    'closeBlood',
    'trait-popup',
    `<h2 class="trait-title">🦇 Blood Pact</h2>
    <p class="trait-desc">You get one more copy of the hero, and from now on its copies pile into one hero instead of merging three at a time: 1 copy 1 star, 3 copies 2 stars, 9 copies 3 stars, then 4 more copies (each +10% attack, magic attack and max HP) up to 13. Every copy raises its stats. Its stars turn red.</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No hero to take it.</p>'}</div>`,
  );
}

// Lunox's Twilight Blessing: waiting to be placed (button), or where it went and what it rolled; his card's
// progress toward its gold.
function twilightLineHtml(p: Player): string {
  const tw = p.twilight;
  if (!tw) return '';
  if (tw.holder === null) {
    return `<div class="altar">
      <p class="commander-text">🌗 <b>Twilight Blessing</b> · bless a hero: +1 to one of its traits, rolled at random</p>
      <button class="grove-btn" data-action="openBless">🌗 Bless a hero</button>
    </div>`;
  }
  const unit = blessedUnit(p);
  const trait = TRAITS[tw.trait!];
  const where = unit ? `<b>${UNIT_BY_ID[unit.defId].name}</b> → +1 ${traitBadgeHtml(tw.trait!)} <b>${trait.name}</b>` : `lost (the hero is gone) · it was +1 ${trait.name}`;
  const gifts = tw.gifts?.length ? ` · gave ${tw.gifts.map((id) => UNIT_BY_ID[id].name).join(', ')}` : '';
  const rule = powersOf(p).twilightGold;
  const goal = rule
    ? ` · ${tw.paid ? `<b>${rule.gold} gold paid</b>` : `${trait.name} <b>${Math.min(rule.count, playerTraitCounts(p)[tw.trait!] ?? 0)}/${rule.count}</b> for ${rule.gold} gold`}`
    : '';
  return `<p class="commander-text">🌗 Blessed: ${where}${gifts}${goal}</p>`;
}

// Picking the hero for Lunox's blessing: any of yours, board or bench, with the traits it may roll.
export function blessPickHtml(p: Player): string {
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u && !blessBlock(p, u.uid) ? [u] : []))
    .map((u) => {
      const def = UNIT_BY_ID[u.defId];
      return `<button class="chip" data-action="bless" data-unit="${u.uid}" title="Rolls one of: ${traitNames(def.traits)}">${def.name} ${starsHtml(u)} <small>${def.traits.map((t) => traitBadgeHtml(t)).join('')}</small></button>`;
    });
  return modalHtml(
    'closeBless',
    'trait-popup',
    `<h2 class="trait-title">🌗 Twilight Blessing</h2>
    <p class="trait-desc">One of the hero's own traits is rolled at random; that hero counts +1 toward it while fielded, on top of any Magic Orb. It stays with this very hero: sell it and the blessing is gone.${powersOf(p).twilight?.heroes ? ` You also get ${powersOf(p).twilight!.heroes} random heroes of the rolled trait, their costs rolled with your current shop odds.` : ''}</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No hero to bless.</p>'}</div>`,
  );
}

function tricksterLineHtml(p: Player): string {
  const pw = powersOf(p);
  const parts: string[] = [];
  if (pw.deathSaves) {
    const left = pw.deathSaves - (p.deathsSaved ?? 0);
    parts.push(left > 0 ? `Survives <b>${left}</b> more knockout${left === 1 ? '' : 's'}` : 'No knockout saves left');
  }
  if (pw.hurtGold) {
    const h = pw.hurtGold;
    const { taken, paid } = p.hurt ?? { taken: 0, paid: 0 };
    parts.push(`Damage gold: <b>${paid}/${h.times}</b>${paid < h.times ? ` · next at ${taken}/${(paid + 1) * h.every} damage` : ''}`);
  }
  return parts.length ? `<p class="commander-text">${parts.join(' · ')}</p>` : '';
}

// Who holds a commander mark (Kagura's umbrella or dance), or a nudge to place it.
function markLineHtml(p: Player, kind: MarkKind): string {
  const m = MARKS[kind];
  const uid = markedUid(p, kind);
  const u = uid === null ? null : [...p.board, ...p.bench].find((x) => x?.uid === uid);
  return u
    ? `<p class="commander-text">${m.icon} ${m.name}: <b>${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}</b></p>`
    : `<p class="commander-text">${m.icon} ${m.name}: nobody yet. Open a unit to place it.</p>`;
}

// Angela's automatic halo: the fielded hero with the most items.
function autoHaloLineHtml(p: Player): string {
  const uid = autoHalo(p);
  const u = uid === null ? null : p.board.find((x) => x?.uid === uid);
  return `<p class="commander-text">${MARKS.halo.icon} Most items: <b>${u ? `${UNIT_BY_ID[u.defId].name} ${starsHtml(u)}` : 'nobody fielded'}</b></p>`;
}

// Lukas's Sacred Beast, in its detail card: its exp and what it has eaten.
function beastNoteHtml(p: Player): string {
  const b = p.beast;
  const next = LUKAS.stars.find((n) => (b?.exp ?? 0) < n);
  return `<p class="commander-text">🦁 <b>Sacred Beast:</b> takes no slot, can't be sold or hold items. Exp <b>${b?.exp ?? 0}</b>${next ? `/${next} for the next star` : ' (highest star)'}.${
    b ? ` Eaten so far: +${b.atk} attack, +${b.ap} magic attack, +${b.hp} max HP (included above).` : ''
  }</p>`;
}

// Lukas: the beast's hunger countdown and the button to feed it.
function beastLineHtml(p: Player, round: number): string {
  const power = beastOf(p);
  if (!power) return '';
  const next = nextFeed(p);
  const ready = round >= next;
  const last = p.beast?.last ? `<p class="commander-text">Last fed: ${UNIT_BY_ID[p.beast.last.defId].name} → <b>+${p.beast.last.gold} gold</b></p>` : '';
  return `<div class="altar">
    <p class="commander-text altar-line"><span>🦁 <b>Sacred Beast</b> · ${beastStar(p)}★ · exp ${p.beast?.exp ?? 0}</span>${altarRunesHtml(power.every, ready ? 1 : 0, ready ? round : next, round)}</p>
    <button class="grove-btn" data-action="openFeed" ${ready ? '' : 'disabled'}>🦁 Feed a hero</button>${last}
  </div>`;
}

// The hero picker for feeding the Sacred Beast: every 1-star hero, with what it gives.
export function feedPickHtml(p: Player): string {
  const power = beastOf(p)!;
  const options = [...p.board, ...p.bench]
    .flatMap((u) => (u && !feedBlock(u) ? [u] : []))
    .map((u) => {
      const def = UNIT_BY_ID[u.defId];
      return `<button class="chip" data-action="feedBeast" data-unit="${u.uid}" title="${traitNames(def.traits)}">${def.name} ${starsHtml(u)} <small>${def.tier * power.gold[0]}-${def.tier * power.gold[1]}g, +${def.tier} exp</small></button>`;
    });
  return modalHtml(
    'closeFeed',
    'trait-popup',
    `<h2 class="trait-title">🦁 Feed the Sacred Beast</h2>
    <p class="trait-desc">The hero is gone: the beast takes ${power.share * 100}% of its attack, magic attack and max HP and its cost as exp, and you get ${power.gold[0]}-${power.gold[1]}x its cost in gold. Its copies go back to the pool, its items to your inventory.</p>
    <div class="orb-options">${options.join('') || '<p class="meta">No 1-star hero to feed.</p>'}</div>`,
  );
}

export function playersHtml(others: Player[], shownHp: (p: Player) => number, opponentId: string | null): string {
  const rows = others
    .slice()
    .sort((a, b) => shownHp(b) - shownHp(a) || (a.place ?? 0) - (b.place ?? 0))
    .map((o) => {
      const hp = shownHp(o);
      const cls = [hp <= 0 ? 'out' : '', o.id === opponentId ? 'current' : ''].filter(Boolean).join(' ');
      const name = `<span class="opp-name" title="${o.name}">${o.name}</span>`;
      if (hp <= 0) return `<li class="${cls}">${name}<span class="opp-place" title="Knocked out">#${o.place}</span></li>`;
      const units = boardCount(o);
      return `<li class="${cls}">
        ${name}
        <span class="opp-hp" title="${hp} HP"><i style="width:${Math.max(0, Math.min(100, (hp / START_HP) * 100))}%"></i><b>${hp}</b></span>
        <span class="opp-lv" title="Level ${o.level}">Lv ${o.level}</span>
        <span class="opp-units" title="${units} ${units === 1 ? 'unit' : 'units'} on the board">${units} <small>units</small></span>
      </li>`;
    })
    .join('');
  return `<aside class="opponents"><h3>Players</h3><ul>${rows}</ul></aside>`;
}

// Every player by standing: knocked-out ones by their place, the rest by HP (ties: board order).
export function standings(state: GameState): Player[] {
  const alive = state.players.filter((p) => p.hp > 0).sort((a, b) => b.hp - a.hp);
  const out = state.players.filter((p) => p.hp <= 0).sort((a, b) => (a.place ?? 99) - (b.place ?? 99));
  // Once it's over, the winner holds place 1 (and may still have HP): places decide.
  return state.players.every((p) => p.place) ? [...state.players].sort((a, b) => a.place! - b.place!) : [...alive, ...out];
}

// The match table: one row per player. Rank, commander + name + level, cards (commander card, power cards),
// deployed heroes (stars, items, orbs) and active synergies.
function matchTableHtml(state: GameState, meId: string, animate = true): string {
  const rows = standings(state)
    .map((p, i) => {
      const rank = p.place ?? i + 1;
      const out = p.hp <= 0;
      const commander = p.commander ? COMMANDERS[p.commander] : null;
      const card = p.commanderCard ? COMMANDERS[p.commanderCard].card : null;
      const cards = [
        card ? `<span class="md-card cmd" title="${card.name} (${COMMANDERS[p.commanderCard!].name}'s card)">${commanderCardIcon(p.commanderCard!)}</span>` : '',
        ...(p.powerCards ?? []).map((c) => `<span class="md-card ${c.tier}" title="${powerCardName(c.id, c.tier)}">${powerCardIcon(c.id)}</span>`),
      ].join('');
      // Knocked out: the lineup they had when they fell (their heroes went back to the pool).
      const L = p.finalLineup ?? p;
      const held = (uid: number) => L.items.filter((it) => it.holder === uid).length;
      // Strongest first: stars, then equipment carried, then cost.
      const ranked = L.board
        .filter((u): u is NonNullable<typeof u> => !!u)
        .sort((a, b) => b.star - a.star || held(b.uid) - held(a.uid) || UNIT_BY_ID[b.defId].tier - UNIT_BY_ID[a.defId].tier || UNIT_BY_ID[a.defId].name.localeCompare(UNIT_BY_ID[b.defId].name));
      const heroes = ranked
        .flatMap((u) => {
          if (!u) return [];
          const def = UNIT_BY_ID[u.defId];
          const items = L.items.filter((it) => it.holder === u.uid).map((it) => `<span title="${ITEMS[it.id].name}">${itemIcon(it.id)}</span>`).join('');
          const orbs = [...(L.orb?.defId === u.defId ? [L.orb.trait] : []), ...(L.mistOrbs ?? []).filter((o) => o.holder === u.uid).map((o) => o.trait)];
          return [
            `<span class="md-hero tier-${def.tier}" title="${def.name} ${u.star}★">
              <span class="md-stars s${u.star}">${'★'.repeat(u.star)}</span>
              ${portraitHtml(u.defId, 'md-face')}
              ${orbs.length ? `<span class="md-orb">${orbs.map((t) => traitBadgeHtml(t)).join('')}</span>` : ''}
              <span class="md-items">${items}</span>
            </span>`,
          ];
        })
        .join('');
      const counts = playerTraitCounts(L);
      const synergies = Object.entries(playerTraits(L))
        .map(([id, lvl]) => ({ id, lvl, n: counts[id] ?? 0 }))
        .sort((a, b) => b.lvl - a.lvl || b.n - a.n || TRAITS[a.id].name.localeCompare(TRAITS[b.id].name))
        .map(({ id, n }) => `<button class="md-trait" data-trait="${id}" title="${TRAITS[id].name} ${n}">${traitBadgeHtml(id)}<b>${n}</b></button>`)
        .join('');
      const name = p.id === meId ? `${p.name} (you)` : p.name;
      const hpBar = out ? '' : `<span class="md-hp" title="${p.hp} HP"><i style="width:${Math.max(0, Math.min(100, (p.hp / START_HP) * 100))}%"></i></span>`;
      const cls = [p.id === meId ? 'me' : '', out ? 'out' : '', rank <= 3 ? `top r${rank}` : ''].filter(Boolean).join(' ');
      return `<tr class="${cls}" style="--i:${i}">
        <td><span class="md-rank r${Math.min(rank, 4)}" aria-label="Rank ${rank}">${rank}</span></td>
        <td class="md-player">
          <span class="md-commander" title="${commander?.name ?? 'No commander'}">${commanderIcon(commander?.id)}</span>
          <span class="md-who">
            <b title="${name}">${name}</b>
            <small><span class="md-lv">Lv ${p.level}</span>${out ? '<span class="md-out">Out</span>' : `<span class="md-hpn">♥ ${p.hp}</span>`}</small>
            ${hpBar}
          </span>
        </td>
        <td><span class="md-cards">${cards}</span></td>
        <td><span class="md-heroes">${heroes}</span></td>
        <td><span class="md-traits">${synergies}</span></td>
      </tr>`;
    })
    .join('');
  return `<div class="md-scroll" data-keep-scroll="match-rows"><table class="md-table${animate ? ' md-anim' : ''}">
    <colgroup><col class="c-rank"><col class="c-player"><col class="c-cards"><col class="c-heroes"><col class="c-traits"></colgroup>
    <thead><tr><th></th><th>Player</th><th>Cards</th><th>Deployed heroes</th><th>Active synergies</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

// The match detail (the HUD's Match button): the table, closable. `animate`: rows fade in (only when it opens).
export function matchDetailHtml(state: GameState, meId: string, animate = true): string {
  const alive = state.players.filter((p) => p.hp > 0).length;
  return modalHtml(
    'closeMatch',
    'match-detail',
    `<header class="md-head"><h2 class="md-title">🏆 Match</h2><span class="md-meta">Round ${roundLabel(state.round)} · ${alive} of ${state.players.length} still in</span></header>${matchTableHtml(state, meId, animate)}`,
  );
}

// The end screen: your result over the match table.
export function gameOverHtml(p: Player, playerCount: number, state?: GameState): string {
  return `<div class="overlay"><div class="dialog modal match-detail game-over" data-keep-scroll="gameOver">
    <header class="md-result ${p.place === 1 ? 'won' : 'lost'}">
      <h2>${p.place === 1 ? '🏆 Victory!' : 'Eliminated'}</h2>
      <p>You finished <b>#${p.place}</b> of ${playerCount}.</p>
      <button data-action="newGame" class="primary">New game</button>
    </header>
    ${state ? matchTableHtml(state, p.id) : ''}
  </div></div>`;
}
