import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  CreateTransferInput,
  DonationTransfer,
  TransferListParams,
} from "@/types/api/transfers.types";

const { list, create, confirm } = API_ENDPOINTS.transfers;

export const transfersService = {
  list: (params?: TransferListParams) =>
    http.getPage<DonationTransfer>(list, params),

  create: (input: CreateTransferInput) =>
    http.post<DonationTransfer>(create, input),

  /** Head Office confirms the PKR amount it actually received */
  confirm: (id: string, receivedPkr: number) =>
    http.post<DonationTransfer>(confirm(id), { received_pkr: receivedPkr }),
};
