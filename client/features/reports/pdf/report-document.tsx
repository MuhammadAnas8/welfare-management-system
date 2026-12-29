import { Document, Page, Text, View } from "@react-pdf/renderer";

import {
  FUND_SOURCE_LABELS,
  getCategoryLabel,
} from "@/features/expenses/expenses.utils";
import { ORGANIZATION } from "@/lib/constants/organization";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatEstimate,
  formatNumber,
} from "@/lib/format";
import type {
  Report,
  ReportBranch,
  ReportDonation,
  ReportExpense,
  ReportRecords,
} from "@/types/api/reports.types";

import {
  getMonthName,
  getPeriodLabel,
  type PeriodChoice,
} from "../reports.period";
import {
  getBalanceCards,
  getCategoryGroups,
  getCategoryNote,
  getEstimate,
  getMonthTables,
  getScopeName,
  hasActivity,
  type BalanceCard,
} from "../reports.utils";
import { ReportLogo } from "./report-logo";
import { styles } from "./report-styles";
import { ReportTable, type PdfColumn } from "./report-table";

export interface ReportDocumentProps {
  report: Report;
  period: PeriodChoice;
  /** null leaves them out */
  records: ReportRecords | null;
  madeBy: string;
  madeAt: Date;
}

/** The fonts don't have the narrow space some browsers put before "pm" */
const formatMadeAt = (date: Date) =>
  formatDateTime(date).replaceAll("\u202f", " ");

function Letterhead({ periodLabel }: { periodLabel: string }) {
  return (
    <View style={styles.letterhead} fixed>
      <ReportLogo size={46} />
      <View style={styles.letterheadText}>
        <Text style={styles.organization}>{ORGANIZATION.name}</Text>
        <Text style={styles.muted}>{ORGANIZATION.address}</Text>
      </View>
      <View style={styles.letterheadRight}>
        <Text style={styles.muted}>Financial report</Text>
        <Text style={styles.bold}>{periodLabel}</Text>
      </View>
    </View>
  );
}

function Balance({ card, width }: { card: BalanceCard; width: string }) {
  const { title, totals, rows } = card;
  const format = (amount: number) => formatCurrency(amount, totals.currency);

  return (
    <View style={[styles.card, { width }]} wrap={false}>
      <Text style={styles.cardTitle}>{title}</Text>
      {rows.map(({ label, amount, hint }) => (
        <View key={label} style={styles.cardRow}>
          <Text style={styles.muted}>{label}</Text>
          <View style={styles.cardAmount}>
            <Text>{format(amount)}</Text>
            {hint && <Text style={styles.small}>{hint}</Text>}
          </View>
        </View>
      ))}
      {totals.on_the_way > 0 && (
        <View style={styles.cardRow}>
          <Text style={styles.small}>
            Another {format(totals.on_the_way)} was sent and is on the way
          </Text>
        </View>
      )}
      <View style={[styles.cardRow, styles.cardTotal]}>
        <Text>Closing balance</Text>
        <Text>{format(totals.closing)}</Text>
      </View>
    </View>
  );
}

function Estimate({ report }: { report: Report }) {
  const estimate = getEstimate(report);
  if (!estimate) return null;

  const { total, rates, unrated } = estimate;

  return (
    <View style={styles.note} wrap={false}>
      <Text>
        Estimated total in PKR, with money on the way:{" "}
        <Text style={styles.bold}>{formatEstimate(total)}</Text>
      </Text>
      {rates.length > 0 && (
        <Text style={styles.small}>
          Uses the last transfer before the period ended:{" "}
          {rates
            .map(
              ({ currency, rate }) => `1 ${currency} = ${formatCurrency(rate)}`
            )
            .join(", ")}
        </Text>
      )}
      {unrated.length > 0 && (
        <Text style={styles.small}>
          Leaves out {unrated.join(", ")}, which had no transfer to take a rate
          from.
        </Text>
      )}
    </View>
  );
}

const AMOUNT = { align: "right", flex: 3 } as const;

const branchAmount = (
  header: string,
  key: "opening" | "donated" | "received" | "spent" | "sent" | "closing"
): PdfColumn<ReportBranch> => ({
  ...AMOUNT,
  header,
  isBold: key === "closing",
  render: (row) => formatCurrency(row[key], row.currency),
});

const BRANCH_COLUMNS: PdfColumn<ReportBranch>[] = [
  { header: "Branch", flex: 3, render: ({ name }) => name },
  branchAmount("Opening", "opening"),
  branchAmount("Donated", "donated"),
  branchAmount("Received", "received"),
  branchAmount("Spent", "spent"),
  branchAmount("Sent", "sent"),
  branchAmount("Closing", "closing"),
];

