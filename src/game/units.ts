import { astral } from './traits/astral';
import { cultOfFire } from './traits/cultOfFire';
import { dauntless } from './traits/dauntless';
import { deadeye } from './traits/deadeye';
import { defender } from './traits/defender';
import { dragonAltar } from './traits/dragonAltar';
import { fighter } from './traits/fighter';
import { gustiwana } from './traits/gustiwana';
import { hunter } from './traits/hunter';
import { mage } from './traits/mage';
import { mistbender } from './traits/mistbender';
import { mooneater } from './traits/mooneater';
import { spectre } from './traits/spectre';
import { necromancer } from './traits/necromancer';
import { phasewarper } from './traits/phasewarper';
import { scavenger } from './traits/scavenger';
import { skybringer } from './traits/skybringer';
import { stargazer } from './traits/stargazer';
import { storyweaver } from './traits/storyweaver';
import { dragonslayer } from './traits/dragonslayer';
import { titan } from './traits/titan';
import { fairyTail } from './traits/fairyTail';
import { dawnbreaker } from './traits/dawnbreaker';
import { frostRider } from './traits/frostRider';
import { weaponMaster } from './traits/weaponMaster';
import type { UnitDef } from './types';

const SG = stargazer.id;
const HU = hunter.id;
const MA = mage.id;
const DA = dragonAltar.id;
const SB = skybringer.id;
const DE = deadeye.id;
const PW = phasewarper.id;
const SW = storyweaver.id;
const DS = dragonslayer.id;
const TI = titan.id;
const FT = fairyTail.id;
const DB = dawnbreaker.id;
const FR = frostRider.id;
const SV = scavenger.id;
const GW = gustiwana.id;
const MO = mooneater.id;
const CF = cultOfFire.id;
const AS = astral.id;
const DF = defender.id;
const WM = weaponMaster.id;
const FI = fighter.id;
const DN = dauntless.id;
const NE = necromancer.id;
const MB = mistbender.id;
const SP = spectre.id;

