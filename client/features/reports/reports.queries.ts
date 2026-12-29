import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { reportsService } from "@/services/reports.service";
import type {
  ReportParams,
  ReportRecordsParams,
} from "@/types/api/reports.types";

import type { ReportPdfInput } from "./pdf/create-report-pdf";

export function useReport(params: ReportParams) {
  return useQuery({
    queryKey: QUERY_KEYS.stats.report(params),
    queryFn: () => reportsService.get(params),
    placeholderData: keepPreviousData,
  });
}

export function useReportRecords(
  params: ReportRecordsParams,
  enabled: boolean
) {
  return useQuery({
    queryKey: QUERY_KEYS.stats.reportRecords(params),
    queryFn: () => reportsService.records(params),
    enabled,
  });
}

/**
 * Makes the PDF as soon as there is something to put in it, because browsers
 * only allow sharing right after a tap. A new input drops the old file at once,
 * so the wrong report can't be shared.
 */
export function useReportPdf(input: ReportPdfInput | null) {
  return useQuery({
    queryKey: QUERY_KEYS.reportPdf(input),
    queryFn: async () => {
      // Large, so it is only loaded on this page
      const { createReportPdf } = await import("./pdf/create-report-pdf");
      return createReportPdf(input!);
    },
    enabled: input !== null,
    staleTime: Infinity,
    retry: false,
  });
}
