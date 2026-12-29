import { Font, pdf } from "@react-pdf/renderer";

import { getReportFileName } from "../reports.utils";
import { ReportDocument, type ReportDocumentProps } from "./report-document";
import { FONTS } from "./report-styles";

export type ReportPdfInput = Omit<ReportDocumentProps, "madeAt">;

Font.register({
  family: FONTS.latin,
  fonts: [
    { src: "/fonts/Manrope-Regular.ttf", fontWeight: 400 },
    { src: "/fonts/Manrope-Bold.ttf", fontWeight: 700 },
  ],
});
// Version 2.012 on purpose: react-pdf misplaces the dots of newer versions
Font.register({
  family: FONTS.urdu,
  src: "/fonts/NotoNaskhArabic-Regular.ttf",
});

// Only words too long for a column are split. The default adds hyphens to names.
const LONGEST_WORD = 20;
Font.registerHyphenationCallback((word) =>
  word.length > LONGEST_WORD
    ? (word.match(new RegExp(`.{1,${LONGEST_WORD}}`, "gu")) ?? [word])
    : [word]
);

/** Import this only when needed: react-pdf is large. */
export async function createReportPdf(input: ReportPdfInput): Promise<File> {
  const blob = await pdf(
    <ReportDocument {...input} madeAt={new Date()} />
  ).toBlob();

  return new File([blob], getReportFileName(input.report, input.period), {
    type: "application/pdf",
  });
}
