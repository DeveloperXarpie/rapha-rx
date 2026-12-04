/**
 * Shopping List rules that live only in its screen (the sim never changes the app; the
 * drift test holds these to the screen).
 */
export const SOURCE = 'src/games/memory/MarketMemory/index.tsx';
export const STYLES = 'src/games/memory/MarketMemory/styles.tsx';

// copy of index.tsx ARM_MS, HINT_MS, CARD_IN_S and styles.tsx BLIND_MS
export const ARM_MS = 40;
export const HINT_MS = 3000;
export const CARD_IN_S = 0.26;
export const BLIND_MS = 120;

/** The screen code this file copies, and its hashes (drift test). */
export const REGIONS = [
  { from: 'const [trip] = useState', to: 'const [round]', hash: 'd8a099d984e1' },
  { from: 'const handleReady = useCallback', to: '// ─── Interaction', hash: '8bf301756f8f' },
  { from: 'const handleCrateTap = useCallback', to: 'const handleSubmit', hash: '40e19abf7f02' },
  { from: 'const commit = useCallback', to: '// ─── Presentation', hash: 'd3c3ac8f2bf5' },
] as const;

/** Board time from READY to the shelf: cover, the walk (retentionMs), the reveal. */
export const walkMs = (retentionMs: number): number => BLIND_MS + ARM_MS + retentionMs + BLIND_MS;

// copy of handleCrateTap: a picked crate unpicks; a full cart refuses
export function tapCrate(picked: readonly string[], id: string, listLength: number): string[] {
  if (picked.includes(id)) return picked.filter((x) => x !== id);
  if (picked.length >= listLength) return [...picked];
  return [...picked, id];
}
