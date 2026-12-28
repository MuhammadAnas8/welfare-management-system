import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  CreateDonationInput,
  Currency,
  Donation,
  DonationListParams,
  DonationRecord,
  UpdateDonationInput,
} from "@/types/api/donations.types";

const { list, detail, void: voidUrl, currencies } = API_ENDPOINTS.donations;

export const donationsService = {
  list: (params?: DonationListParams) => http.getPage<Donation>(list, params),

  get: (id: string) => http.get<DonationRecord>(detail(id)),

  create: (input: CreateDonationInput) =>
    http.post<DonationRecord>(list, input),

  /** Only works for 7 days after the donation was created */
  update: (id: string, input: UpdateDonationInput) =>
    http.patch<DonationRecord>(detail(id), input),

  void: (id: string, reason: string) =>
    http.patch<DonationRecord>(voidUrl(id), { reason }),

  currencies: () => http.get<Currency[]>(currencies),
};
