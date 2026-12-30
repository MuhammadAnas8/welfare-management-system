import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config/app.config';

let serviceRoleClient: SupabaseClient | null = null;
let anonClient: SupabaseClient | null = null;

function createSupabaseClient(key: string): SupabaseClient {
  return createClient(config.supabase.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getSupabaseServiceRoleClient(): SupabaseClient {
  if (!serviceRoleClient) {
    serviceRoleClient = createSupabaseClient(
      config.supabase.serviceRoleKey,
    );
  }
  return serviceRoleClient;
}

/**
 * For signing in and renewing. A client remembers the last session and shares
 * one renewal between callers, so two people must never use the same one.
 */
export function createSupabaseSessionClient(): SupabaseClient {
  return createSupabaseClient(config.supabase.anonKey);
}

export function getSupabaseAnonClient(): SupabaseClient {
  if (!anonClient) {
    anonClient = createSupabaseClient(
      config.supabase.anonKey,
    );
  }
  return anonClient;
}