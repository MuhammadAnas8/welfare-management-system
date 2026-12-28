import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type { PaginationParams } from "@/lib/api/response";
import type {
  AssignRoleInput,
  UpdateUserInput,
  User,
} from "@/types/api/users.types";

const { list, detail, assignRole, removeRole } = API_ENDPOINTS.users;

export const usersService = {
  list: (params?: PaginationParams) => http.getPage<User>(list, params),

  get: (id: string) => http.get<User>(detail(id)),

  update: (id: string, input: UpdateUserInput) =>
    http.patch<User>(detail(id), input),

  /** Replaces the user's current role in that branch, if any */
  async assignRole(input: AssignRoleInput): Promise<User> {
    const result = await http.post<{ message: string; data: User }>(
      assignRole,
      input
    );
    return result.data;
  },

  /** `roleId` is the id of the entry in `user.branches`, not the branch id */
  removeRole: (roleId: string) => http.delete(removeRole(roleId)),
};
