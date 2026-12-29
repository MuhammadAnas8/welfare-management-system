import axios from "axios";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/auth/auth.store";

const AUTH_ATTEMPT_URLS: string[] = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.signup,
];

export const api = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL}/api`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor for Authorization header
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // A 401 from login/signup means bad credentials, not an expired session,
    // so let the form show the error instead of reloading the page.
    const isAuthAttempt = AUTH_ATTEMPT_URLS.includes(error.config?.url ?? "");

    if (error.response?.status === 401 && !isAuthAttempt) {
      console.error("Unauthorized - Logging out");
      useAuthStore.getState().logout();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);
