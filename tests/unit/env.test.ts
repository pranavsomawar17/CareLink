import { afterEach, describe, expect, it } from 'vitest';
import { isSupabaseConfigured } from '@/lib/env';

describe('isSupabaseConfigured', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    if (originalUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    }

    if (originalKey === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
    }
  });

  it('returns false when URL is a placeholder or invalid URL', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'your_supabase_url';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'some-key';
    expect(isSupabaseConfigured()).toBe(false);
  });

  it('returns false when key is the example placeholder', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'your_supabase_anon_key';
    expect(isSupabaseConfigured()).toBe(false);
  });

  it('returns true when both URL and anon key are valid', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';
    expect(isSupabaseConfigured()).toBe(true);
  });
});
