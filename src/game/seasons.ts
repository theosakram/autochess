// Seasons: each hero and synergy belongs to one or more. A match is played in one season: only that season's heroes
// are in its pool, so heroes (and through them, synergies) from another season never show up.
import type { TraitDef } from './traits/types';
import type { UnitDef } from './types';

export const SEASONS = [7, 8] as const;
export type Season = (typeof SEASONS)[number];
// The season every match is played in for now.
export const CURRENT_SEASON: Season = 7;

// A hero without `seasons` is season 7's (every hero made before season 8).
export const unitSeasons = (u: Pick<UnitDef, 'seasons'>): readonly Season[] => u.seasons ?? [7];
// A synergy without `seasons`: a faction is season 7's; a role is in every season.
export const traitSeasons = (t: Pick<TraitDef, 'seasons' | 'kind'>): readonly Season[] => t.seasons ?? (t.kind === 'role' ? SEASONS : [7]);

export const unitInSeason = (u: Pick<UnitDef, 'seasons'>, season: Season) => unitSeasons(u).includes(season);
export const traitInSeason = (t: Pick<TraitDef, 'seasons' | 'kind'>, season: Season) => traitSeasons(t).includes(season);
// The season a match is played in.
export const seasonOf = (state: { season?: Season }): Season => state.season ?? CURRENT_SEASON;
