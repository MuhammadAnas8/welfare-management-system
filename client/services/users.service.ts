import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  AssignRoleInput,
  InviteInput,
  InviteLink,
  UpdateUserInput,
  User,
  UserListParams,
} from "@/types/api/users.types";

const { list, detail, assignRole, removeRole } = API_ENDPOINTS.users;

export const usersService = {
  list: (params?: UserListParams) => http.getPage<User>(list, params),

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

  /** Adds a person. Someone with an account only gets the branch. */
  invite: (input: InviteInput) =>
    http.post<InviteLink>(API_ENDPOINTS.invites.create, input),

  /** For a lost or expired link. The one before stops working. */
  renewInviteLink: (userId: string) =>
    http.post<InviteLink>(API_ENDPOINTS.invites.renewLink(userId)),

  /** `roleId` is the id of the entry in `user.branches`, not the branch id */
  removeRole: (roleId: string) => http.delete(removeRole(roleId)),
};
