import axios, { type InternalAxiosRequestConfig } from "axios";

import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/auth/auth.store";
import { renewSession } from "@/lib/auth/renew-session";

/** They work without a session, so a 401 is about what was typed */
const PUBLIC_URLS: string[] = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.invites.check,
  API_ENDPOINTS.invites.accept,
];

type RequestConfig = InternalAxiosRequestConfig & {
  usedToken?: string | null;
  isRetry?: boolean;
};

export const api = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL}/api`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config: RequestConfig) => {
  const { token } = useAuthStore.getState();
  config.usedToken = token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config: RequestConfig | undefined = error.config;
    if (
      error.response?.status !== 401 ||
      !config ||
      PUBLIC_URLS.includes(config.url ?? "")
    ) {
      return Promise.reject(error);
    }

    // The server checks the session before anything else, so nothing was saved
    // yet and it is safe to send the same request again
    const token = config.isRetry
      ? null
      : await renewSession(config.usedToken ?? null);
    if (token) {
      config.isRetry = true;
      return api(config);
    }

    useAuthStore.getState().logout();
    window.location.href = "/login";
    return Promise.reject(error);
  }
);