// Every Defender and Dauntless unit attacks about 0.65 times a second: 15 ticks, the nearest the tick rate allows.
// Every Weapon Master attacks about 0.75 times a second (13 ticks), except Frank: it's also Dauntless, which wins.
// Every Stargazer, Hunter and Mage attacks about 0.75 times a second (13 ticks).
// Every Deadeye attacks about 0.8 times a second: 12 ticks (0.83), kept apart from the Weapon Masters' 13.
// Every ranged hero has range 4, except where set otherwise: Melina 12, Cici and Alice 2.
export const UNITS: UnitDef[] = [
  { id: 'siyunyin', name: 'Si Yun Yin', tier: 1, traits: [DA, HU], hp: 1840, atk: 110, ap: 110, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 13, skill: 'rendingbite', starStats: { hp: [1840, 3310, 5960], atk: [110, 165, 220], ap: [110, 165, 220] } },
  { id: 'phove', name: 'Phove', tier: 1, traits: [SP, SV], hp: 2030, atk: 105, ap: 105, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 15, skill: 'sappingtouch', starStats: { hp: [2030, 3655, 6575], atk: [105, 160, 210], ap: [105, 160, 210] } },
  // 0.75 attacks/sec at every star.
  { id: 'dyroth', name: 'Dyroth', tier: 1, traits: [GW, FI], hp: 1840, atk: 110, ap: 110, armor: 36, mr: 36, mana: 20, range: 1, attackTicks: 13, skill: 'prajuritsoath', starStats: { hp: [1840, 3310, 5960], atk: [110, 165, 220], ap: [110, 165, 220] } },
  { id: 'cici', name: 'Cici', tier: 1, traits: [CF, WM], seasons: [7, 8], hp: 1985, atk: 110, ap: 110, armor: 24, mr: 24, mana: 30, range: 2, attackTicks: 13, skill: 'kindletwice', starStats: { hp: [1985, 3575, 6435], atk: [110, 165, 220], ap: [110, 165, 220] } },
  { id: 'val', name: 'Val', tier: 1, traits: [NE, MA], seasons: [7, 8], hp: 1550, atk: 80, ap: 80, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 13, attackType: 'magic', skill: 'gravewhisper', starStats: { hp: [1550, 2790, 5020], atk: [80, 120, 160], ap: [80, 120, 160] } },
  { id: 'eudora', name: 'Eudora', tier: 1, traits: [SB, SG], hp: 1550, atk: 80, ap: 80, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 13, attackType: 'magic', skill: 'galeshot', starStats: { hp: [1550, 2790, 5020], atk: [80, 120, 160], ap: [80, 120, 160] } },
  { id: 'minos', name: 'Minos', tier: 1, traits: [AS, DF], hp: 2030, atk: 105, ap: 105, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, skill: 'starward', starStats: { hp: [2030, 3655, 6575], atk: [105, 160, 210], ap: [105, 160, 210] } },
  { id: 'uranus', name: 'Uranus', tier: 1, traits: [MB, DN], seasons: [7, 8], hp: 2030, atk: 105, ap: 105, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 15, skill: 'mistward', starStats: { hp: [2030, 3655, 6575], atk: [105, 160, 210], ap: [105, 160, 210] } },

  { id: 'luoyi', name: 'Luo Yi', tier: 2, traits: [DA, SG], hp: 1705, atk: 90, ap: 90, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 13, attackType: 'magic', skill: 'altarspark', starStats: { hp: [1705, 3070, 5520], atk: [90, 130, 175], ap: [90, 130, 175] } },
  { id: 'natalie', name: 'Natalie', tier: 2, traits: [NE, HU], hp: 2025, atk: 120, ap: 120, armor: 36, mr: 36, mana: 20, range: 1, attackTicks: 13, skill: 'mournfulshot', starStats: { hp: [2025, 3645, 6550], atk: [120, 180, 240], ap: [120, 180, 240] } },
  // Season 8's Necromancer / Stargazer, in Natalie's place (Natalie stays season 7's).
  { id: 'selena', name: 'Selena', tier: 2, traits: [NE, SG], seasons: [8], hp: 1705, atk: 90, ap: 90, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 13, attackType: 'magic', skill: 'umbraarrow', starStats: { hp: [1705, 3069, 5524], atk: [90, 130, 175], ap: [90, 130, 175] } },
  { id: 'ginger', name: 'Ginger', tier: 2, traits: [SP, DE], hp: 1705, atk: 110, ap: 110, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 12, skill: 'gloomvolley', starStats: { hp: [1705, 2070, 5525], atk: [110, 165, 220], ap: [110, 165, 220] } },
  { id: 'harley', name: 'Harley', tier: 2, traits: [NE, PW], seasons: [7, 8], hp: 1705, atk: 90, ap: 90, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 8, attackType: 'magic', skill: 'shadebolts', starStats: { hp: [1705, 3070, 5520], atk: [90, 130, 175], ap: [90, 130, 175] } },
  // 0.75 attacks/sec at every star.
  // Season 8: Titan / Defender. 0.8 attacks/sec (12 ticks).
  { id: 'grok', name: 'Grok', tier: 1, traits: [TI, DF], seasons: [8], hp: 2030, atk: 105, ap: 105, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 12, skill: 'ironknuckle', starStats: { hp: [2030, 3655, 6090], atk: [105, 160, 210], ap: [105, 160, 210] } },
  // Season 8: Titan / Scavenger. 0.75 attacks/sec (13 ticks).
  { id: 'hellcat', name: 'Hellcat', tier: 2, traits: [TI, SV], seasons: [8], hp: 2025, atk: 120, ap: 120, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 13, skill: 'hellcatpounce', starStats: { hp: [2025, 3645, 6550], atk: [120, 180, 240], ap: [120, 180, 240] } },
  // Season 8: Titan / Deadeye. 0.8 attacks/sec (12 ticks).
  { id: 'bruno', name: 'Bruno', tier: 3, traits: [TI, DE], seasons: [8], hp: 2170, atk: 130, ap: 130, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 12, skill: 'brunoblast', starStats: { hp: [2170, 3905, 7380], atk: [130, 195, 260], ap: [130, 195, 260] } },
  // Season 8: Titan / Weapon Master. 0.75 attacks/sec (13 ticks).
  { id: 'agus', name: 'Agus', tier: 4, traits: [TI, WM], seasons: [8], hp: 3545, atk: 180, ap: 180, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 13, skill: 'twinslash', starStats: { hp: [3545, 6380, 15770], atk: [180, 270, 360], ap: [180, 270, 360] } },
  // Season 8: Titan / Mage. 0.75 attacks/sec (13 ticks).
  { id: 'pharah', name: 'Pharah', tier: 4, traits: [TI, MA], seasons: [8], hp: 3100, atk: 130, ap: 130, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', skill: 'bombardment', starStats: { hp: [3100, 5580, 13795], atk: [130, 200, 295], ap: [130, 200, 295] } },
  // Season 8: Fairy Tail / Deadeye. 0.8 attacks/sec (12 ticks).
  { id: 'wendy', name: 'Wendy', tier: 1, traits: [FT, DE], seasons: [8], hp: 1550, atk: 100, ap: 100, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 12, markKind: 'wind', skill: 'skygale', starStats: { hp: [1550, 2790, 4650], atk: [100, 150, 200], ap: [100, 150, 200] } },
  // Season 8: Fairy Tail / Stargazer. 0.8 attacks/sec (12 ticks), as given.
  { id: 'juvia', name: 'Juvia', tier: 2, traits: [FT, SG], seasons: [8], hp: 1705, atk: 90, ap: 90, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 12, attackType: 'magic', markKind: 'water', skill: 'waterlock', starStats: { hp: [1705, 3070, 5520], atk: [90, 130, 175], ap: [90, 130, 175] } },
  // Season 8: Fairy Tail / Weapon Master. 0.65 attacks/sec (15 ticks), as given.
  { id: 'erza', name: 'Erza', tier: 3, traits: [FT, WM], seasons: [8], hp: 2575, atk: 145, ap: 145, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 15, markKind: 'blade', skill: 'requip', starStats: { hp: [2575, 4850, 8760], atk: [145, 230, 285], ap: [145, 230, 285] } },
  // Season 8: Fairy Tail / Hunter. 0.8 attacks/sec (12 ticks), as given.
  { id: 'gray', name: 'Gray', tier: 4, traits: [FT, HU], seasons: [8], hp: 3100, atk: 160, ap: 160, armor: 24, mr: 24, mana: 80, range: 4, attackTicks: 12, markKind: 'ice', skill: 'icemake', starStats: { hp: [3100, 5580, 13795], atk: [160, 250, 370], ap: [160, 250, 370] } },
  // Season 8: Vex (season 7) as Fairy Tail / Mage, with a spirit mark.
  { id: 'lucy', name: 'Lucy', tier: 4, traits: [FT, MA], seasons: [8], hp: 3100, atk: 145, ap: 145, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', markKind: 'spirit', skill: 'mythmadeflesh8', starStats: { hp: [3100, 5580, 13795], atk: [145, 220, 325], ap: [145, 220, 325] } },
  // Season 8: Fairy Tail / Fighter. 0.8 attacks/sec (12 ticks).
  { id: 'natsu', name: 'Natsu', tier: 5, traits: [FT, FI], seasons: [8], hp: 4075, atk: 240, ap: 240, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 12, markKind: 'fire', skill: 'firedragon', starStats: { hp: [4075, 7335, 50535], atk: [240, 345, 775], ap: [240, 345, 775] } },
  // Season 8: Dawnbreaker / Fighter. 0.75 attacks/sec (13 ticks).
  { id: 'zhuyong', name: 'Zhu Yong', tier: 4, traits: [DB, FI], seasons: [8], hp: 3760, atk: 180, ap: 180, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, skill: 'dawnflurry', starStats: { hp: [3760, 6765, 16715], atk: [180, 275, 395], ap: [180, 275, 395] } },
  // Season 8's Angela: season 7's (Gustiwana) remade as a 1g Dawnbreaker / Scavenger. 0.8 attacks/sec (12 ticks).
  { id: 'angela8', name: 'Angela', tier: 1, traits: [DB, SV], seasons: [8], hp: 1550, atk: 80, ap: 80, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 12, attackType: 'magic', skill: 'taripenyembuh8', starStats: { hp: [1550, 2790, 4650], atk: [80, 120, 160], ap: [80, 120, 160] } },
  // Season 8's Katarina: season 7's exactly, as Dawnbreaker / Hunter.
  { id: 'katarina8', name: 'Katarina', tier: 3, traits: [DB, HU], seasons: [8], hp: 2575, atk: 145, ap: 145, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, attackType: 'magic', skill: 'fallingstar', starStats: { hp: [2575, 4635, 8760], atk: [145, 200, 260], ap: [145, 200, 260] } },
  // Season 8's Eudora: season 7's (1g Skybringer) remade as a 4g Dawnbreaker / Stargazer. 0.75 attacks/sec (13 ticks).
  { id: 'eudora8', name: 'Eudora', tier: 4, traits: [DB, SG], seasons: [8], hp: 3100, atk: 130, ap: 130, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 13, attackType: 'magic', skill: 'lightningmark', starStats: { hp: [3100, 5580, 13795], atk: [130, 200, 295], ap: [130, 200, 295] } },
  // Season 8: Dawnbreaker / Dauntless. 0.8 attacks/sec (12 ticks).
  { id: 'lapulapu', name: 'Lapu-Lapu', tier: 2, traits: [DB, DN], seasons: [8], hp: 2025, atk: 120, ap: 120, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 12, skill: 'twinboomerang', starStats: { hp: [2025, 3645, 6550], atk: [120, 180, 240], ap: [120, 180, 240] } },
  // Season 8: Dawnbreaker / Defender. 0.6 attacks/sec (17 ticks), as given.
  { id: 'tereza', name: 'Tereza', tier: 5, traits: [DB, DF], seasons: [8], hp: 4335, atk: 245, ap: 245, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 17, skill: 'penaltyzone', starStats: { hp: [4335, 7805, 53760], atk: [245, 365, 785], ap: [245, 365, 785] } },
  // Season 8's Si Yun Yin: season 7's bite as a 2-gold Spectre / Hunter with own stats and damage.
  { id: 'siyunyin8', name: 'Si Yun Yin', tier: 2, traits: [SP, HU], seasons: [8], hp: 2025, atk: 120, ap: 120, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 12, skill: 'rendingbite8', starStats: { hp: [2025, 3645, 6550], atk: [120, 180, 240], ap: [120, 180, 240] } },
  // Season 8's Mathilda: season 7's (Storyweaver / Stargazer) exactly, as Spectre / Stargazer.
  { id: 'mathilda8', name: 'Mathilda', tier: 3, traits: [SP, SG], seasons: [8], hp: 2170, atk: 105, ap: 105, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', skill: 'unfoldingtale', starStats: { hp: [2170, 3905, 7380], atk: [105, 145, 195], ap: [105, 145, 195] } },
  // Season 8's Altus: season 7's (Storyweaver / Defender) as Spectre / Defender, without the protagonist version.
  { id: 'altus8', name: 'Altus', tier: 4, traits: [SP, DF], seasons: [8], hp: 3770, atk: 175, ap: 175, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, attackType: 'magic', skill: 'talesend8', starStats: { hp: [3770, 6785, 16775], atk: [175, 260, 390], ap: [175, 260, 390], mana: [60, 60, 40] } },
  // Season 8: Spectre / Fighter. 0.8 attacks/sec (12 ticks).
  { id: 'jawbreaker', name: 'Jawbreaker', tier: 1, traits: [SP, FI], seasons: [8], hp: 1840, atk: 110, ap: 110, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 12, skill: 'jawbreak', starStats: { hp: [1840, 3310, 5520], atk: [110, 165, 220], ap: [110, 165, 220] } },
  // Season 8's Hilman: season 7's (Astral / Dauntless) exactly, as Spectre / Dauntless.
  { id: 'hilman8', name: 'Hilman', tier: 3, traits: [SP, DN], seasons: [8], hp: 3295, atk: 135, ap: 135, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 15, skill: 'zodiacslam', starStats: { hp: [3295, 5935, 11210], atk: [135, 205, 275], ap: [135, 205, 275] } },
  // Valentina: season 8's 5-gold Spectre. Her copies (Mirror Veil) are summons that only attack.
  { id: 'valentina', name: 'Valentina', tier: 5, traits: [SP, MA], seasons: [8], hp: 3565, atk: 175, ap: 175, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 12, attackType: 'magic', skill: 'mirrorveil', starStats: { hp: [3565, 6415, 44205], atk: [175, 265, 565], ap: [175, 265, 565] } },
  { id: 'valentinacopy', name: 'Valentina', tier: 5, traits: [], seasons: [8], hp: 1, atk: 0, ap: 0, armor: 24, mr: 24, mana: 0, range: 4, attackTicks: 12, attackType: 'magic', shop: false, summon: true },
  // Kupa: Frost Rider mount (see mount.ts). 0.8 attacks/sec (12 ticks).
  { id: 'kupa', name: 'Kupa', tier: 3, traits: [FR, FI], seasons: [8], ride: 'mount', hp: 2575, atk: 145, ap: 145, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 12, skill: 'kupacharge', starStats: { hp: [2575, 4635, 8760], atk: [145, 215, 285], ap: [145, 215, 285] } },
  // Barbiel: Frost Rider mount, the horse. 0.8 attacks/sec (12 ticks).
  { id: 'barbiel', name: 'Barbiel', tier: 3, traits: [FR, DF], seasons: [8], ride: 'mount', hp: 2840, atk: 135, ap: 135, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 12, skill: 'barbielstomp', starStats: { hp: [2840, 5115, 9665], atk: [135, 205, 275], ap: [135, 205, 275] } },
  // Leo: Frost Rider mount, the lion. 0.8 attacks/sec (12 ticks).
  { id: 'leo', name: 'Leo', tier: 1, traits: [FR, HU], seasons: [8], ride: 'mount', hp: 1550, atk: 80, ap: 80, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 12, skill: 'leoroar', starStats: { hp: [1550, 2790, 4650], atk: [80, 120, 160], ap: [80, 120, 160] } },
  // Season 8's Irina: a rider, a different hero from season 7's (same name).
  { id: 'irina8', name: 'Irina', tier: 2, traits: [FR, DE], seasons: [8], ride: 'rider', hp: 1705, atk: 110, ap: 110, armor: 24, mr: 24, mana: 40, range: 4, attackTicks: 12, skill: 'frostvolley', starStats: { hp: [1705, 3070, 5520], atk: [110, 165, 220], ap: [110, 165, 220] } },
  { id: 'leomord', name: 'Leomord', tier: 4, traits: [FR, WM], seasons: [8], ride: 'rider', hp: 3545, atk: 200, ap: 200, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 12, skill: 'leomordswing', starStats: { hp: [3545, 6380, 15770], atk: [200, 275, 410], ap: [200, 275, 410] } },
  { id: 'popol', name: 'Popol', tier: 5, traits: [FR, PW], seasons: [8], ride: 'rider', hp: 3565, atk: 220, ap: 220, armor: 24, mr: 24, mana: 40, range: 4, attackTicks: 12, skill: 'popolspear', starStats: { hp: [3565, 6415, 44205], atk: [220, 300, 705], ap: [220, 300, 705] } },
  // Season 8's Balman: a different hero from season 7's (same name). 0.75 attacks/sec (13 ticks).
  { id: 'balman8', name: 'Balman', tier: 5, traits: [DN, TI], seasons: [8], hp: 4335, atk: 230, ap: 230, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 13, skill: 'mechawhirl', starStats: { hp: [4335, 7805, 53760], atk: [230, 345, 740], ap: [230, 345, 740] } },
  // Season 8: Dragonslayer / Hunter. 0.75 attacks/sec (13 ticks).
  { id: 'lung', name: 'Lung', tier: 4, traits: [DS, HU], seasons: [8], hp: 3545, atk: 180, ap: 180, armor: 36, mr: 36, mana: 90, range: 1, attackTicks: 13, skill: 'dragonleap', starStats: { hp: [3545, 6380, 15770], atk: [180, 270, 405], ap: [180, 270, 405] } },
  // Season 8: Dragonslayer / Deadeye. 2.5 attacks/sec (4 ticks) and 195 mana, as given; attack speed locked.
  { id: 'kimmie', name: 'Kimmie', tier: 4, traits: [DS, DE], seasons: [8], hp: 3100, atk: 165, ap: 165, armor: 24, mr: 24, mana: 195, range: 4, attackTicks: 4, attackType: 'magic', lockedSpeed: true, skill: 'kimmieblast', starStats: { hp: [3100, 5580, 13795], atk: [165, 250, 370], ap: [165, 250, 370] } },
  // Season 8: Dragonslayer / Stargazer. 0.75 attacks/sec (13 ticks).
  { id: 'valar', name: 'Valar', tier: 3, traits: [DS, SG], seasons: [8], hp: 2170, atk: 105, ap: 105, armor: 24, mr: 24, mana: 40, range: 4, attackTicks: 13, attackType: 'magic', skill: 'dragonfireball', starStats: { hp: [2170, 3905, 7380], atk: [105, 140, 185], ap: [105, 140, 185] } },
  // Season 8: Dragonslayer / Fighter. 0.8 attacks/sec (12 ticks).
  { id: 'marsha', name: 'Marsha', tier: 2, traits: [DS, FI], seasons: [8], hp: 2025, atk: 120, ap: 120, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 12, skill: 'dragonbreaker', starStats: { hp: [2025, 3645, 6550], atk: [120, 180, 240], ap: [120, 180, 240] } },
  { id: 'belle', name: 'Belle', tier: 2, traits: [SW, FI], hp: 2025, atk: 130, ap: 130, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 13, attackType: 'magic', skill: 'inkedstrike', starStats: { hp: [2025, 3645, 6550], atk: [130, 195, 260], ap: [130, 195, 260] } },
  { id: 'angela', name: 'Angela', tier: 2, traits: [GW, SV], hp: 1705, atk: 90, ap: 90, armor: 24, mr: 24, mana: 40, range: 4, attackTicks: 9, attackType: 'magic', skill: 'taripenyembuh', starStats: { hp: [1705, 3070, 5525], atk: [90, 130, 175], ap: [90, 130, 175] } },
  { id: 'zhuxin', name: 'Zhuxin', tier: 2, traits: [CF, MA], seasons: [7, 8], hp: 1705, atk: 90, ap: 90, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 13, attackType: 'magic', skill: 'ashstorm', starStats: { hp: [1705, 3070, 5520], atk: [90, 130, 175], ap: [90, 130, 175] } },
  { id: 'mia', name: 'Mia', tier: 2, traits: [CF, DE], seasons: [7, 8], hp: 1705, atk: 110, ap: 110, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 12, skill: 'pyrefrenzy', starStats: { hp: [1705, 3070, 5520], atk: [110, 165, 220], ap: [110, 165, 220] } },
  { id: 'balman', name: 'Balman', tier: 2, traits: [SB, DN], hp: 2235, atk: 115, ap: 115, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, skill: 'thunderwhirl', starStats: { hp: [2235, 4020, 7225], atk: [115, 175, 230], ap: [115, 175, 230] } },
  { id: 'martin', name: 'Martin', tier: 2, traits: [AS, WM], hp: 2185, atk: 120, ap: 120, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 13, skill: 'cometlunge', starStats: { hp: [2185, 3935, 7075], atk: [120, 180, 240], ap: [120, 180, 240] } },
  { id: 'hilos', name: 'Hilos', tier: 2, traits: [MO, DF], seasons: [7, 8], hp: 2235, atk: 115, ap: 115, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, attackType: 'magic', skill: 'guardiansstrike', starStats: { hp: [2235, 4020, 7225], atk: [115, 175, 230], ap: [115, 175, 230] } },

  { id: 'wan', name: 'Wan', tier: 3, traits: [DA, DE], hp: 2170, atk: 140, ap: 140, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 12, skill: 'dragonlance', starStats: { hp: [2170, 3905, 7380], atk: [140, 210, 280], ap: [140, 210, 280] } },
  { id: 'saber', name: 'Saber', tier: 3, traits: [SP, HU], hp: 2575, atk: 155, ap: 155, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, skill: 'soulorbit', starStats: { hp: [2575, 4635, 8760], atk: [155, 230, 310], ap: [155, 230, 310] } },
  { id: 'kanina', name: 'Kanina', tier: 3, traits: [MO, PW, MA], seasons: [7, 8], hp: 2170, atk: 105, ap: 105, armor: 24, mr: 24, mana: 40, range: 4, attackTicks: 13, attackType: 'magic', skill: 'tidalsurge', starStats: { hp: [2170, 3905, 7380], atk: [105, 155, 210], ap: [105, 155, 210] } },
  { id: 'mathilda', name: 'Mathilda', tier: 3, traits: [SW, SG], hp: 2170, atk: 105, ap: 105, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', skill: 'unfoldingtale', starStats: { hp: [2170, 3905, 7380], atk: [105, 145, 195], ap: [105, 145, 195] } },
  { id: 'frank', name: 'Frank', tier: 3, traits: [GW, WM, DN], hp: 3065, atk: 135, ap: 135, armor: 36, mr: 36, mana: 80, range: 1, attackTicks: 15, skill: 'puppetsnare', starStats: { hp: [3065, 5525, 10440], atk: [135, 205, 275], ap: [135, 205, 275] } },
  { id: 'clint', name: 'Clint', tier: 3, traits: [SB, PW], hp: 2170, atk: 140, ap: 140, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 12, skill: 'stormflurry', starStats: { hp: [2170, 3905, 7380], atk: [140, 210, 280], ap: [140, 210, 280] } },
  { id: 'katarina', name: 'Katarina', tier: 3, traits: [AS, SG, HU], hp: 2575, atk: 145, ap: 145, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, attackType: 'magic', skill: 'fallingstar', starStats: { hp: [2575, 4635, 8760], atk: [145, 200, 260], ap: [145, 200, 260] } },
  { id: 'hilman', name: 'Hilman', tier: 3, traits: [AS, DN], hp: 3295, atk: 135, ap: 135, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 15, skill: 'zodiacslam', starStats: { hp: [3295, 5935, 11210], atk: [135, 205, 275], ap: [135, 205, 275] } },
  { id: 'edith', name: 'Edith', tier: 3, traits: [CF, DF], seasons: [7, 8], hp: 2615, atk: 135, ap: 135, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, skill: 'ashenwall', starStats: { hp: [2615, 4705, 8890], atk: [135, 205, 275], ap: [135, 205, 275] } },
  // Season 8's 3-gold Necromancer, in Tig's place (Tig stays season 7's).
  { id: 'johnson', name: 'Johnson', tier: 3, traits: [NE, DN], seasons: [8], hp: 2840, atk: 135, ap: 135, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 15, attackType: 'magic', skill: 'gravebolt', starStats: { hp: [2840, 5115, 9665], atk: [135, 205, 275], ap: [135, 205, 275] } },
  { id: 'tig', name: 'Tig', tier: 3, traits: [NE, DF], hp: 2615, atk: 135, ap: 135, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 15, skill: 'cryptseal', starStats: { hp: [2615, 4705, 8890], atk: [135, 205, 275], ap: [135, 205, 275] } },
  // 0.75 attacks/sec at every star.
  { id: 'aldo', name: 'Aldo', tier: 3, traits: [MB, FI], seasons: [7, 8], hp: 2575, atk: 145, ap: 145, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 13, skill: 'mistyjab', starStats: { hp: [2575, 4635, 8769], atk: [145, 215, 285], ap: [145, 215, 285] } },
  // 0.75 attacks/sec at every star.
  { id: 'pacquiao', name: 'Pacquiao', tier: 3, traits: [SP, FI], hp: 2370, atk: 145, ap: 145, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, skill: 'phantomstep', starStats: { hp: [2370, 4265, 8060], atk: [145, 215, 285], ap: [145, 215, 285] } },

  { id: 'suyu', name: 'Suyu', tier: 4, traits: [DA, WM], hp: 3830, atk: 195, ap: 195, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 13, skill: 'drakerend', starStats: { hp: [3830, 6890, 17030], atk: [195, 295, 410], ap: [195, 295, 410] } },
  // 0.75 attacks/sec at every star.
  { id: 'yang', name: 'Yang', tier: 4, traits: [DA, FI], hp: 3545, atk: 160, ap: 160, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 13, skill: 'wyrmfrenzy', starStats: { hp: [3545, 6380, 15770], atk: [160, 275, 410], ap: [160, 275, 410] } },
  { id: 'vex', name: 'Vex', tier: 4, traits: [SW, MA], hp: 3100, atk: 145, ap: 145, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', skill: 'mythmadeflesh', starStats: { hp: [3100, 5580, 13795], atk: [145, 220, 325], ap: [145, 220, 325] } },
  { id: 'sora', name: 'Sora', tier: 4, traits: [NE, SV], seasons: [7, 8], hp: 3545, atk: 180, ap: 180, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 10, skill: 'shovelslam', starStats: { hp: [3545, 6380, 17345], atk: [180, 275, 410], ap: [180, 275, 410] } },
  { id: 'kari', name: 'Kari', tier: 4, traits: [GW, DE], hp: 3100, atk: 155, ap: 155, armor: 24, mr: 24, mana: 40, range: 4, attackTicks: 12, skill: 'commandersmark', starStats: { hp: [3100, 5580, 13795], atk: [155, 235, 405], ap: [155, 235, 405] } },
  { id: 'lunox', name: 'Lunox', tier: 4, traits: [GW, SG], hp: 3100, atk: 130, ap: 130, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 13, attackType: 'magic', skill: 'powerofchaos', starStats: { hp: [3100, 5580, 13795], atk: [130, 185, 295], ap: [130, 185, 295] } },
  { id: 'lola', name: 'Lola', tier: 4, traits: [CF, DN], seasons: [7, 8], hp: 4070, atk: 175, ap: 175, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, skill: 'pyreblast', starStats: { hp: [4070, 7330, 18115], atk: [175, 260, 390], ap: [175, 260, 390], mana: [60, 60, 40] } },
  { id: 'gourd', name: 'Gourd', tier: 4, traits: [SP, MA], hp: 3100, atk: 130, ap: 130, armor: 24, mr: 24, mana: 30, range: 4, attackTicks: 13, attackType: 'magic', skill: 'etherbeam', starStats: { hp: [3100, 5580, 13795], atk: [130, 200, 295], ap: [130, 200, 295] } },
  { id: 'gufron', name: 'Gufron', tier: 4, traits: [SB, HU], hp: 3545, atk: 180, ap: 180, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 13, attackType: 'magic', skill: 'stormpursuit', starStats: { hp: [3545, 6380, 15770], atk: [180, 275, 410], ap: [180, 275, 410] } },
  { id: 'zhizong', name: 'Zhizong', tier: 4, traits: [SB, WM], hp: 3830, atk: 180, ap: 180, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, skill: 'skyreap', starStats: { hp: [3830, 6890, 17030], atk: [180, 275, 410], ap: [180, 275, 410] } },
  { id: 'irina', name: 'Irina', tier: 4, traits: [AS, DE], hp: 3350, atk: 165, ap: 165, armor: 24, mr: 24, mana: 75, range: 4, attackTicks: 12, skill: 'polarbarrage', starStats: { hp: [3350, 6025, 14900], atk: [165, 250, 370], ap: [165, 250, 370], mana: [75, 75, 70], attackTicks: [12, 12, 10] } },
  { id: 'altus', name: 'Altus', tier: 4, traits: [SW, DF], hp: 3770, atk: 175, ap: 175, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, attackType: 'magic', skill: 'talesend', starStats: { hp: [3770, 6785, 16775], atk: [175, 260, 390], ap: [175, 260, 390], mana: [60, 60, 40] } },

  { id: 'fanny', name: 'Fanny', tier: 5, traits: [CF, HU], seasons: [7, 8], hp: 4075, atk: 255, ap: 255, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 13, skill: 'rampage', starStats: { hp: [4075, 7335, 50535], atk: [255, 385, 820], ap: [255, 385, 820], mana: [50, 50, 20] } },
  { id: 'nana', name: 'Nana', tier: 5, traits: [MB, SG], seasons: [7, 8], hp: 3565, atk: 185, ap: 185, armor: 24, mr: 24, mana: 20, range: 4, attackTicks: 13, attackType: 'magic', skill: 'mistboomerang', starStats: { hp: [3565, 6415, 44202], atk: [185, 285, 605], ap: [185, 285, 605] } },
  { id: 'balia', name: 'Balia', tier: 5, traits: [DA, DF], hp: 4250, atk: 230, ap: 230, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, attackType: 'magic', skill: 'dragonsdominion', starStats: { hp: [4250, 7650, 52685], atk: [230, 345, 740], ap: [230, 345, 740], mana: [60, 60, 20] } },
  { id: 'melina', name: 'Melina', tier: 5, traits: [DE, MO], seasons: [7, 8], hp: 3365, atk: 220, ap: 220, armor: 24, mr: 24, mana: 20, range: 12, attackTicks: 12, skill: 'spiritarchers', starStats: { hp: [3365, 6415, 44205], atk: [220, 330, 705], ap: [220, 330, 705] } },
  { id: 'lance', name: 'Lance', tier: 5, traits: [GW, PW], hp: 4075, atk: 240, ap: 240, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 8, skill: 'phantomexecution', starStats: { hp: [4075, 7335, 50535], atk: [240, 365, 775], ap: [240, 365, 775], mana: [50, 50, 20] } },
  // 0.75 attacks/sec at every star.
  { id: 'balang', name: 'Balang', tier: 5, traits: [SB, FI], hp: 4075, atk: 215, ap: 215, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 13, skill: 'stormfists', starStats: { hp: [4075, 7335, 50535], atk: [215, 320, 680], ap: [215, 320, 680], mana: [50, 50, 20] } },
  { id: 'odette', name: 'Odette', tier: 5, traits: [AS, MA], hp: 3565, atk: 175, ap: 175, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', skill: 'starfallaegis', starStats: { hp: [3565, 6415, 44205], atk: [175, 265, 565], ap: [175, 265, 565], mana: [50, 50, 20] } },
  { id: 'thamar', name: 'Thamar', tier: 5, traits: [NE, WM], seasons: [7, 8], hp: 4685, atk: 240, ap: 240, armor: 36, mr: 36, mana: 30, range: 1, attackTicks: 13, skill: 'undyingfury', starStats: { hp: [4685, 8435, 58115], atk: [240, 365, 775], ap: [240, 365, 775], mana: [30, 30, 20] } },
  // Range 2, but a frontliner: frontline armor and magic resist.
  { id: 'alice', name: 'Alice', tier: 5, traits: [SP, DN], hp: 3990, atk: 230, ap: 230, armor: 36, mr: 36, mana: 60, range: 2, attackTicks: 15, attackType: 'magic', skill: 'dreaddescent', starStats: { hp: [3990, 7180, 53760], atk: [230, 345, 740], ap: [230, 345, 740], mana: [60, 60, 20] } },
  // Plane Wanderers: raised by the Necromancer grave (one per player, rolled once), never in the shop.
  { id: 'gatotkaca', name: 'Gatotkaca', tier: 5, traits: [FI], seasons: [7, 8], hp: 4300, atk: 190, ap: 190, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 13, honorary: { trait: NE }, skill: 'bladedescent', shop: false, freeSlot: true, starStats: { hp: [4300, 7740, 53320], atk: [190, 285, 610], ap: [190, 285, 610], mana: [50, 50, 20] } },
  { id: 'moscow', name: 'Moscow', tier: 5, traits: [DE], seasons: [7, 8], hp: 2900, atk: 265, ap: 265, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 12, honorary: { trait: NE }, skill: 'wanderersvolley', shop: false, freeSlot: true, starStats: { hp: [2900, 5220, 35960], atk: [265, 400, 850], ap: [265, 400, 850], mana: [50, 50, 20] } },
  { id: 'amon', name: 'Amon', tier: 5, traits: [HU], hp: 3300, atk: 255, ap: 255, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 13, honorary: { trait: NE }, skill: 'stalkersmark', shop: false, freeSlot: true, starStats: { hp: [3300, 5940, 40920], atk: [255, 380, 815], ap: [255, 380, 815], mana: [40, 40, 20] } },
  { id: 'cyborg', name: 'Cyborg', tier: 5, traits: [DN], hp: 4900, atk: 170, ap: 170, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 15, honorary: { trait: NE }, skill: 'craterfall', shop: false, freeSlot: true, starStats: { hp: [4900, 8820, 60760], atk: [170, 255, 545], ap: [170, 255, 545], mana: [40, 40, 20] } },
  { id: 'novaria', name: 'Novaria', tier: 5, traits: [SG], hp: 3500, atk: 150, ap: 150, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', honorary: { trait: NE }, skill: 'fatethread', shop: false, freeSlot: true, starStats: { hp: [3500, 6300, 43400], atk: [150, 225, 480], ap: [150, 225, 480], mana: [50, 50, 20] } },
  { id: 'kenarok', name: 'Ken Arok', tier: 5, traits: [WM], hp: 3500, atk: 230, ap: 230, armor: 36, mr: 36, mana: 40, range: 1, attackTicks: 13, honorary: { trait: NE }, skill: 'kerisslash', shop: false, freeSlot: true, starStats: { hp: [3500, 6300, 43400], atk: [230, 345, 735], ap: [230, 345, 735], mana: [40, 40, 20] } },
  // Nyi Roro Kidul, Queen of the Southern Sea.
  { id: 'roro', name: 'Roro', tier: 5, traits: [MA], hp: 3300, atk: 170, ap: 170, armor: 24, mr: 24, mana: 50, range: 4, attackTicks: 13, attackType: 'magic', honorary: { trait: NE }, skill: 'southerntide', shop: false, freeSlot: true, starStats: { hp: [3300, 5940, 40920], atk: [170, 255, 545], ap: [170, 255, 545], mana: [50, 50, 20] } },
  // Gadjah Mada, Mahapatih of Majapahit.
  // Season 8's Gadjah Mada: the same hero with a different skill (season 7's keeps Sumpah Palapa).
  { id: 'gadjahmada8', name: 'Gadjah Mada', tier: 5, traits: [DF], seasons: [8], hp: 4400, atk: 200, ap: 200, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, attackType: 'magic', honorary: { trait: NE }, skill: 'majapahitwave', shop: false, freeSlot: true, starStats: { hp: [4400, 7920, 54560], atk: [200, 300, 640], ap: [200, 300, 640], mana: [60, 60, 20] } },
  { id: 'gadjahmada', name: 'Gadjah Mada', tier: 5, traits: [DF], hp: 4400, atk: 200, ap: 200, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 15, honorary: { trait: NE }, skill: 'sumpahpalapa', shop: false, freeSlot: true, starStats: { hp: [4400, 7920, 54560], atk: [200, 300, 640], ap: [200, 300, 640], mana: [60, 60, 20] } },
  // Dropped by Vex's Myth Made Flesh inside a fight; its hp and attack come from Vex.
  { id: 'mythbeast', name: 'Myth Beast', tier: 4, traits: [], hp: 1, atk: 0, ap: 0, armor: 45, mr: 45, mana: 70, range: 1, attackTicks: 9, skill: 'beastmaul', shop: false, summon: true },
  // Summoned by Melina's Spirit Archers inside a fight; its hp and damage come from Melina.
  { id: 'spiritarcher', name: 'Spirit Archer', tier: 5, traits: [], hp: 1, atk: 0, ap: 0, armor: 30, mr: 30, mana: 100, range: 5, attackTicks: 10, shop: false, summon: true },
  // Monsters (see monsters.ts): only met in monster rounds.
  { id: 'mistwolf', name: 'Mist Wolf', tier: 1, traits: [], hp: 800, atk: 70, ap: 40, armor: 30, mr: 30, mana: 100, range: 1, attackTicks: 8, shop: false, monster: true },
  { id: 'stonegolem', name: 'Stone Golem', tier: 3, traits: [], hp: 1600, atk: 90, ap: 50, armor: 90, mr: 50, mana: 120, range: 1, attackTicks: 12, shop: false, monster: true },
  { id: 'elderdrake', name: 'Elder Drake', tier: 5, traits: [], hp: 3000, atk: 120, ap: 130, armor: 70, mr: 70, mana: 100, range: 2, attackTicks: 10, attackType: 'magic', shop: false, monster: true },
  // Lukas's Sacred Beast (see beast.ts): a 3-gold hero's stats, never in the shop, grows by eating heroes.
  { id: 'divinebeast', name: 'Sacred Beast', tier: 3, traits: [], hp: 2575, atk: 140, ap: 140, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, skill: 'beastmaul', shop: false, freeSlot: true, piece: true, starStats: { hp: [2575, 4635, 8760], atk: [140, 210, 280], ap: [140, 210, 280] } },
  // The only 7-gold unit: in a player's shop (rolled with the 5-golds) once Spectre unlocks it for them.
  { id: 'bossalpha', name: 'Boss Alpha', tier: 7, traits: [SP], seasons: [7, 8], hp: 6500, atk: 370, ap: 370, armor: 36, mr: 36, mana: 50, range: 1, attackTicks: 10, skill: 'spectralcataclysm', locked: true, shopTier: 5, mergeSize: 4, starStats: { hp: [6500, 11700, 80000], atk: [370, 555, 1180], ap: [370, 555, 1180], mana: [50, 50, 20] } },
];

// Johnson's Johnnie: a 3-gold hero with one faction and one role, any pair; free to buy (worth nothing sold).
// One def per pair, all sharing the same stats and skill. Kept out of UNITS: they're nobody's until
// Johnson's pick, and they'd flood every hero list.
// Not every trait: Mistbender, Mooneater, Storyweaver, Phasewarper and Scavenger are left out.
const FACTIONS = [astral, cultOfFire, dragonAltar, gustiwana, necromancer, skybringer, spectre].map((t) => t.id);
const ROLES = [dauntless, deadeye, defender, fighter, hunter, mage, stargazer, weaponMaster].map((t) => t.id);
export const JOHNNIE_FACTIONS = FACTIONS;
export const JOHNNIE_ROLES = ROLES;
export const johnnieId = (faction: string, role: string) => `johnnie-${faction}-${role}`;
const JOHNNIE: Omit<UnitDef, 'id' | 'traits'> = {
  name: 'Johnnie', tier: 3, price: 0, johnnie: true, shop: false,
  hp: 2575, atk: 140, ap: 140, armor: 36, mr: 36, mana: 60, range: 1, attackTicks: 13, skill: 'partycrasher',
  starStats: { hp: [2575, 4635, 8760], atk: [140, 210, 280], ap: [140, 210, 280] },
};
// Attack speed follows the role, as for every hero (see the note above UNITS); 13 ticks otherwise.
const ROLE_TICKS: Record<string, number> = { [DF]: 15, [DN]: 15, [DE]: 12 };
export const JOHNNIES: UnitDef[] = FACTIONS.flatMap((f) =>
  ROLES.map((r) => ({ ...JOHNNIE, id: johnnieId(f, r), traits: [f, r], attackTicks: ROLE_TICKS[r] ?? JOHNNIE.attackTicks })),
);

// Turret of Guardians (a gold power card): a unit with one faction and one role (any pair, as Johnnie's) and a
// 4-gold hero's stats. Never walks and can't be moved by enemies; shoots across the board. Takes no board slot and
// can't be sold. Stars up with time (see turrets in powerCards), never by copies. Kept out of UNITS, like the Johnnies.
export const turretId = (faction: string, role: string) => `turret-${faction}-${role}`;
const TURRET: Omit<UnitDef, 'id' | 'traits'> = {
  name: 'Turret', tier: 4, price: 0, turret: true, rooted: true, freeSlot: true, shop: false,
  hp: 3100, atk: 145, ap: 145, armor: 24, mr: 24, mana: 60, range: 12, attackTicks: 13,
  starStats: { hp: [3100, 5580, 13795], atk: [145, 220, 325], ap: [145, 220, 325] },
};
const MAGIC_ROLES = new Set([mage.id, stargazer.id]);
export const TURRETS: UnitDef[] = FACTIONS.flatMap((f) =>
  ROLES.map((r) => ({ ...TURRET, id: turretId(f, r), traits: [f, r], attackTicks: ROLE_TICKS[r] ?? TURRET.attackTicks, ...(MAGIC_ROLES.has(r) && { attackType: 'magic' as const }) })),
);

export const UNIT_BY_ID: Record<string, UnitDef> = Object.fromEntries([...UNITS, ...JOHNNIES, ...TURRETS].map((u) => [u.id, u]));

// Gold to buy a unit, and what one copy sells for.
export const unitPrice = (defId: string) => UNIT_BY_ID[defId].price ?? UNIT_BY_ID[defId].tier;
