import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { usersService } from "@/services/users.service";
import type { UpdateUserInput, UserListParams } from "@/types/api/users.types";

export function useUsers(params?: UserListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.users.list(params),
    queryFn: () => usersService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useUser(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.users.detail(id),
    queryFn: () => usersService.get(id),
    enabled: !!id,
  });
}

/** Also refreshes the session, because users can change their own profile. */
function useInvalidateUsers() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auth.me }),
    ]);
}

export function useUpdateUser() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserInput }) =>
      usersService.update(id, input),
    meta: { successMessage: "User updated" },
    onSuccess: useInvalidateUsers(),
  });
}

export function useAssignRole() {
  return useMutation({
    mutationFn: usersService.assignRole,
    meta: { successMessage: "Access saved" },
    onSuccess: useInvalidateUsers(),
  });
}

export function useInviteUser() {
  return useMutation({
    mutationFn: usersService.invite,
    onSuccess: useInvalidateUsers(),
  });
}

export function useRenewInviteLink() {
  return useMutation({ mutationFn: usersService.renewInviteLink });
}

export function useRemoveRole() {
  return useMutation({
    mutationFn: usersService.removeRole,
    meta: { successMessage: "Removed from branch" },
    onSuccess: useInvalidateUsers(),
  });
}
