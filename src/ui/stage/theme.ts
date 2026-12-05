// Colors for the canvas, matching the CSS palette in style.css.

export const COLORS = {
  shield: 0xf2f6ff,
  bg: 0x0f1116,
  ally: 0x4fd1c5,
  panel: 0x1d2029,
  cell: 0x262a35,
  cellAlt: 0x2b303c,
  text: 0xe6e8ee,
  muted: 0x8b90a0,
  accent: 0xe0a63a,
  foe: 0xff4d4d,
  hp: 0x4ccb6d,
  mana: 0x4a8ff0,
  heal: 0x3fae5a,
  crit: 0xff3b3b,
  spell: 0x8fb8ff,
  arrow: 0xf3e6c8, // a physical ranged attack's arrow (magic ones fly as spell-coloured bolts)
  comet: 0xa66bff, // Melina's violet: his comet shots and the crescent moon of his cast
  selected: 0xffffff,
  leader: 0xffd76a, // the glow around a unit that leads a trait (Astral's Sovereign)
};

// The board's body (the 2.5D frame, wall and bench tray); tiles keep COLORS.cell/cellAlt.
export const SCENE_COLORS = {
  rimTop: 0x2c3a52,
  rimEdge: 0x58719a, // the lit front edge of the rim
  wall: 0x141b28, // the front wall shades from wallTop down to this
  wallTop: 0x273349,
  well: 0x141c29, // the sunk floor the tiles sit in
  tileSide: 0x1a222e,
  midline: 0xffbe5a,
  trayTop: 0x202b3d,
  trayFront: 0x161e2b,
  padSide: 0x2a3346,
  padTop: 0x3f4b62,
  padEdge: 0x5d6e8c,
  plinthSide: 0x1f2633, // a piece's plinth: neutral stone, so the cost colour only rims it
  plinthTop: 0x343e50,
  post: 0x3a4a68, // the rim's corner posts
  postSide: 0x242e44,
  postCap: 0xe0a63a,
  tileLight: 0xffffff, // the lit back edge of each tile
  glow: 0x24324e, // the light around the board, fading to the page colour at the stage's edges
  page: 0x0f1116,
};

// One star is silver, two gold, three blazing: a merge should be unmissable.
export const STAR_COLORS: Record<number, number> = { 1: 0xcfd3dc, 2: 0xffc93c, 3: 0xff5ac8 };
// Alice's Blood Pact heroes: blood-red stars, whatever their count.
export const BLOOD_STAR = 0xe0203a;

export const TIER_COLORS: Record<number, number> = { 1: 0xf2f4f8, 2: 0x3fae5a, 3: 0x3a84d6, 4: 0xa457d6, 5: 0xe0a63a, 7: 0xe0475e }; // by tier

