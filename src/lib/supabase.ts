import { createClient, SupabaseClient } from '@supabase/supabase-js';

let lastConnectionError: string | null = null;

/**
 * Normalize common Supabase URL mistakes:
 * - Strips trailing slashes and accidental paths like /rest/v1 or /auth/v1
 * - Converts pasted Supabase Dashboard URLs (https://supabase.com/dashboard/project/<ref>)
 *   into the actual API URL (https://<ref>.supabase.co)
 */
export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';

  // Auto-convert Supabase Dashboard URL -> Project API URL
  const dashboardMatch = trimmed.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashboardMatch && dashboardMatch[1]) {
    return `https://${dashboardMatch[1].toLowerCase()}.supabase.co`;
  }

  // If user pasted just the project ref (e.g. abcdefghijklmnop.supabase.co) without protocol
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export function isServiceRoleJwt(key: string): boolean {
  try {
    const parts = key.trim().split('.');
    if (parts.length !== 3) return false;
    const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(payloadJson);
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}

export function setSupabaseConnectionError(message: string | null) {
  lastConnectionError = message;
}

export function getSupabaseConnectionError(): string | null {
  return lastConnectionError;
}

// Environment variable lookup with localStorage override support for interactive testing
export function getSupabaseCredentials() {
  const envUrlRaw = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  let storedUrlRaw = '';
  let storedKey = '';

  if (typeof window !== 'undefined') {
    storedUrlRaw = (localStorage.getItem('gamingstore_supabase_url') || '').trim();
    storedKey = (localStorage.getItem('gamingstore_supabase_anon_key') || '').trim();
  }

  const rawUrl = storedUrlRaw || envUrlRaw;
  const url = normalizeSupabaseUrl(rawUrl);
  const anonKey = storedKey || envKey;

  const isPlaceholderUrl =
    !url ||
    url.includes('your-project') ||
    url.includes('example.com') ||
    url.includes('placeholder');

  const isValidUrl = Boolean(url && !isPlaceholderUrl);

  const isPlaceholderKey =
    !anonKey ||
    anonKey.length <= 20 ||
    anonKey.includes('your-public-anon-key') ||
    anonKey.includes('placeholder');

  const isValidKey = Boolean(!isPlaceholderKey && !isServiceRoleJwt(anonKey));

  return {
    url,
    anonKey,
    isConfigured: isValidUrl && isValidKey,
    source: storedUrlRaw ? 'localStorage' : envUrlRaw ? '.env' : 'unconfigured',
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

/**
 * Live reachability test before saving credentials so malformed URLs,
 * paused projects, or wrong keys never trigger silent "Failed to fetch" loops.
 */
export async function testSupabaseConnection(
  rawUrl: string,
  rawKey: string
): Promise<{ ok: boolean; normalizedUrl: string; message: string }> {
  const normalizedUrl = normalizeSupabaseUrl(rawUrl);
  const anonKey = (rawKey || '').trim();

  if (
    !normalizedUrl ||
    normalizedUrl.includes('your-project') ||
    normalizedUrl.includes('example.com')
  ) {
    return {
      ok: false,
      normalizedUrl,
      message: 'Please enter a valid Supabase Project URL (e.g. https://xxxx.supabase.co).',
    };
  }

  if (anonKey.length < 20 || anonKey.includes('your-public-anon-key')) {
    return {
      ok: false,
      normalizedUrl,
      message: 'Please enter a valid Supabase public anon key (or publishable key).',
    };
  }

  if (isServiceRoleJwt(anonKey)) {
    return {
      ok: false,
      normalizedUrl,
      message: 'Do not use the secret service_role key in the browser. Paste the public anon key instead.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${normalizedUrl}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        normalizedUrl,
        message: 'Supabase rejected this API key. Please check your public anon key in Project Settings -> API.',
      };
    }

    setSupabaseConnectionError(null);
    return {
      ok: true,
      normalizedUrl,
      message: 'Connected to live Supabase project successfully!',
    };
  } catch {
    return {
      ok: false,
      normalizedUrl,
      message:
        'Could not reach Supabase (Failed to fetch). Check that the Project URL is correct and your Supabase project is active (not paused).',
    };
  }
}

export function saveManualSupabaseCredentials(url: string, anonKey: string) {
  if (typeof window !== 'undefined') {
    const normalized = normalizeSupabaseUrl(url) || url.trim();
    localStorage.setItem('gamingstore_supabase_url', normalized);
    localStorage.setItem('gamingstore_supabase_anon_key', anonKey.trim());
    supabaseInstance = null; // force re-creation
    lastUsedConfig = '';
    lastConnectionError = null;
  }
}

export function clearManualSupabaseCredentials() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('gamingstore_supabase_url');
    localStorage.removeItem('gamingstore_supabase_anon_key');
    supabaseInstance = null;
    lastUsedConfig = '';
    lastConnectionError = null;
  }
}
