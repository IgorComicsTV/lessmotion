import {describe, expect, it} from 'vitest';
import {durationSecondsToMinutes, minutesToDurationSeconds} from '../src/lib/length';

describe('length helpers', () => {
  it('converts selected minutes to saved duration seconds', () => {
    expect(minutesToDurationSeconds(40)).toBe(2400);
    expect(minutesToDurationSeconds(1.4)).toBe(60);
  });

  it('converts saved duration seconds back to dashboard minutes', () => {
    expect(durationSecondsToMinutes(2400)).toBe(40);
    expect(durationSecondsToMinutes(89)).toBe(1);
  });
});
