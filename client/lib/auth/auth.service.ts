import { api } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiResponse } from "@/lib/api/response";
import { useAuthStore } from "./auth.store";
import { LoginDto, SignupDto, AuthResponse, UserProfile } from "./auth.types";

export const authService = {
  async login(data: LoginDto): Promise<AuthResponse> {
    const response = await api.post<ApiResponse<AuthResponse>>(API_ENDPOINTS.auth.login, data);
    const { accessToken, ...profile } = response.data.data;

    if (!accessToken) {
      throw new Error("Login response did not include an access token");
    }

    // Store the full profile including permissions, roles, and branches
    useAuthStore.getState().setAuth(profile, accessToken);

    return response.data.data;
  },

  async signup(data: SignupDto): Promise<AuthResponse> {
    const response = await api.post<ApiResponse<AuthResponse>>(API_ENDPOINTS.auth.signup, data);
    const { accessToken, ...profile } = response.data.data;

    // No token means the account still needs email confirmation
    if (accessToken) {
      useAuthStore.getState().setAuth(profile, accessToken);
    }

    return response.data.data;
  },

  async getMe(): Promise<UserProfile> {
    const response = await api.get<ApiResponse<UserProfile>>(API_ENDPOINTS.auth.me);
    const currentToken = useAuthStore.getState().token;
    if (currentToken) {
      useAuthStore.getState().setAuth(response.data.data, currentToken);
    }
    return response.data.data;
  },
};
