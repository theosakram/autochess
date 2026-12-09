import type { Season } from './seasons';
export type Tier = 1 | 2 | 3 | 4 | 5 | 7; // 7: the one 7-gold unit
export type Star = 1 | 2 | 3;

export interface UnitDef {
  id: string;
  name: string;
  tier: Tier; // also the gold cost
  traits: string[]; // trait ids, see traits.ts
  seasons?: Season[]; // the seasons it's in (default: season 7, see seasons.ts)
  // 1★ combat stats; higher stars scale hp, atk and ap by STAR_MULT.
  hp: number;
  atk: number; // physical attack: physical basic attacks, "attack"-scaled effects
  ap: number; // magic attack: magic basic attacks and magic skill damage
  armor: number; // reduces physical damage
  mr: number; // magic resist, reduces magic damage
  mana: number; // max mana; casts when full
  range: number; // in cells, Chebyshev distance
  attackTicks: number; // ticks between attacks
  skill?: string; // skill id (see skills/); without one the unit uses the placeholder cast
  shop?: false; // false: never in the shop or the pool; only handed out (e.g. by a trait reward)
  price?: number; // gold to buy (and what it sells for), if not its tier
  // Johnson's Johnnie: one def per faction + role pair (see JOHNNIES). Never in the shared pool: it shows
  // up in the shop only for the player whose Johnnie it is (Player.johnnie).
  johnnie?: true;
  locked?: true; // in a player's shop only once something unlocks it for them (Player.unlocked)
  shopTier?: Tier; // the shop odds column it's rolled under, if not its own tier
  mergeSize?: number; // same-star copies that merge into the next star (default 3)
  freeSlot?: true; // doesn't count toward the board limit (level)
  summon?: true; // only exists inside a fight, summoned by a skill: never owned, shown or sold
  // A commander's board piece (Lukas's Sacred Beast): fights, but takes no slot, never leaves the board,
  // counts as a hero, sells or holds anything. See commanders/.
  piece?: true;
  monster?: true; // only fights in monster rounds (see monsters.ts): never owned, shown or sold
  // Gets this trait's member bonuses without being a member or counting toward it (like an item bearer).
  honorary?: { trait: string };
  lockedSpeed?: true; // its attack speed never changes: changes go to magic attack instead (see Stats.speedLock)
  markKind?: string; // Fairy Tail: the kind of mark its attacks put (e.g. 'wind'); default: the trait's own
  attackType?: 'physical' | 'magic'; // damage type of basic attacks; physical if unset
  ride?: 'rider' | 'mount'; // Frost Rider: a rider dropped on the cell right of a mount rides it (see mount.ts)
  rooted?: true; // never walks in a fight, and enemy skills can't move it (Turret)
  turret?: true; // Turret of Guardians: one def per faction + role pair (see TURRETS)
  // Hand-set hp, atk and ap per star (index 0 = 1★), instead of scaling the 1★ stats by STAR_MULT.
  // A 4★ (from star bonuses) scales the 3★ values by STAR_MULT's 4★/3★ step.
  // `mana`, if given, sets max mana per star the same way (a 4★ uses the 3★ value).
  starStats?: { hp: number[]; atk: number[]; ap: number[]; mana?: number[]; attackTicks?: number[] };
}

export interface Unit {
  uid: number;
  defId: string;
  star: Star;
  copies?: number; // Alice's Blood Pact: 1-star copies piled into this hero (its star follows them)
  shortfall?: number; // copies the pool couldn't give it (Pas de Deux, Fast Promotion): never handed back to the pool
  merc?: boolean; // Rogue Mercenary: its permanent damage and hp
  signature?: boolean; // a hero card's 3★ hero: its permanent attack, magic attack and hp (SIGNATURE)
  duelWins?: number; // Lung: duels this hero won in the Dueling Ring (each a bonus for good, up to the cap)
  turretFrom?: number; // Turret of Guardians: the round it came; it stars up with time (TURRET_STAR_ROUNDS)
}

export interface MistOrb {
  uid: number;
  trait: string;
  holder: number | null; // unit uid
}

