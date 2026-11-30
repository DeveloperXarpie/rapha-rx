import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROTATE_GATE_QUERY } from '../rotateGate';

describe('the rotate gate', () => {
  it('pauses on the very query that shows it', () => {
    const css = readFileSync(join(process.cwd(), 'src/styles/index.css'), 'utf8');
    const shown = /@media ([^{]+?)\s*\{\s*\.rotate-gate \{/.exec(css);
    expect(shown?.[1]).toBe(ROTATE_GATE_QUERY);
  });
});
