import { glyphIcon } from './glyph';

// Leomord's portrait, hand-drawn: a horned great helm, dark steel on frost blue, pale eye slits and breathing holes.
const RIM = '#cfe0ff';
const holes = [300, 336, 372].flatMap((y) => [186, 214, 284, 312].map((x) => `M${x} ${y}h14v14h-14z`)).join('');
export const LEOMORD = glyphIcon(
  'M136 120Q136 48 256 40Q376 48 376 120L384 360Q384 420 256 472Q128 420 128 360Z' +
    'M150 150Q66 128 52 30Q100 100 168 98Z' +
    'M344 98Q412 100 460 30Q446 128 362 150Z',
  { ink: '#0e1220', rim: RIM, plate: '#3d4a7a' },
  `<path d="M160 194H242V222H170ZM270 194H352L342 222H270ZM251 64h10v116h-10z${holes}" fill="${RIM}"/>`,
);
