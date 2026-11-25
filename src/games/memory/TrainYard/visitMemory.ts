/**
 * The last round's colour-to-position assignment, per visit, so the next round of the
 * same visit never repeats it (DIFFICULTY_RULES 3.2 curation rule). Module-level and keyed
 * by GameRouter's visit id, like MarketMemory/secondTrip.ts, because the board remounts
 * every round. A new visit starts fresh.
 */
import type { StationColour } from './round';

let last: { visitId: string; colours: StationColour[] } | null = null;

export function previousColours(visitId: string | undefined): StationColour[] | undefined {
  return visitId !== undefined && last?.visitId === visitId ? last.colours : undefined;
}

export function rememberColours(visitId: string | undefined, colours: readonly StationColour[]): void {
  if (visitId !== undefined) last = { visitId, colours: [...colours] };
}
