import { describe, expect, it } from 'vitest';

import { firstLine, relativeTime, truncate } from './format';

describe('relativeTime', () => {
  const now = 1_000_000_000_000;

  it('returns "just now" for very recent timestamps', () => {
    expect(relativeTime(now - 1_000, now)).toBe('just now');
  });

  it('formats minutes with correct pluralization', () => {
    expect(relativeTime(now - 60_000, now)).toBe('1 minute ago');
    expect(relativeTime(now - 180_000, now)).toBe('3 minutes ago');
  });

  it('formats hours and days', () => {
    expect(relativeTime(now - 3_600_000, now)).toBe('1 hour ago');
    expect(relativeTime(now - 172_800_000, now)).toBe('2 days ago');
  });

  it('handles future timestamps gracefully', () => {
    expect(relativeTime(now + 10_000, now)).toBe('in the future');
  });
});

describe('truncate', () => {
  it('leaves short strings untouched', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('truncates and appends an ellipsis', () => {
    expect(truncate('hello world', 5)).toBe('hell…');
  });
});

describe('firstLine', () => {
  it('returns the summary line of a commit message', () => {
    expect(firstLine('feat: add thing\n\nbody text')).toBe('feat: add thing');
  });

  it('returns the whole string when single-line', () => {
    expect(firstLine('single line')).toBe('single line');
  });
});
