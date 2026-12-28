import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type { PaginationParams } from "@/lib/api/response";
import type {
  Branch,
  CreateBranchInput,
  UpdateBranchInput,
} from "@/types/api/branches.types";

const { list, detail } = API_ENDPOINTS.branches;

export const branchesService = {
  list: (params?: PaginationParams) => http.getPage<Branch>(list, params),

  get: (id: string) => http.get<Branch>(detail(id)),

  create: (input: CreateBranchInput) => http.post<Branch>(list, input),

  update: (id: string, input: UpdateBranchInput) =>
    http.patch<Branch>(detail(id), input),
};
