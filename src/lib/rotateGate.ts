/** When `.rotate-gate` covers the app (styles/index.css; a test keeps the two in step). */
export const ROTATE_GATE_QUERY = '(orientation: landscape) and (pointer: coarse)';

export function subscribeRotateGate(onChange: () => void): () => void {
  const mq = window.matchMedia(ROTATE_GATE_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

export const rotateGateShown = () => window.matchMedia(ROTATE_GATE_QUERY).matches;
