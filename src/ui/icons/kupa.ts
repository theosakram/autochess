import { glyphIcon } from './glyph';

// Kupa's portrait, hand-drawn: a wolf's head from the front, slate on ice blue, pale eyes, ears and muzzle.
const INK = '#25303c';
const RIM = '#eef8ff';
export const KUPA = glyphIcon(
  'M256 472L198 420L148 330L96 292L118 220L92 52L198 148Q256 126 314 148L420 52L394 220L416 292L364 330L314 420Z',
  { ink: INK, rim: RIM, plate: '#6fa8d0' },
  `<path d="M118 92L178 150L132 192ZM394 92L334 150L380 192ZM166 236L228 262L214 280L172 266ZM346 236L284 262L298 280L340 266Z` +
    `M204 336Q256 316 308 336L282 420L256 442L230 420Z" fill="${RIM}"/>` +
    `<path d="M228 348Q256 336 284 348L256 380Z" fill="${INK}"/>`,
);
