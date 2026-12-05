import { glyphIcon } from './glyph';

// Agus's portrait, hand-drawn: a masked head with the mask's knot tails flying, eyes in a pale band.
const INK = '#1a1414';
const RIM = '#ffe0c0';
export const AGUS = glyphIcon(
  'M86 250A170 170 0 1 1 426 250A170 170 0 1 1 86 250Z' +
    'M404 196Q478 168 502 112Q478 206 420 244Z' +
    'M414 254Q488 262 508 218Q486 296 410 286Z',
  { ink: INK, rim: RIM, plate: '#b8442a' },
  `<path d="M116 202Q256 168 396 202L392 262Q256 234 120 262Z" fill="${RIM}"/>` +
    `<path d="M156 222L234 212L228 238Q190 244 160 234ZM356 222L278 212L284 238Q322 244 352 234Z" fill="${INK}"/>`,
);
