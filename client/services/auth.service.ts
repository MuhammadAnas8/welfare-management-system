import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import { useAuthStore } from "@/lib/auth/auth.store";
import type {
  AcceptInviteInput,
  AuthResponse,
  InviteDetails,
  LoginDto,
  UserProfile,
} from "@/lib/auth/auth.types";

const { auth, invites } = API_ENDPOINTS;

export const authService = {
  async login(input: LoginDto): Promise<void> {
    const response = await http.post<AuthResponse>(auth.login, input);
    useAuthStore.getState().setSession(response);
  },

  checkInvite: (token: string) =>
    http.post<InviteDetails>(invites.check, { token }),

  /** Saves the password and signs in */
  async acceptInvite(input: AcceptInviteInput): Promise<void> {
    const response = await http.post<AuthResponse>(invites.accept, input);
    useAuthStore.getState().setSession(response);
  },

  async getMe(): Promise<UserProfile> {
    const profile = await http.get<UserProfile>(auth.me);

    // Skip if the user logged out while this was loading
    const { token, setUser } = useAuthStore.getState();
    if (token) setUser(profile);

    return profile;
  },
};
