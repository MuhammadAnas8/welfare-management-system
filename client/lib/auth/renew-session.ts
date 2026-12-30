import axios from "axios";

import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ApiResponse } from "@/lib/api/response";

import { useAuthStore } from "./auth.store";
import type { AuthResponse } from "./auth.types";

let renewal: Promise<string | null> | null = null;

async function renew(usedToken: string | null): Promise<string | null> {
  // Another tab may have renewed it already
  await useAuthStore.persist.rehydrate();
  const { token, refreshToken } = useAuthStore.getState();
  if (token && token !== usedToken) return token;
  if (!refreshToken) return null;

  try {
    // Not through `api`, which would renew again when this is refused
    const { data } = await axios.post<ApiResponse<AuthResponse>>(
      `${process.env.NEXT_PUBLIC_API_URL}/api${API_ENDPOINTS.auth.refresh}`,
      { refresh_token: refreshToken }
    );
    // Skip if the user logged out while this was loading
    if (!useAuthStore.getState().token) return null;
    useAuthStore.getState().setSession(data.data);
    return data.data.accessToken;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401)
      return null;
    // No internet is not the end of the session
    throw error;
  }
}

/**
 * A refresh token works once, so two tabs must not use the same one. Browsers
 * only have locks on https.
 */
async function oneTabAtATime<T>(task: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return task();
  return await navigator.locks.request("vwms-renew-session", task);
}

/**
 * A new token for one that ran out, or null when the user must sign in again.
 * Requests that fail together wait for the same renewal.
 */
export function renewSession(usedToken: string | null) {
  renewal ??= oneTabAtATime(() => renew(usedToken)).finally(() => {
    renewal = null;
  });
  return renewal;
}
