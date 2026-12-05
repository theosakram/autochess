// Riders and mounts (Frost Rider): a rider dropped on a mount climbs into its saddle. The pair stands on one
// cell, yet counts as 2 heroes (level cap, synergies); each keeps its own star, items and orb. In a fight the
// pair is one fighter on the mount's cell; both fall together.
//
// The board array holds CELLS visible cells, then CELLS saddles: board[saddle(c)] is the rider riding the mount on
// cell c. Saddle entries are ordinary board units (so counts, merges, items and synergies see them), but they
// have no place of their own: code that maps an index to a tile must use only indices below CELLS (or spotOf).
import { BOARD_COLS, BOARD_ROWS } from './config';
import type { Player, Unit } from './types';
import { UNIT_BY_ID } from './units';

export const CELLS = BOARD_COLS * BOARD_ROWS;
export const saddle = (cell: number) => CELLS + cell;
// The tile a board index stands on: a saddle's is its mount's.
export const spotOf = (i: number) => (i >= CELLS ? i - CELLS : i);
// The first empty visible cell, or -1 (never a saddle).
export const freeCell = (board: (Unit | null)[]) => board.slice(0, CELLS).indexOf(null);

const ride = (u: Unit | null | undefined) => (u ? UNIT_BY_ID[u.defId]?.ride : undefined);
export const isMount = (u: Unit | null | undefined) => ride(u) === 'mount';
export const isRider = (u: Unit | null | undefined) => ride(u) === 'rider';

// The index of the rider riding the mount on `cell`, or -1.
export function riderCell(board: (Unit | null)[], cell: number): number {
  return cell < CELLS && isMount(board[cell]) && board[saddle(cell)] ? saddle(cell) : -1;
}

// The cell of the mount the rider at index `i` (a saddle) rides, or -1.
export const mountCell = (board: (Unit | null)[], i: number) => (i >= CELLS && board[i] && isMount(board[i - CELLS]) ? i - CELLS : -1);

// Both indices of the pair `i` belongs to ([mount, rider]), or null if it's in none.
export function pairAt(board: (Unit | null)[], i: number): [number, number] | null {
  const r = riderCell(board, i);
  if (r >= 0) return [i, r];
  const m = mountCell(board, i);
  return m >= 0 ? [m, i] : null;
}

// Whether the unit with this uid is in a pair.
export const paired = (board: (Unit | null)[], uid: number) => {
  const i = board.findIndex((u) => u?.uid === uid);
  return i >= 0 && pairAt(board, i) !== null;
};

// A rider left in a saddle with no mount under it (the mount merged away, traded off, ...) steps off: to the
// bench, else a free cell. With no room anywhere it waits in the saddle, unseen and
// out of fights, until there's room (shortcut: rare; give it a proper home if it ever matters).
export function settleRiders(p: Player): void {
  for (let i = CELLS; i < p.board.length; i++) {
    const u = p.board[i];
    if (!u || isMount(p.board[i - CELLS])) continue;
    const bench = p.bench.indexOf(null);
    const cell = bench < 0 ? freeCell(p.board) : -1;
    if (bench >= 0) p.bench[bench] = u;
    else if (cell >= 0) p.board[cell] = u;
    else continue;
    p.board[i] = null;
  }
}
