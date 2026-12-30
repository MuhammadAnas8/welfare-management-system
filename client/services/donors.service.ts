import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  CreateDonorInput,
  Donor,
  DonorDetails,
  DonorListParams,
  UpdateDonorInput,
} from "@/types/api/donors.types";

const { list, detail } = API_ENDPOINTS.donors;

export const donorsService = {
  list: (params?: DonorListParams) => http.getPage<Donor>(list, params),

  get: (id: string) => http.get<DonorDetails>(detail(id)),

  create: (input: CreateDonorInput) => http.post<Donor>(list, input),

  /** A new name also changes on their donations */
  update: (id: string, input: UpdateDonorInput) =>
    http.patch<Donor>(detail(id), input),
};
