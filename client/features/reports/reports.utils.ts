import { estimatePkr } from "@/features/dashboard/dashboard.utils";
import { formatCurrency } from "@/lib/format";
import type {
  Report,
  ReportCategory,
  ReportTotals,
} from "@/types/api/reports.types";

import {
  getPeriodCode,
  getPeriodLabel,
  getPreviousPeriod,
  type PeriodChoice,
} from "./reports.period";

// The screen and the PDF both use these, so they can't show different numbers

export interface BalanceCard {
  title: string;
  totals: ReportTotals;
  rows: BalanceRow[];
}

export interface BalanceRow {
  label: string;
  /** Negative for money that left */
  amount: number;
  /** Such as the change since the period before */
  hint?: string;
}

/** What the report covers, by name */
export function getScopeName({ head_office, branches }: Report) {
  if (head_office) return "All branches";
  // A branch admin's branches are not all of them
  return branches.length === 1
    ? branches[0].name
    : `${branches.length} branches`;
}

/** Any money in or out. Opening balances don't count. */
export function hasActivity({ head_office, currencies }: Report) {
  return [head_office, ...currencies].some(
    (totals) =>
      totals &&
      (totals.donated || totals.received || totals.spent || totals.sent)
  );
}

function getChange(current: number, previous: number, previousLabel: string) {
  if (current === 0 && previous === 0) return undefined;
  if (previous === 0) return `New since ${previousLabel}`;

  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return `About the same as ${previousLabel}`;
  return `${percent > 0 ? "+" : "−"}${Math.abs(percent)}% from ${previousLabel}`;
}

/** One card for Head Office and one for each currency, each from opening to closing */
export function getBalanceCards(
  report: Report,
  choice: PeriodChoice
): BalanceCard[] {
  const previousLabel = getPeriodLabel(getPreviousPeriod(choice));
  // An unfinished period would look like a drop
  const compare = (current: number, previous: number) =>
    report.period.is_complete
      ? getChange(current, previous, previousLabel)
      : undefined;

  const toCard = (title: string, totals: ReportTotals): BalanceCard => ({
    title,
    totals,
    rows: [
      { label: "Opening balance", amount: totals.opening },
      {
        label: "Donated",
        amount: totals.donated,
        hint: compare(totals.donated, totals.previous_donated),
      },
      { label: "Received", amount: totals.received },
      {
        label: "Spent",
        // Not -spent, which would show nothing as "-0"
        amount: 0 - totals.spent,
        hint: compare(totals.spent, totals.previous_spent),
      },
      { label: "Sent", amount: 0 - totals.sent },
    ],
  });

  const branchTitle = report.branches.length === 1 ? "Balance" : "In branches";

  return [
    ...(report.head_office ? [toCard("Head Office", report.head_office)] : []),
    ...report.currencies.map((totals) =>
      toCard(
        report.currencies.length > 1
          ? `${branchTitle} · ${totals.currency}`
          : branchTitle,
        totals
      )
    ),
  ];
}

/** Everything the organisation has, in PKR. null unless the report covers all of it. */
export function getEstimate({ head_office, currencies }: Report) {
  if (!head_office) return null;

  const foreign = currencies.filter(({ currency }) => currency !== "PKR");

  return {
    total:
      head_office.closing +
      head_office.on_the_way +
      estimatePkr(currencies, (funds) => funds.closing + funds.on_the_way),
    /** Such as "1 AED = Rs 76 (reference)" */
    rates: foreign.flatMap(({ currency, rate, is_reference_rate }) =>
      rate === null
        ? []
        : `1 ${currency} = ${formatCurrency(rate)}${is_reference_rate ? " (reference)" : ""}`
    ),
    /** Currencies with money that the total leaves out */
    unrated: foreign
      .filter(
        ({ rate, closing, on_the_way }) =>
          rate === null && (closing !== 0 || on_the_way !== 0)
      )
      .map(({ currency }) => currency),
  };
}

/** One table for each currency branches used. Empty when there is only one month. */
export function getMonthTables({ currencies, months }: Report) {
  if (new Set(months.map(({ month }) => month)).size < 2) return [];

  return currencies.flatMap(({ currency, donated, spent }) =>
    donated || spent
      ? [{ currency, rows: months.filter((row) => row.currency === currency) }]
      : []
  );
}

export interface CategoryGroup {
  key: string;
  title: string;
  total: number;
  currency: ReportCategory["currency"];
  rows: ReportCategory[];
}

/** Branch and Head Office money are never mixed, and neither are currencies */
export function getCategoryGroups(report: Report): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>();

  for (const row of report.categories) {
    const { fund_source, currency, amount } = row;
    const key = `${fund_source}-${currency}`;
    const group = groups.get(key) ?? {
      key,
      title:
        fund_source === "ho" ? "Paid by Head Office" : "Paid from branch money",
      total: 0,
      currency,
      rows: [],
    };
    group.total += amount;
    group.rows.push(row);
    groups.set(key, group);
  }

  return [...groups.values()];
}

/** Explains why these expenses are not in a branch's balance */
export function getCategoryNote(report: Report) {
  const hasHeadOfficeMoney = report.categories.some(
    ({ fund_source }) => fund_source === "ho"
  );
  return hasHeadOfficeMoney && !report.head_office
    ? "What Head Office paid doesn't change the branch's balance"
    : undefined;
}

/** Names can have spaces, slashes and Urdu letters: "Seri-Welfare_Lahore_2026-Q4.pdf" */
export function getReportFileName(report: Report, choice: PeriodChoice) {
  const scope = getScopeName(report)
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

  return `Seri-Welfare_${scope}_${getPeriodCode(choice)}.pdf`;
}
