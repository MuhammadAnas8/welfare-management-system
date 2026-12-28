import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import { useAuthStore } from "@/lib/auth/auth.store";
import type {
  AuthResponse,
  LoginDto,
  SignupDto,
  UserProfile,
} from "@/lib/auth/auth.types";

export const authService = {
  async login(input: LoginDto): Promise<AuthResponse> {
    const result = await http.post<AuthResponse>(API_ENDPOINTS.auth.login, input);
    const { accessToken, ...profile } = result;

    if (!accessToken) {
      throw new Error("Login response did not include an access token");
    }

    useAuthStore.getState().setAuth(profile, accessToken);
    return result;
  },

  async signup(input: SignupDto): Promise<AuthResponse> {
    const result = await http.post<AuthResponse>(API_ENDPOINTS.auth.signup, input);
    const { accessToken, ...profile } = result;

    // No token means the account still needs email confirmation
    if (accessToken) {
      useAuthStore.getState().setAuth(profile, accessToken);
    }

    return result;
  },

  async getMe(): Promise<UserProfile> {
    const profile = await http.get<UserProfile>(API_ENDPOINTS.auth.me);

    // Skip if the user logged out while this was loading
    const { token, setAuth } = useAuthStore.getState();
    if (token) setAuth(profile, token);

    return profile;
  },
};
