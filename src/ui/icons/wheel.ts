// Hand-drawn icons for the wheel's rules (64x64), in the power card icons' style: flat shapes, dark outline.
import type { WheelRule } from '../../game/types';
import { burst, svg } from './commanders';

const star = (x: number, y: number, r: number, fill = '#ffd23f') => `<polygon points="${burst(x, y, 5, r, r * 0.45)}" fill="${fill}"/>`;
const coin = (y: number) =>
  `<ellipse cx="32" cy="${y + 7}" rx="18" ry="6" fill="#c99a10"/><rect x="14" y="${y}" width="36" height="7" fill="#e0b020"/><ellipse cx="32" cy="${y}" rx="18" ry="6" fill="#ffd23f"/>`;
// A medal on blue ribbons, with `pips` white dots on it (I or II).
const medal = (pips: number) =>
  `<path d="M18 36l-7 22 9-3 5 7 6-22zM46 36l7 22-9-3-5 7-6-22z" fill="#3a84d6"/>` +
  `<circle cx="32" cy="26" r="20" fill="#ffd23f"/><circle cx="32" cy="26" r="14" fill="#e0a020"/>` +
  (pips === 1 ? `<rect x="29" y="16" width="6" height="20" rx="2" fill="#ffffff"/>` : `<rect x="23" y="16" width="6" height="20" rx="2" fill="#ffffff"/><rect x="35" y="16" width="6" height="20" rx="2" fill="#ffffff"/>`);

export const WHEEL_SVGS: Record<WheelRule, string> = {
  // All Gold: a gold card with three stars.
  gold: svg(`<rect x="12" y="6" width="40" height="52" rx="6" fill="#e0a020"/><rect x="17" y="11" width="30" height="42" rx="4" fill="#ffd23f"/>` + star(32, 20, 7, '#c06a10') + star(23, 38, 6, '#c06a10') + star(41, 38, 6, '#c06a10')),
  // Economy: a stack of coins.
  economic: svg(coin(44) + coin(32) + coin(20) + `<path d="M26 18h12M32 15v6" stroke="#c99a10" stroke-width="2.4"/>`),
  // Commander: a crown.
  commander: svg(
    `<path d="M8 22l12 12 12-20 12 20 12-12-4 28H12z" fill="#ffd23f"/><rect x="12" y="48" width="40" height="8" rx="2" fill="#e0a020"/>` +
      `<circle cx="8" cy="20" r="4" fill="#e0394c"/><circle cx="32" cy="12" r="4" fill="#e0394c"/><circle cx="56" cy="20" r="4" fill="#e0394c"/><circle cx="32" cy="38" r="4" fill="#3cb8ff"/>`,
  ),
  blessing1: svg(medal(1)),
  blessing2: svg(medal(2)),
  // Hero Gift: a wrapped present.
  hero: svg(
    `<rect x="8" y="26" width="48" height="32" rx="3" fill="#e0394c"/><rect x="5" y="18" width="54" height="11" rx="2" fill="#ff5a6a"/>` +
      `<rect x="28" y="18" width="8" height="40" fill="#ffd23f"/><path d="M32 18C24 4 10 8 18 18zM32 18C40 4 54 8 46 18z" fill="#ffd23f"/>`,
  ),
  // Early Cards: a clock running fast, with speed lines.
  early: svg(
    `<path d="M4 22h10M2 32h10M4 42h10" stroke="#bfe8ff" stroke-width="3"/><circle cx="38" cy="32" r="22" fill="#e8f0f8"/><circle cx="38" cy="32" r="17" fill="#ffffff"/>` +
      `<path d="M38 32V18M38 32l9 6" stroke="#2a3a4a" stroke-width="3.5"/><circle cx="38" cy="32" r="2.5" fill="#e0394c"/><rect x="34" y="4" width="8" height="6" rx="1" fill="#e0a020"/>`,
  ),
};
