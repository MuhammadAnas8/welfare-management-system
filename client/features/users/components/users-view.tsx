"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { UserPlus, Users } from "lucide-react";

import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePermissions } from "@/hooks/use-permissions";
import { formatDate } from "@/lib/format";
import type { User, UserAccess, UserBranchRole } from "@/types/api/users.types";

import { useRemoveRole, useUpdateUser, useUsers } from "../users.queries";
import { getAccessSummary } from "../users.utils";
import { InviteDialog } from "./invite-dialog";
import { InviteLinkDialog } from "./invite-link-dialog";
import { UserAccessFilter } from "./user-access-filter";
import { UserDetailsDialog } from "./user-details-dialog";
import { UserFormDialog } from "./user-form-dialog";
import { UserRoleDialog } from "./user-role-dialog";

type OpenDialog =
  | { type: "add" }
  | { type: "invite-link"; name: string; token: string }
  | { type: "details" | "edit" | "deactivate" | "add-to-branch"; user: User }
  | { type: "role" | "remove-role"; user: User; role: UserBranchRole };

const getName = (user: User) => user.full_name || user.email;

function AccessLabel({ user }: { user: User }) {
  if (!user.has_joined)
    return <StatusBadge status="requested" label="Invited" />;

  const summary = getAccessSummary(user);
  if (!summary) return <StatusBadge status="pending" label="No access" />;

  return <span className="text-xs text-muted-foreground">{summary}</span>;
}

