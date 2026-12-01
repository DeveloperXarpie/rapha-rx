/**
 * Recorded clips, in `public/audio`. Each has a synthesised stand-in in its game's sounds, so
 * a clip that is missing, slow or undecodable costs realism and nothing else. Sources and
 * licences: `public/audio/CREDITS.md`.
 */
export const SAMPLES = {
  'train-whistle': '/audio/train-whistle.mp3',
  'train-run': '/audio/train-run.mp3',
  'stone-scrape': '/audio/stone-scrape.mp3',
} as const;

export type SampleId = keyof typeof SAMPLES;
export type SampleSet = Partial<Record<SampleId, AudioBuffer>>;

const bytes = new Map<SampleId, Promise<ArrayBuffer>>();

function fetchClip(id: SampleId): Promise<ArrayBuffer> {
  const known = bytes.get(id);
  if (known) return known;
  const p = fetch(SAMPLES[id]).then((r) => {
    if (!r.ok) throw new Error(`${SAMPLES[id]}: ${r.status}`);
    return r.arrayBuffer();
  });
  bytes.set(id, p);
  // A failure is not remembered: the next round asks again.
  p.catch(() => bytes.delete(id));
  return p;
}

/** Decodes the clips a game uses into `into`, as each arrives. */
export function loadSamples(
  ctx: BaseAudioContext, ids: readonly SampleId[], into: SampleSet, loaded: (id: SampleId) => void,
): void {
  for (const id of ids) {
    fetchClip(id)
      // Decoding takes the buffer over, and the bytes are kept for the next round.
      .then((b) => ctx.decodeAudioData(b.slice(0)))
      .then((decoded) => {
        into[id] = decoded;
        loaded(id);
      })
      .catch(() => undefined);
  }
}

/** Plays a clip once. False when it has not loaded, for the caller's stand-in. */
export function playClip(
  ctx: BaseAudioContext, dest: AudioNode, set: SampleSet, id: SampleId, at: number, level: number, rate = 1,
): boolean {
  const buffer = set[id];
  if (!buffer) return false;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  s.buffer = buffer;
  s.playbackRate.value = rate;
  g.gain.value = level;
  s.connect(g);
  g.connect(dest);
  s.start(at);
  return true;
}