function Records({
  records,
  hasBranches,
}: {
  records: ReportRecords;
  hasBranches: boolean;
}) {
  const { donations, expenses } = records;
  const hasDonors = donations.some(({ donor_name }) => donor_name);

  const date = {
    header: "Date",
    flex: 2,
    render: (row: { date: string }) => formatDate(row.date),
  };
  const branch = {
    header: "Branch",
    flex: 3,
    render: (row: { branch_name: string }) => row.branch_name,
  };
  const amount = {
    ...AMOUNT,
    header: "Amount",
    render: (row: ReportDonation | ReportExpense) =>
      formatCurrency(row.amount, row.currency),
  };

  return (
    <>
      {donations.length > 0 && (
        <ReportTable<ReportDonation>
          title={`Donations (${formatNumber(donations.length)})`}
          rows={donations}
          columns={[
            date,
            ...(hasDonors
              ? [
                  {
                    header: "Donor",
                    flex: 4,
                    render: (row: ReportDonation) => row.donor_name ?? "",
                  },
                ]
              : []),
            ...(hasBranches ? [branch] : []),
            amount,
          ]}
        />
      )}
      {expenses.length > 0 && (
        <ReportTable<ReportExpense>
          title={`Expenses (${formatNumber(expenses.length)})`}
          rows={expenses}
          columns={[
            date,
            { header: "Expense", flex: 4, render: ({ title }) => title },
            {
              header: "Category",
              flex: 2.5,
              render: ({ category }) => getCategoryLabel(category),
            },
            {
              header: "Paid from",
              flex: 3,
              render: ({ fund_source }) => FUND_SOURCE_LABELS[fund_source],
            },
            ...(hasBranches ? [branch] : []),
            amount,
          ]}
        />
      )}
    </>
  );
}

export function ReportDocument({
  report,
  period,
  records,
  madeBy,
  madeAt,
}: ReportDocumentProps) {
  const periodLabel = getPeriodLabel(period);
  const scopeName = getScopeName(report);
  const cards = getBalanceCards(report, period);
  const categoryGroups = getCategoryGroups(report);
  const categoryNote = getCategoryNote(report);
  const madeOn = `Made on ${formatMadeAt(madeAt)}`;

  return (
    <Document
      title={`${ORGANIZATION.name}: ${scopeName}, ${periodLabel}`}
      author={ORGANIZATION.name}
      language="en"
    >
      <Page size="A4" style={styles.page}>
        <Letterhead periodLabel={periodLabel} />

        <Text style={styles.title}>{scopeName}</Text>
        <Text style={styles.muted}>
          {madeOn}
          {madeBy && ` by ${madeBy}`}
        </Text>

        {!report.period.is_complete && (
          <Text style={styles.note}>
            This period isn&apos;t finished. These numbers are up to{" "}
            {formatDate(madeAt.toISOString())}.
          </Text>
        )}
        {!hasActivity(report) && (
          <Text style={styles.note}>No activity in this period</Text>
        )}

        <View style={styles.cards}>
          {cards.map((card) => (
            <Balance
              key={card.title}
              card={card}
              width={cards.length > 1 ? "48.8%" : "100%"}
            />
          ))}
        </View>
        <Estimate report={report} />

        {report.branches.length > 1 && (
          <ReportTable
            title="Branches"
            columns={BRANCH_COLUMNS}
            rows={report.branches}
            fontSize={7}
          />
        )}

        {categoryGroups.map(({ key, title, total, currency, rows }) => (
          <ReportTable
            key={key}
            title={`${title}: ${formatCurrency(total, currency)}`}
            columns={[
              {
                header: "Category",
                flex: 4,
                render: ({ category }) => getCategoryLabel(category),
              },
              {
                header: "Expenses",
                flex: 2,
                align: "right",
                render: ({ count }) => formatNumber(count),
              },
              {
                ...AMOUNT,
                header: "Amount",
                render: ({ amount }) => formatCurrency(amount, currency),
              },
            ]}
            rows={rows}
          />
        ))}

        {categoryNote && <Text style={styles.small}>{categoryNote}</Text>}

        {getMonthTables(report).map(({ currency, rows }) => (
          <ReportTable
            key={currency}
            title={
              report.currencies.length > 1
                ? `Month by month in branches: ${currency}`
                : "Month by month"
            }
            columns={[
              {
                header: "Month",
                flex: 4,
                render: ({ month }) => getMonthName(Number(month.slice(5, 7))),
              },
              {
                ...AMOUNT,
                header: "Donated",
                render: ({ donated }) => formatCurrency(donated, currency),
              },
              {
                ...AMOUNT,
                header: "Spent",
                render: ({ spent }) => formatCurrency(spent, currency),
              },
            ]}
            rows={rows}
          />
        ))}

        {records && (
          <Records records={records} hasBranches={report.branches.length > 1} />
        )}

        <View style={styles.footer} fixed>
          <Text>{madeOn}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
