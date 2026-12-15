import { describe, expect, it } from 'vitest';
import {
  escapeLikePattern,
  roundApproximateCoord,
  sanitizeCsvCell,
  sanitizePostgrestSearch,
  slugify,
} from '@/lib/utils';

describe('Utility helpers', () => {
  it('slugifies organization names cleanly', () => {
    expect(slugify('Hope Community Kitchen & Pantry!')).toBe('hope-community-kitchen-pantry');
    expect(slugify('  North__Ward   Aid ')).toBe('north-ward-aid');
  });

  it('neutralizes CSV formula injection prefixes', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+12345')).toBe('"\'+12345"');
    expect(sanitizeCsvCell('-SUM(A1:A2)')).toBe('"\'-SUM(A1:A2)"');
    expect(sanitizeCsvCell('@evil')).toBe('"\'@evil"');
    expect(sanitizeCsvCell('Safe Value')).toBe('"Safe Value"');
  });

  it('rounds coordinates to 2 decimal places (~1.1 km) for household privacy', () => {
    expect(roundApproximateCoord(-1.292066)).toBe(-1.29);
    expect(roundApproximateCoord(36.821945)).toBe(36.82);
  });

  it('strips PostgREST filter syntax characters from search queries', () => {
    expect(sanitizePostgrestSearch('Amina,phone.eq.123()')).toBe('Amina phone.eq.123');
  });

  it('escapes SQL LIKE wildcards for safe partial ilike matching', () => {
    expect(escapeLikePattern('100%_test\\name')).toBe('100\\%\\_test\\\\name');
  });
});