// Per trait / item / skill effect id: flashes and damage numbers.
export const EFFECT_COLORS: Record<string, number> = {
  skybringer: 0xffe066,
  phasewarper: 0xc77dff,
  mooneater: 0x9db4ff,
  keris: 0xff6b9a,
  thundergod: 0x9fd8ff,
  supreme: 0xffd23f,
  offering: 0xff8a3d,
  phantomexecution: 0x5fe8d0, // Lance's dash: blue-green wind
  phantom: 0x2fb5a3, // his Phantom: a deeper teal
  chaosassault: 0xe05cff, // Lunox's twilight bolts (see skillFx.ts for their dusk gold core)
  starfall: 0x8fd3ff,
  rendingbite: 0xff7a45,
  mournfulshot: 0xb9a7ff,
  fallingstar: 0x9ad8ff,
  soulorbit: 0x7dffd0,
  stormpursuit: 0xffe066,
  rampage: 0xff5a36,
  rampagefireball: 0xff7a3a,
  tornadobullet: 0x9be8ff, // Fanny's tornado bullets
  sonicwall: 0x7fd8ff, // Fanny's 3★ sonic walls round the board
  rampageslash: 0xff5a36,
  rampageburn: 0xff8a3d,
  gloomvolley: 0xa98bff,
  pyreaura: 0xff9f43,
  pyrefrenzy: 0xff5a36,
  dragonlance: 0xe0a63a,
  dragonlanceblast: 0xff7a3a,
  commandersmark: 0xffd166,
  markburst: 0xffd166,
  polarbarrage: 0x9ad8ff,
  polarcharged: 0x9ad8ff,
  spiritarchers: 0x9db4ff,
  sappingtouch: 0x7dffd0,
  sappingtouchweaken: 0x6a5acd,
  shovelslam: 0xc9a26b,
  guardiansstrike: 0x9db4ff,
  tidalsurge: 0x4fc3f7,
  mistyjab: 0xc8d6e5,
  mistboomerang: 0xdfe6f0,
  inkedstrike: 0x6a5acd,
  unfoldingtale: 0xf5d07a,
  mythmadeflesh: 0xff7a45,
  mirrorveil: 0xc77dff,
  popolspear: 0xa8e4ff,
  popolspearShatter: 0xdff6ff,
  popolspearWolf: 0xc8d8e8,
  leomordswing: 0x6fa8ff,
  leomordswingSplash: 0x6fa8ff,
  frostvolley: 0x9ad8ff,
  kupacharge: 0x7fd8ff,
  barbielstomp: 0xa8e0ff,
  barbielstompCharge: 0xa8e0ff,
  leoroar: 0xffc04d,
  mythaura: 0xff8a3d,
  talesend: 0xe0a63a,
  shadebolts: 0x7a5cff,
  stormflurry: 0xffe066,
  galeshot: 0x9be7ff,
  weak: 0x9be7ff,
  sheepweak: 0x9be7ff, // enhanced Sheep Stick: Weak while a sheep
  altarspark: 0xe0a63a,
  gravewhisper: 0x9db4ff,
  ashstorm: 0xff8a3d,
  etherbeam: 0xc77dff,
  cometlunge: 0x9ad8ff,
  zodiacslam: 0x9db4ff,
  thunderwhirl: 0xffe066,
  puppetsnare: 0xc9a26b,
  puppetsnareslam: 0xc9a26b,
  pyreblast: 0xff5a36,
  dreaddescent: 0x7a5cff,
  kindletwice: 0xff8a3d,
  drakerend: 0xe0a63a,
  drakerendfinisher: 0xff5a36,
  skyreap: 0x9be7ff,
  undyingfury: 0x7dffd0,
  undyingfuryaura: 0x7dffd0,
  undyingfuryhit: 0x7dffd0,
  ashenwall: 0xc9a26b,
  cryptseal: 0x9db4ff,
  gravebolt: 0x8fe0b0,
  umbraarrow: 0xb48cff,
  majapahitwave: 0x3cb8ff,
  dragonbreaker: 0xffb04a,
  mechawhirl: 0x9fe0ff,
  ironknuckle: 0xb8c4d0,
  hellcatpounce: 0xff6a3a,
  brunoblast: 0x7fd8ff,
  twinslash: 0xe8e8ff,
  fairytail: 0xffb0c8, // Fairy Marks
  fairyIce: 0x9fe8ff,
  fairyFire: 0xff6a2a,
  bombardment: 0x6aa8ff,
  skygale: 0x9ff0d0,
  waterlock: 0x3a9cff,
  requip: 0xe0384a,
  icemake: 0xa8e8ff,
  spiritMark: 0xffd870,
  firedragon: 0xff5a1a,
  dragonfireball: 0xff7a20,
  kimmieblast: 0xff4fd0,
  dragonleap: 0x6fd36a,
  dawnflurry: 0xffb347,
  lightningmark: 0x9fd8ff,
  twinboomerang: 0xc8a060,
  penaltyzone: 0xff6a3a,
  jawbreak: 0xb08cff,
  jawbreakGuard: 0xc8b0ff,
  penaltyzoneStrike: 0xff8a5a,
  penaltyzoneSwing: 0xffb08a,
  penaltyzoneShield: 0xffd0a0,
  untargetable: 0xd8f0ff,
  dragonfireballRally: 0xffb040,
  firedragonBlast: 0xff8a3a,
  firedragonFire: 0xffd040,
  firedragonLeech: 0xff5a1a,
  requipSplash: 0xe0384a,
  requipBlade: 0xc0c8d8,
  waterlockSlow: 0x3a9cff,
  hellcatDeter: 0xff6a3a,
  ironknuckleGuard: 0xb8c4d0,
  mechaExecute: 0xff4060,
  mechaSplash: 0xff7080,
  mechaQuake: 0xc8a060,
  mechaVolley: 0xffa040,
  mechaUndying: 0xfff0a0,
  dragonsdominion: 0xe0a63a,
  prajuritsoath: 0x3fae5a,
  phantomstep: 0x7a5cff,
  wyrmfrenzy: 0xff5a36,
  stormfists: 0xffe066,
  wanderersvolley: 0x9ad8ff,
  bladedescent: 0xff5a36,
  kerisslash: 0xd4af37,
  kerisslashall: 0xd4af37,
  craterfall: 0xc9a26b,
  craterboom: 0xff5a36,
  partycrasher: 0xff8c42,
  lovebeam: 0xff6fb5,
  partythrow: 0xffd23f,
  fatethread: 0xc77dff,
  southerntide: 0x2fd6a0, // Roro's sea green
  sumpahpalapa: 0xffc94a, // Gadjah Mada's Majapahit gold
  fatelink: 0xc77dff,
  stalkersmark: 0xff5a36,
  stalkersknife: 0xff5a36,
  execute: 0xff2d2d,
  gift: 0xff2d2d, // Supreme Blade's execute
  plunder: 0xffc93c, // Plunderer's Claw's hook
  beastmaul: 0xc9a26b,
  divinebeast: 0xffe9a8,
  umbrella: 0xff7eb6,
  revitalize: 0x5fe08a,
  engulf: 0xb04cff,
  kamikaze: 0xff6a1a,
  astralJudgement: 0xffe08a,
  crushingClaw: 0x7fb2ff,
  koPunch: 0xffb347,
  aftershock: 0xc98b4a,
  blazingValor: 0xff8a3d,
  whirlOfCarnage: 0xd9d9d9,
  starChorus: 0xb8a6ff,
  cutthroat: 0xc58cff,
  divineExecution: 0xfff1a8,
  divineSmite: 0xfff1a8,
  disco: 0xff6ad5,
  overtime: 0xff8a3c,
  lifebane: 0x3fa7ff,
  icebound: 0x9fe6ff,
  arcticcold: 0x7fd4ff,
  deter: 0xc9a26b,
  vengeance: 0xd9dde6,
  thunder: 0xffe14d,
  resist: 0xb98cff,
  provocation: 0xff4d4d,
  ragemark: 0xd7263d,
  mastery: 0xff6b81,
  huntfury: 0xb3001b,
  hunt: 0xd7263d,
  icearrow: 0x9fe6ff,
  frostmercy: 0x7ff0d0,
  scorch: 0xff9d2e,
  cultburn: 0xff6a1f,
  freeze: 0xbfefff,
  fightingspirit: 0xff8a3d,
  spectralimpact: 0x9b8cff,
  spectralcataclysm: 0xb39dff,
};

// Special board tiles per trait.
export const TILE_COLORS: Record<string, number> = { dragonaltar: 0xe0a63a, duelring: 0xff5a5a }; // duelring: Lung's Dueling Ring

export function mix(a: number, b: number, t: number): number {
  const ch = (c: number, s: number) => (c >> s) & 0xff;
  const m = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t) << s;
  return m(16) | m(8) | m(0);
}

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
