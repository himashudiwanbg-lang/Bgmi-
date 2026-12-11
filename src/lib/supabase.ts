import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Environment variable lookup with localStorage override support for interactive testing
export function getSupabaseCredentials() {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

  let storedUrl = '';
  let storedKey = '';

  if (typeof window !== 'undefined') {
    storedUrl = (localStorage.getItem('gamingstore_supabase_url') || '').trim();
    storedKey = (localStorage.getItem('gamingstore_supabase_anon_key') || '').trim();
  }

  const url = storedUrl || envUrl || '';
  const anonKey = storedKey || envKey || '';

  const isValidUrl = Boolean(
    url &&
    (url.startsWith('https://') || url.startsWith('http://')) &&
    !url.includes('your-project-id')
  );

  const isValidKey = Boolean(
    anonKey &&
    anonKey.length > 20 &&
    !anonKey.includes('your-public-anon-key')
  );

  return {
    url,
    anonKey,
    isConfigured: isValidUrl && isValidKey,
    source: storedUrl ? 'localStorage' : envUrl ? '.env' : 'unconfigured',
  };
}

let supabaseInstance: SupabaseClient | null = null;
let lastUsedConfig = '';

export function getSupabase(): SupabaseClient | null {
  const creds = getSupabaseCredentials();

  if (!creds.isConfigured) {
    return null;
  }

  const configSignature = `${creds.url}_${creds.anonKey}`;
  if (supabaseInstance && lastUsedConfig === configSignature) {
    return supabaseInstance;
  }

  supabaseInstance = createClient(creds.url, creds.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'gamingstore-supabase-auth',
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });

  lastUsedConfig = configSignature;
  return supabaseInstance;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseCredentials().isConfigured;
}

export function saveManualSupabaseCredentials(url: string, anonKey: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('gamingstore_supabase_url', url.trim());
    localStorage.setItem('gamingstore_supabase_anon_key', anonKey.trim());
    supabaseInstance = null; // force re-creation
  }
}

export function clearManualSupabaseCredentials() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('gamingstore_supabase_url');
    localStorage.removeItem('gamingstore_supabase_anon_key');
    supabaseInstance = null;
  }
}
