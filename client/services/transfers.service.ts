import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  AssignTransferInput,
  CorrectTransferInput,
  RequestTransferInput,
  SendTransferInput,
  Transfer,
  TransferListParams,
  TransferRecord,
} from "@/types/api/transfers.types";

const urls = API_ENDPOINTS.transfers;

export const transfersService = {
  list: (params?: TransferListParams) =>
    http.getPage<Transfer>(urls.list, params),

  /** Branch admins can only send to Head Office */
  send: (input: SendTransferInput) =>
    http.post<TransferRecord>(urls.list, input),

  /** Asks Head Office for funds */
  request: (input: RequestTransferInput) =>
    http.post<TransferRecord>(urls.request, input),

  /** Head Office picks who sends the money for a request */
  assign: (id: string, input: AssignTransferInput) =>
    http.post<TransferRecord>(urls.assign(id), input),

  /** The receiver enters what really arrived, in their own currency */
  receive: (id: string, receivedAmount: number) =>
    http.post<TransferRecord>(urls.receive(id), {
      received_amount: receivedAmount,
    }),

  /** For typing mistakes, until 7 days after the money was received */
  correct: (id: string, input: CorrectTransferInput) =>
    http.patch<TransferRecord>(urls.correct(id), input),

  /** For money that was confirmed but never came. It is on the way again. */
  undoReceive: (id: string) =>
    http.post<TransferRecord>(urls.undoReceive(id)),

  /** Refuses a request, or returns money that never arrived to its sender */
  reject: (id: string, reason: string) =>
    http.post<TransferRecord>(urls.reject(id), { reason }),
};
