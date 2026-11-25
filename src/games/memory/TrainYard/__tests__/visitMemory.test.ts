import { describe, expect, it } from 'vitest';
import { previousColours, rememberColours } from '../visitMemory';

describe('visit memory', () => {
  it('returns the last round of the same visit only', () => {
    rememberColours('v1', ['red', 'blue', 'green']);
    expect(previousColours('v1')).toEqual(['red', 'blue', 'green']);
    expect(previousColours('v2')).toBeUndefined();
    expect(previousColours(undefined)).toBeUndefined();
  });

  it('keeps a copy, not the caller array', () => {
    const colours: ('red' | 'blue' | 'green')[] = ['red', 'blue', 'green'];
    rememberColours('v3', colours);
    colours[0] = 'green';
    expect(previousColours('v3')?.[0]).toBe('red');
  });

  it('ignores a round with no visit', () => {
    rememberColours('v4', ['cyan', 'pink', 'purple']);
    rememberColours(undefined, ['red', 'blue', 'green']);
    expect(previousColours('v4')).toEqual(['cyan', 'pink', 'purple']);
  });
});
