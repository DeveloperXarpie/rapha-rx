/**
 * DEV-only: every game's sounds on one page, to judge by ear. Not reachable in a production
 * build - App.tsx gates the route on import.meta.env.DEV.
 */
import { useEffect, useState } from 'react';
import { FISH_SOUNDS } from '../../games/executive/ClearTheWay/sound';
import { TIFFIN_SOUNDS } from '../../games/executive/ServeTheGuests/sound';
import { SPOT_SOUNDS } from '../../games/attention/SpotFocus/sound';
import { MARKET_SOUNDS } from '../../games/memory/MarketMemory/sound';
import { STATION_SOUNDS } from '../../games/memory/TrainYard/sound';
import { createGameSound, type SoundSpec } from '../../lib/audio/gameSound';
import { UI_SOUNDS } from '../../lib/audio/uiSound';

type AnySpec = SoundSpec<string, string>;
const GAMES: Record<string, AnySpec> = {
  'Shopping List': MARKET_SOUNDS as AnySpec,
  'Station Master': STATION_SOUNDS as AnySpec,
  'Spot Focus': SPOT_SOUNDS as AnySpec,
  'Tiffin Time': TIFFIN_SOUNDS as AnySpec,
  'Free Me': FISH_SOUNDS as AnySpec,
  Buttons: UI_SOUNDS as AnySpec,
};

function GameCues({ spec }: { spec: AnySpec }) {
  const [sound] = useState(() => createGameSound(spec));
  const [count, setCount] = useState<Record<string, number>>({});
  useEffect(() => {
    sound.start();
    return () => sound.stop();
  }, [sound]);

  function play(cue: string) {
    // Climbing cues climb with each press.
    const n = (count[cue] ?? 0) + 1;
    setCount({ ...count, [cue]: n });
    sound.play(cue, { n });
  }

  const button = 'm-1 min-h-[56px] rounded-xl bg-white px-4 text-body font-bold text-black';
  return (
    <div className="p-2">
      {Object.keys(spec.cues).map((cue) => (
        <button key={cue} type="button" className={button} onClick={() => play(cue)}>{cue}</button>
      ))}
      {Object.keys(spec.loops ?? {}).map((loop) => (
        <button
          key={loop}
          type="button"
          className={button}
          onPointerDown={() => sound.loop(loop, 1)}
          onPointerUp={() => sound.loop(loop, 0)}
          onPointerLeave={() => sound.loop(loop, 0)}
        >
          {loop} (hold)
        </button>
      ))}
    </div>
  );
}

export default function SoundGallery() {
  const [game, setGame] = useState(Object.keys(GAMES)[0]);
  return (
    <div className="h-full overflow-auto bg-slate-700 p-3">
      {Object.keys(GAMES).map((g) => (
        <button
          key={g}
          type="button"
          className={`m-1 min-h-[48px] rounded-xl px-3 font-bold ${g === game ? 'bg-yellow-300 text-black' : 'bg-slate-500 text-white'}`}
          onClick={() => setGame(g)}
        >
          {g}
        </button>
      ))}
      <GameCues key={game} spec={GAMES[game]} />
    </div>
  );
}