export function UsersView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState<string>();
  const [access, setAccess] = useState<UserAccess>();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const users = useUsers({
    page,
    branch_id: branchId,
    access,
    search: useDebouncedValue(search.trim()) || undefined,
  });
  const { data: branches = [] } = useAllBranches();
  const removeRole = useRemoveRole();
  const updateUser = useUpdateUser();
  const { isHeadOffice, canManageBranch } = usePermissions();

  const manageableBranches = branches.filter(
    (branch) => branch.is_active && canManageBranch(branch.id)
  );
  const rows = users.data?.data;
  const lastPage = users.data?.meta.lastPage;
  const closeDialog = () => setDialog(null);
  const showDetails = (user: User) => setDialog({ type: "details", user });

  // A change can take the only person off the last page
  if (lastPage !== undefined && !users.isPlaceholderData && page > lastPage) {
    const nearest = Math.max(lastPage, 1);
    if (nearest !== page) setPage(nearest);
  }

  /** Branches the user is not in yet */
  const getOtherBranches = (user: User) =>
    manageableBranches.filter(
      ({ id }) => !user.branches.some(({ branch_id }) => branch_id === id)
    );

  // Refreshed if the list reloads while the details are open. A branch admin
  // stops seeing someone who leaves their last branch, so the details close.
  const detailsUser =
    dialog?.type === "details"
      ? rows?.find(({ id }) => id === dialog.user.id)
      : undefined;
  if (dialog?.type === "details" && rows && !detailsUser) closeDialog();

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: "full_name",
      header: "Name",
      cell: ({ row: { original } }) => (
        <div className="max-w-72 whitespace-normal">
          <button
            type="button"
            className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => showDetails(original)}
          >
            {getName(original)}
          </button>
          <p className="text-xs break-all text-muted-foreground">
            {original.email}
          </p>
        </div>
      ),
    },
    {
      id: "access",
      header: "Access",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="max-w-52 whitespace-normal">
          <AccessLabel user={row.original} />
        </div>
      ),
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={row.original.is_active ? "active" : "inactive"} />
      ),
    },
    {
      accessorKey: "created_at",
      header: "Joined",
      cell: ({ row }) => formatDate(row.original.created_at),
    },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Users"
        description="See who has access, and to what."
        primaryAction={
          isHeadOffice || manageableBranches.length > 0
            ? {
                label: "Add person",
                icon: UserPlus,
                onClick: () => setDialog({ type: "add" }),
              }
            : undefined
        }
      />

      <div className="flex flex-col gap-2 md:flex-row">
        <SearchInput
          label="Search by name or email"
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
        <div className="flex gap-2 *:min-w-0 empty:hidden">
          <BranchFilter
            managedOnly
            value={branchId}
            onChange={(next) => {
              setBranchId(next);
              // Someone in a branch always has access
              if (next && access === "none") setAccess(undefined);
              setPage(1);
            }}
          />
          {isHeadOffice && (
            <UserAccessFilter
              value={access}
              onChange={(next) => {
                setAccess(next);
                if (next === "none") setBranchId(undefined);
                setPage(1);
              }}
            />
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(user) => user.id}
        renderMobileRow={(user) => (
          <RecordRow
            title={getName(user)}
            subtitle={<span className="break-all">{user.email}</span>}
            badge={
              user.is_active ? (
                <AccessLabel user={user} />
              ) : (
                <StatusBadge status="inactive" />
              )
            }
            onClick={() => showDetails(user)}
          />
        )}
        isLoading={users.isLoading}
        isRefreshing={users.isPlaceholderData}
        error={users.error}
        onRetry={users.refetch}
        empty={
          search || branchId || access
            ? {
                icon: Users,
                title: "No users found",
                description: "Nobody matches these filters.",
              }
            : {
                icon: Users,
                title: "No people yet",
                description: "Add someone and send them the link.",
              }
        }
        pagination={users.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "add" && (
        <InviteDialog
          branches={manageableBranches}
          defaultBranchId={branchId}
          onInvited={(name, token) =>
            setDialog({ type: "invite-link", name, token })
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "invite-link" && (
        <InviteLinkDialog
          name={dialog.name}
          token={dialog.token}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "details" && detailsUser && (
        <UserDetailsDialog
          user={detailsUser}
          onAddToBranch={
            getOtherBranches(detailsUser).length > 0
              ? () => setDialog({ type: "add-to-branch", user: detailsUser })
              : undefined
          }
          onChangeRole={(role) =>
            setDialog({ type: "role", user: detailsUser, role })
          }
          onEdit={() => setDialog({ type: "edit", user: detailsUser })}
          onInviteLink={(token) =>
            setDialog({
              type: "invite-link",
              name: getName(detailsUser),
              token,
            })
          }
          onDeactivate={() =>
            setDialog({ type: "deactivate", user: detailsUser })
          }
          onReactivated={closeDialog}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "add-to-branch" && (
        <UserRoleDialog
          user={dialog.user}
          branches={getOtherBranches(dialog.user)}
          defaultBranchId={branchId}
          onSaved={() => showDetails(dialog.user)}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "role" && (
        <UserRoleDialog
          user={dialog.user}
          role={dialog.role}
          onSaved={() => showDetails(dialog.user)}
          onRemove={() => setDialog({ ...dialog, type: "remove-role" })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "edit" && (
        <UserFormDialog
          user={dialog.user}
          onSaved={() => showDetails(dialog.user)}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "remove-role" && (
        <ConfirmDialog
          title="Remove from branch"
          description={`${getName(dialog.user)} will no longer see ${dialog.role.branch_name}. The records they added stay.`}
          confirmLabel="Remove"
          isSubmitting={removeRole.isPending}
          onConfirm={() =>
            removeRole.mutate(dialog.role.id, {
              onSuccess: () => showDetails(dialog.user),
            })
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "deactivate" && (
        <ConfirmDialog
          title="Deactivate user"
          description={`${getName(dialog.user)} will be signed out and can't sign in until you reactivate them. Their records stay.`}
          confirmLabel="Deactivate"
          isSubmitting={updateUser.isPending}
          onConfirm={() =>
            updateUser.mutate(
              { id: dialog.user.id, input: { is_active: false } },
              { onSuccess: closeDialog }
            )
          }
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