export interface Item {
  uid: number;
  id: string; // item def id, see items/
  tier: number;
  holder: number | null; // uid of the unit holding it, null = in the inventory
  loan?: true; // Fully Armed: lent for this round's fight only, taken back after it
  count?: number; // an item's counter, kept across fights (Supreme Blade's executions)
  charged?: true; // Seal Dispel's charges already added to its counter
}

// An applied Magic Orb: every fielded unit of this type adds +1 to this trait.
export interface Orb {
  defId: string;
  trait: string;
}

export type BotLevel = 'easy' | 'normal';

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  botLevel?: BotLevel; // how a bot plays (see bot.ts); easy if unset
  hp: number;
  gold: number;
  level: number;
  xp: number;
  bench: (Unit | null)[];
  board: (Unit | null)[]; // row-major, BOARD_COLS * BOARD_ROWS, row 0 is the front line
  shop: (string | null)[]; // unit def ids, already taken out of the pool
  shopLocked: boolean; // skip the next free refresh, then unlock
  place: number | null; // finishing position, set once eliminated (or on winning)
  stacks: Record<string, number>; // trait id -> counter kept all game (e.g. Storyweaver stories)
  rewards?: Record<string, number>; // trait id -> how many of its stack rewards were handed out
  rewardUnit?: Record<string, string>; // trait id -> the reward unit this player chose (see stacks.rewardUnits)
  rewardOffer?: Record<string, string[]>; // trait id -> the reward units on offer, waiting for a pick (rolled when its counter first appears)
  promotions?: { defId: string; star: Star }[]; // merges since the last sync, for traits that react to them
  promotionsWaiting?: { trait: string; defId: string; star: Star }[]; // merges a trait rewards only at a higher level than it had: paid once it gets there
  gifts?: string[]; // free units already taken from the pool, waiting for bench room
  unlocked?: string[]; // locked unit ids this player's shop may now offer
  mistShop?: string[]; // the Mist Shop's 3 wares on offer (see mistShop.ts), once it has opened
  mistBonus?: { atk: number; def: number }; // bought Blades / Shields: % attack and magic attack, % armor and mr, for every fielded unit
  // Mist orbs (from the Mist Shop), held like items: +1 to `trait` while the holder is fielded. Back to
  // the inventory (holder null) when the holder leaves; movable any time. See mistShop.ts.
  mistOrbs?: MistOrb[];
  // The lineup at the moment of knockout (before its heroes went back to the pool), for the match table.
  finalLineup?: Pick<Player, 'board' | 'items' | 'orb' | 'mistOrbs' | 'twilight'>;
  items: Item[];
  orbs: number[]; // unused Magic Orbs (each one's seed)
  orb: Orb | null; // the one in use
  grants?: Orb[]; // the match's random trait members (GameState.grants), counted like orbs on their hero type
  commander: string | null; // commander id, picked at the start of the game (see commanders/)
  commanderCard?: string | null; // the commander card picked (a commander id)
  cardOffer?: string[]; // commander cards on offer, waiting for a pick
  cardRerolled?: boolean[]; // per offer slot: its one reroll is spent
  powerCards?: { id: string; tier: PowerTier }[]; // power cards picked (see powerCards.ts)
  chestTriggers?: import('./powerCards').ChestTrigger[]; // Counter Action, Apex Weaponry: chests waiting on a condition
  signatures?: string[]; // hero cards' 3★ heroes waiting for room
  rift?: { defId?: string; given: boolean }; // Emergency Rift: the second Plane Wanderer (none yet: waiting for the grave's pick; handed out once there's room)
  levelCap?: number; // Territory Agreement: the highest level this player can reach
  transmutes?: number[]; // Transmutation: the rounds its cards turn into random gold cards
  refreshCycles?: { every: number; from: number }[]; // Adequate Stock: a free shop refresh every `every` rounds after round `from`
  chestCycles?: { every: number; from: number }[]; // Cyclical Support: a chest every `every` rounds after round `from`
  payday?: { gold: number; rounds: number }[]; // Payday: gold still owed, paid with each round's income
  shield?: number; // commander shield (Rock Solid): soaks hp damage first
  factionOrbOffer?: string[]; // Prime Selection: faction orbs to choose one from (faction trait ids)
  freeRerolls?: number; // banked free shop refreshes (Premium Client), used before gold
  powerOffer?: PowerOffer; // waiting for a pick (no time limit)
  powerQueue?: PowerDeal[]; // later power card rounds, offered one by one once powerOffer is picked
  itemOffer?: string[]; // items on offer (round-2 basics, monster loot, an Equipment Chest), waiting for a pick
  offerFrom?: 'basic' | 'loot' | 'chest' | 'enhancedChest'; // where the current itemOffer comes from
  basicPending?: boolean; // the basic item pick, waiting behind another item offer
  loot?: number; // monster loot picks not opened yet (each opens as the one before is picked)
  chests?: { kills: number; earned: number; waiting: number }; // Equipment Chests: kills toward the next, earned so far, not opened yet
  deathsSaved?: number; // lethal hits survived so far (Nana)
  hurt?: { taken: number; paid: number }; // damage taken toward Nana's gold, and payouts made
  trove?: { points: number; rolls: number; rolledRound: number; opens: number; lastRoll: number | null; bust: boolean }; // Kaela's Treasure Grove
  luck?: { rolled: number[]; last: string | null }; // Lucky Dice: card rolls done (by round), and the latest prize
  promoteNext?: number; // Fast Promotion: heroes still to come 2★ when bought
  mirrors?: number; // Mirror Devices won, waiting for a unit to copy
  duplicators?: number; // Equipment Duplicators (Copycat), waiting for an item to copy
  gloves?: string[]; // Pacquiao's boxing gloves waiting to be used (ids, see gloves.ts)
  glovesGiven?: number[]; // the glove rounds already paid out
  enhancers?: number; // Minos's Enhancement Charges, waiting for an item to enhance (see enhancer.ts)
  enhancedItems?: string[]; // Novel Equipment: equipment kept enhanced for this player (base ids), owned and future copies
  bloodRefreshes?: number; // Death Oracle: shop refreshes left that cost 1 hp instead of gold
  claim?: number; // Glorious Claim: gold stored from wins, paid on a loss or once it's full
  refreshXpRound?: number; // Experienced Shuffle: the round its refresh XP was last given
  turrets?: { defId: string; from: number }[]; // Turret of Guardians: turrets waiting for room
  fortunes?: { round: number; shield: number }[]; // Shield of Fortune: on `round`, up to `shield` of the commander shield left turns to gold
  mirrorBar?: { steps: number; made: number }; // Amon's Mirror Bar: steps filled, devices it has made
  starGold?: number; // gold paid so far by Amon's card
  freya?: { trait: string | null; claimed: number[] };
  rallied?: { trait: string | null; heroes: string[] }; // Cyclops's low-hp rally, once given: the trait and heroes it gave
  heirGold?: number;
  treasures?: string[]; // Zhu Yong: what each Black Dragon Treasure gave, in order
  boughtRound?: number; // the last round this player bought a hero from the shop (Aurora)
  // Dracula's Demon Altars: rewards still in each (reward ids, see demonAltar.ts), activations used, the latest.
  demonAltars?: Partial<Record<'demonAltar' | 'demonAltarCard', { rewards: string[]; used: number; last?: { discarded: string; won: string; text: string } }>>;
  enhancedChests?: number; // Enhanced Equipment Chests not opened yet (Dracula's altar)
  scoutCharges?: number; // Val: Scout charges banked
  fullHouse?: Record<number, number>; // Harley: Full House charges banked, by hero cost
  ritual?: { want: string[]; offered: string[]; charges: number; last?: string }; // Moscow: the heroes the altar names, those offered, charges, the latest copied
  ladder?: { given: number; round: number; last?: string }; // Moscow's card: heroes given so far, the round of the latest, and which
  frost?: { energy: number; prizes: number; last: string | null }; // Aurora: Frost Energy, the card's prizes paid, and the latest prize of either
  boxCap?: number; // +1 hero capacity prizes taken from Box rounds
  freeSlot?: number | null; // the shop slot whose hero is free this round (Guiness), until bought or refreshed
  freeBuy?: number; // heroes still free to buy this round: Opening Promotion's first, Harley's Full House
  freeHeroes?: number; // Guiness's card: after-fight shops left that get a free hero // gold Cyclops's powers paid from knockouts so far // Freya: the blessed role, and the reward levels (1-3) claimed
  survivorGold?: number; // gold paid so far by Ruby's card
  streak?: number; // fights against players: +n won in a row, -n lost in a row
  // Lunox's Twilight Blessing: the unit (uid) it's on, or null until placed; its rolled trait; heroes it gave;
  // whether his card's gold for the trait reaching its count was paid.
  twilight?: { holder: number | null; trait: string | null; gifts?: string[]; paid?: boolean };
  // Alice's Blood Pact: hero types blessed, uses left, and the rounds whose use was handed out.
  blood?: { blessed: string[]; uses: number; rounds: number[] };
  // Luo Yi's Essence Altar: the hero on it (off the board and bench) and the items it held, locked in its core.
  essence?: { hero: Unit | null; items: Item[] };
  // Johnson's Johnnie's Den: the Johnnies on offer (def ids) until one is picked, then the one picked.
  johnnie?: { offer: string[]; defId: string | null };
  echo?: { defId: string; given: number }; // Luo Yi's card: the hero it hands out, and copies given so far
  altars?: Partial<Record<'altar' | 'secondAltar', number>>; // Dyroth's altars: the round each next earns a use, once one is spent
  altarUses?: Partial<Record<'altar' | 'secondAltar', number>>; // uses banked when the last one was spent
  altarLast?: { key: 'altar' | 'secondAltar'; offered: string; gifts: string[] }; // the latest offering, for the UI
  // Lukas's Sacred Beast: exp and the flat stats eaten so far, the round it was last fed, and the latest feed.
  odette?: { offer: string[]; trait: string | null; rewarded?: true }; // Odette: the factions on offer, the one blessed, the card's heroes given
  beast?: { exp: number; atk: number; ap: number; hp: number; fedRound?: number; last?: { defId: string; gold: number } };
  // Heroes marked by commander powers (Kagura's umbrella and dance), by mark kind. See commanders/.
  marks?: Partial<Record<'ward' | 'boost' | 'halo' | 'halo2' | 'iceArrow' | 'cable', { uid: number; defId: string } | null>>;
}

