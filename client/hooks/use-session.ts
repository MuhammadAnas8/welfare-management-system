import { useQuery } from "@tanstack/react-query";

import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/lib/auth/auth.store";
import { QUERY_KEYS } from "@/lib/react-query/query-keys";

/**
 * Refreshes the stored profile, so role and permission changes made by an
 * admin apply without logging in again.
 */
export function useSession() {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: QUERY_KEYS.auth.me,
    queryFn: authService.getMe,
    enabled: !!token,
    staleTime: 5 * 60_000,
  });
}
