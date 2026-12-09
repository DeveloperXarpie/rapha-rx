import { useContext, useEffect } from 'react';
import { RoundOver } from '../lib/roundOver';

/** Rendered with a game's round-end card: while it is mounted the exit is off. */
export default function RoundOverMark() {
  const mark = useContext(RoundOver);
  useEffect(() => {
    mark(true);
    return () => mark(false);
  }, [mark]);
  return null;
}
