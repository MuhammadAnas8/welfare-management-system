import {
  ArrowRight,
  HandCoins,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { DataTable } from "@/components/tables/data-table";
import { StatusBadge } from "@/components/shared/status-badge";

const donations = [
  {
    donor: "Muhammad Ahmad",
    amount: "₨ 15,000",
    type: "General Donation",
    date: "Today",
    status: "approved" as const,
  },
  {
    donor: "Ali Hassan",
    amount: "₨ 7,500",
    type: "Zakat",
    date: "Yesterday",
    status: "approved" as const,
  },
  {
    donor: "Usman Tariq",
    amount: "₨ 25,000",
    type: "Sadqah",
    date: "2 days ago",
    status: "pending" as const,
  },
];

export function DashboardRecentDonations() {
  return (
<DataTable
  title="Recent Donations"
  description="Latest donation records"
  data={donations}
  columns={[
    {
      key: "donor",
      label: "Donor",
    },
    {
      key: "type",
      label: "Type",
    },
    {
      key: "amount",
      label: "Amount",
      align: "right",
    },
    {
      key: "date",
      label: "Date",
    },
    {
      key: "status",
      label: "Status",
      render: (value) => (
        <StatusBadge status={value as any} />
      ),
    },
  ]}
/>
  );
}