// Plain data only, so the whole state can be serialized and sent over the wire later.
export interface GameState {
  round: number;
  rng: number;
  nextUid: number;
  pool: Record<string, number>;
  players: Player[];
  chosen: Record<string, string>; // trait id -> unit def id it picked for the whole game, same for everyone
  grants?: Orb[]; // hero types a trait's randomMembers made members this match, same for everyone
  season?: Season; // the season the match is played in (default CURRENT_SEASON): only its heroes are in the pool
  wheel?: WheelRule; // the match's power card rule, from the wheel (see WHEEL_RULES)
  powerTiers?: (PowerTier | null)[]; // the power card tier on each of the match's power card rounds (powerRoundsOf), rolled once per match; null: no power card that round
  powerDecks?: Record<string, string[]>; // each power card round's shuffled cards per tier ("round:tier"), the same for every player
  box?: Box; // the Box round under way (see box.ts), between a stage's last fight and the next round
}

export type BoxPrize = { kind: 'hero'; defId: string } | { kind: 'item'; id: string } | { kind: 'orb'; trait: string } | { kind: 'capacity' };

export interface Box {
  stage: number;
  prizes: BoxPrize[];
  order: string[]; // player ids, in pick order (lowest hp first)
  picks: number[]; // prize indices taken so far, in order: picks[k] was order[k]'s
  bonus?: number; // the last this many entries of `order` are bonus picks (Vex), after everyone's own
  copied?: string[]; // players whose first item here already came with its free copy (Vex)
}

export type PowerTier = 'blue' | 'purple' | 'gold';
export type WheelRule = 'gold' | 'economic' | 'commander' | 'blessing1' | 'blessing2' | 'hero' | 'early';

// A power card round's deal for one player: its tier, the round (whose shared deck it draws from) and, when
// Zhu Yong raised it, the round's own tier.
export interface PowerDeal {
  tier: PowerTier;
  round?: number;
  from?: PowerTier;
}

// `rerolls`: spent, shared by every slot. `seen`: every card shown in this offer, never shown again.
export interface PowerOffer extends PowerDeal {
  cards: string[];
  rerolls: number;
  seen?: string[];
}

export type Area = 'bench' | 'board';

export interface Loc {
  area: Area;
  index: number;
}
