import { CANVAS_H, CANVAS_W, JUNCTION, TRAIN_WAIT, svgPath, trackPath, type StationSlot } from './geometry';

/**
 * The track fan, drawn in code in the sheet's style (orange sleepers, silver rails),
 * because the background has none and the fan changes with the station count
 * (spec 5.2). One stem from the bottom edge to the junction, one branch per station.
 * Drawn as one layer under every station: back-row branches run through the front row
 * by design, and the front stations sit over them.
 *
 * The rails are one stroke with its middle masked out, so they follow every bend.
 */
interface TracksProps {
  slots: readonly StationSlot[];
  /** The station whose route glows while a train runs to it, or null. */
  lit: number | null;
}

const SLEEPER_W = 86;
const RAIL_OUTER = 64;
const RAIL_INNER = 46;

const STEM = [{ x: TRAIN_WAIT.x, y: CANVAS_H + 20 }, JUNCTION];

function Track({ d, id }: { d: string; id: string }) {
  return (
    <g>
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={CANVAS_W} height={CANVAS_H + 40}>
        <path d={d} stroke="#fff" strokeWidth={RAIL_OUTER} fill="none" strokeLinejoin="round" />
        <path d={d} stroke="#000" strokeWidth={RAIL_INNER} fill="none" strokeLinejoin="round" />
      </mask>
      <path d={d} stroke="#7A3D12" strokeWidth={SLEEPER_W} strokeDasharray="20 13" fill="none" />
      <path d={d} stroke="#D9772B" strokeWidth={SLEEPER_W - 8} strokeDasharray="16 17" strokeDashoffset={-2} fill="none" />
      <path d={d} stroke="#8D949E" strokeWidth={RAIL_OUTER} fill="none" strokeLinejoin="round" mask={`url(#${id})`} />
      <path d={d} stroke="#EEF1F5" strokeWidth={RAIL_OUTER - 6} fill="none" strokeLinejoin="round" mask={`url(#${id})`} style={{ opacity: 0.9 }} />
    </g>
  );
}

export default function Tracks({ slots, lit }: TracksProps) {
  const branches = slots.map((s) => svgPath(trackPath(s)));
  const stem = svgPath(STEM);
  return (
    <svg
      width={CANVAS_W}
      height={CANVAS_H}
      viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
      aria-hidden
      style={{ position: 'absolute', left: 0, top: 0, zIndex: 1, pointerEvents: 'none', overflow: 'visible' }}
    >
      {lit !== null && (
        <path
          d={`${stem} ${branches[lit]}`}
          stroke="#FFE45C" strokeWidth={120} strokeOpacity={0.55} fill="none"
          strokeLinejoin="round" strokeLinecap="round" style={{ filter: 'blur(8px)' }}
        />
      )}
      {branches.map((d, i) => <Track key={i} d={d} id={`sm-rail-${i}`} />)}
      <Track d={stem} id="sm-rail-stem" />
    </svg>
  );
}
