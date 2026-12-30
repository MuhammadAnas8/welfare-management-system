"use client";

import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { DetailList } from "@/components/shared/detail-list";
import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { User, UserBranchRole } from "@/types/api/users.types";

import { useRenewInviteLink, useUpdateUser } from "../users.queries";
import {
  BRANCH_ROLE_LABELS,
  canChangeBranchRole,
  getUserActions,
  GLOBAL_ROLE_LABELS,
  worksEverywhere,
} from "../users.utils";

interface UserDetailsDialogProps {
  user: User;
  /** Leave out when there is no branch left to add them to */
  onAddToBranch?: () => void;
  onChangeRole: (role: UserBranchRole) => void;
  onEdit: () => void;
  onInviteLink: (token: string) => void;
  onDeactivate: () => void;
  onReactivated: () => void;
  onClose: () => void;
}

export function UserDetailsDialog({
  user,
  onAddToBranch,
  onChangeRole,
  onEdit,
  onInviteLink,
  onDeactivate,
  onReactivated,
  onClose,
}: UserDetailsDialogProps) {
  const permissions = usePermissions();
  const actions = getUserActions(user, permissions);
  const updateUser = useUpdateUser();
  const renewInviteLink = useRenewInviteLink();

  const showAddToBranch = actions.canAddToBranch && !!onAddToBranch;
  const hasActions = actions.canEdit || showAddToBranch;

  const items: { label: string; value: React.ReactNode }[] = [
    {
      label: "Status",
      value:
        user.is_active && !user.has_joined ? (
          <StatusBadge status="requested" label="Invited" />
        ) : (
          <StatusBadge status={user.is_active ? "active" : "inactive"} />
        ),
    },
  ];
  if (permissions.isHeadOffice) {
    items.push({
      label: "Account role",
      value: GLOBAL_ROLE_LABELS[user.global_role],
    });
  }
  items.push({ label: "Added", value: formatDate(user.created_at) });

  return (
    <FormDialog
      title={user.full_name || user.email}
      description={user.email}
      onClose={onClose}
    >
      <DetailList items={items} />

      {actions.canSendLink && (
        <div className="grid gap-3 rounded-lg bg-muted p-3 text-sm">
          They have not chosen a password yet. A new link replaces the one you
          sent before.
          <SubmitButton
            variant="outline"
            isSubmitting={renewInviteLink.isPending}
            onClick={() =>
              renewInviteLink.mutate(user.id, {
                onSuccess: ({ token }) => token && onInviteLink(token),
              })
            }
          >
            Get a new link
          </SubmitButton>
        </div>
      )}

      <SectionCard title="Branches">
        {worksEverywhere(user) || user.branches.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground md:px-5">
            {worksEverywhere(user)
              ? "Can work in every branch."
              : "Not in any branch yet, so there is nothing they can see."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {user.branches.map((role) => (
              <li key={role.id}>
                <RecordRow
                  title={role.branch_name}
                  value={BRANCH_ROLE_LABELS[role.branch_role]}
                  onClick={
                    canChangeBranchRole(user, role, permissions)
                      ? () => onChangeRole(role)
                      : undefined
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {hasActions && (
        <DialogFooter
          // The long label needs its own row on phones
          className={cn(
            showAddToBranch &&
              actions.canEdit &&
              "max-sm:grid-flow-row max-sm:grid-cols-2"
          )}
        >
          {actions.canChangeAccess &&
            (user.is_active ? (
              <Button variant="destructive" onClick={onDeactivate}>
                Deactivate
              </Button>
            ) : (
              <SubmitButton
                isSubmitting={updateUser.isPending}
                onClick={() =>
                  updateUser.mutate(
                    { id: user.id, input: { is_active: true } },
                    { onSuccess: onReactivated }
                  )
                }
              >
                Reactivate
              </SubmitButton>
            ))}
          {actions.canEdit && (
            <Button
              variant="outline"
              disabled={updateUser.isPending}
              onClick={onEdit}
            >
              Edit
            </Button>
          )}
          {showAddToBranch && (
            <Button
              className={cn(
                actions.canEdit && "max-sm:order-first max-sm:col-span-2"
              )}
              onClick={onAddToBranch}
            >
              Add to branch
            </Button>
          )}
        </DialogFooter>
      )}
    </FormDialog>
  );
}
