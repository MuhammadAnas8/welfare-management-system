"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/error";
import type { PaginatedResponse } from "@/lib/api/response";
import { getToday } from "@/lib/dates";

/** The most the server gives at once */
const PAGE_SIZE = 100;

export interface ExportColumn<Row> {
  header: string;
  /** Numbers stay numbers, so Excel can add them up */
  value: (row: Row) => string | number | null | undefined;
  /** In characters */
  width?: number;
}

interface ExportButtonProps<Row> {
  /** Start of the file name, such as "Donations" */
  name: string;
  columns: ExportColumn<Row>[];
  /** The list with the filters the user chose */
  fetchPage: (page: {
    page: number;
    limit: number;
  }) => Promise<PaginatedResponse<Row>>;
}

/** Saves every row that matches the filters, not only the page on screen */
export function ExportButton<Row>({
  name,
  columns,
  fetchPage,
}: ExportButtonProps<Row>) {
  const [isExporting, setIsExporting] = useState(false);

  async function exportRows() {
    setIsExporting(true);
    try {
      const rows: Row[] = [];
      for (let page = 1, lastPage = 1; page <= lastPage; page++) {
        const { data, meta } = await fetchPage({ page, limit: PAGE_SIZE });
        rows.push(...data);
        lastPage = meta.lastPage;
      }
      if (rows.length === 0) {
        toast.info("There is nothing to export");
        return;
      }

      // Only loaded when someone exports
      const { default: writeExcelFile } =
        await import("write-excel-file/browser");
      await writeExcelFile(
        [
          columns.map(({ header }) => ({
            value: header,
            fontWeight: "bold" as const,
          })),
          ...rows.map((row) =>
            columns.map(({ value }) => {
              const cell = value(row);
              return cell === null || cell === undefined || cell === ""
                ? null
                : { value: cell };
            })
          ),
        ],
        {
          sheet: name,
          stickyRowsCount: 1,
          columns: columns.map(({ width = 16 }) => ({ width })),
        }
      ).toFile(`${name} ${getToday()}.xlsx`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Button
      variant="outline"
      disabled={isExporting}
      onClick={exportRows}
      className="w-full md:w-auto"
    >
      {isExporting ? (
        <Loader2 className="animate-spin" aria-hidden />
      ) : (
        <FileSpreadsheet />
      )}
      Excel
    </Button>
  );
}
