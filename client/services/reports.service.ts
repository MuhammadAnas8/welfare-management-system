import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  Report,
  ReportParams,
  ReportRecords,
  ReportRecordsParams,
} from "@/types/api/reports.types";

const urls = API_ENDPOINTS.reports;

export const reportsService = {
  get: (params: ReportParams) => http.get<Report>(urls.report, params),

  /** Every donation and expense in the report */
  records: (params: ReportRecordsParams) =>
    http.get<ReportRecords>(urls.records, params),
};
