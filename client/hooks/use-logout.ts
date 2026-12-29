import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/lib/auth/auth.store";

/** Always log out through this hook: it also clears cached server data. */
export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useCallback(() => {
    useAuthStore.getState().logout();
    queryClient.clear();
    router.replace("/login");
  }, [router, queryClient]);
}
