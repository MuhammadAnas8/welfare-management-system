"use client";

import { Ban, Lock, MoreHorizontal, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Donation } from "@/types/api/donations.types";

import { isDonationLocked } from "../donations.utils";

interface DonationActionsProps {
  donation: Donation;
  onEdit: () => void;
  onVoid: () => void;
}

export function DonationActions({
  donation,
  onEdit,
  onVoid,
}: DonationActionsProps) {
  const isLocked = isDonationLocked(donation);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${donation.donor_name}'s donation`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem disabled={isLocked} onSelect={onEdit}>
          {isLocked ? <Lock /> : <Pencil />}
          {isLocked ? "Locked after 7 days" : "Edit"}
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={onVoid}>
          <Ban />
          Void
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
