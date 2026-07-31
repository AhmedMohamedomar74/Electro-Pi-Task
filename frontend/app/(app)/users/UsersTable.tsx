"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useActionSlot } from "@/components/ui/action-slot";
import { useAuth } from "@/lib/auth";
import { deleteUser, listUsers } from "@/lib/api/users";
import { ApiError } from "@/lib/api/client";
import type { PaginationMeta, User } from "@/types/api";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import DataTable, { type Column } from "@/components/ui/DataTable";
import EmptyState from "@/components/ui/EmptyState";
import ErrorBanner from "@/components/ui/ErrorBanner";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import RoleBadge from "@/components/ui/RoleBadge";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/format";
import UserFormModal from "./UserFormModal";

type ModalState =
  | { mode: "create" }
  | { mode: "edit"; user: User }
  | { mode: "delete"; user: User }
  | null;

const LIMIT = 20;

export default function UsersTable() {
  const router = useRouter();
  const { user } = useAuth();
  const { setAction } = useActionSlot();

  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (user && user.role !== "ADMIN") {
      router.replace("/projects");
    }
  }, [user, router]);

  const load = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listUsers(targetPage, LIMIT);
      setUsers(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(page);
  }, [load, page]);

  useEffect(() => {
    setAction(
      <Button onClick={() => setModal({ mode: "create" })} className="px-4 py-2">
        <Icon name="plus" className="h-4 w-4" />
        New User
      </Button>
    );
    return () => setAction(null);
  }, [setAction]);

  const handleSaved = (saved: User) => {
    setModal(null);
    if (modal?.mode === "edit") {
      setUsers((prev) => prev.map((u) => (u.id === saved.id ? saved : u)));
    } else {
      setPage(1);
      void load(1);
    }
  };

  const handleDelete = async () => {
    if (modal?.mode !== "delete") return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteUser(modal.user.id);
      setModal(null);
      setPage(1);
      void load(1);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Could not delete the user.");
    } finally {
      setDeleting(false);
    }
  };

  if (user && user.role !== "ADMIN") {
    return null;
  }

  if (loading && users.length === 0) {
    return (
      <div className="p-6">
        <LoadingSkeleton variant="row" count={8} />
      </div>
    );
  }

  if (error && users.length === 0) {
    return (
      <div className="p-6">
        <ErrorBanner message={error} onRetry={() => void load(page)} />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <EmptyState
        icon="users"
        title="No users yet"
        description="Members and admins you create will appear here."
        action={
          <Button onClick={() => setModal({ mode: "create" })}>
            <Icon name="plus" className="h-4 w-4" />
            Create First User
          </Button>
        }
      />
    );
  }

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "Name",
      className: "pr-6",
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.name} />
          <span className="font-semibold text-on-surface">{u.name}</span>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      className: "pr-6",
      render: (u) => <span className="text-sm text-on-surface">{u.email}</span>,
    },
    {
      key: "role",
      header: "Role",
      className: "pr-6",
      render: (u) => <RoleBadge role={u.role} />,
    },
    {
      key: "verified",
      header: "Verified",
      className: "pr-6",
      render: (u) => (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {u.isVerified ? (
            <>
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="text-primary">Verified</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-outline-variant" />
              <span className="text-on-surface-variant">Unverified</span>
            </>
          )}
        </span>
      ),
    },
    {
      key: "joined",
      header: "Joined",
      className: "pr-6",
      render: (u) => (
        <span className="text-sm text-on-surface-variant">{formatDate(u.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (u) => (
        <div className="flex justify-end gap-1">
          <button
            type="button"
            aria-label={`Edit ${u.name}`}
            onClick={() => setModal({ mode: "edit", user: u })}
            className="rounded-lg p-2 text-outline transition-colors hover:bg-surface-low hover:text-primary"
          >
            <Icon name="pencil" className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${u.name}`}
            onClick={() => setModal({ mode: "delete", user: u })}
            className="rounded-lg p-2 text-outline transition-colors hover:bg-surface-low hover:text-destructive"
          >
            <Icon name="trash" className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6">
      <DataTable columns={columns} rows={users} keyFor={(u) => u.id} />

      {meta && (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          onChange={setPage}
        />
      )}

      {modal?.mode === "create" && (
        <Modal title="New User" onClose={() => setModal(null)}>
          <UserFormModal
            mode="create"
            onClose={() => setModal(null)}
            onSaved={handleSaved}
          />
        </Modal>
      )}

      {modal?.mode === "edit" && (
        <Modal title="Edit User" onClose={() => setModal(null)}>
          <UserFormModal
            mode="edit"
            user={modal.user}
            onClose={() => setModal(null)}
            onSaved={handleSaved}
          />
        </Modal>
      )}

      {modal?.mode === "delete" && (
        <Modal
          title="Delete User"
          onClose={() => setModal(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setModal(null)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => void handleDelete()} loading={deleting}>
                Delete User
              </Button>
            </>
          }
        >
          {deleteError && (
            <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <p className="text-sm text-on-surface-variant">
            Delete{" "}
            <span className="font-semibold text-on-surface">{modal.user.name}</span>? This
            permanently removes their account. This action can&apos;t be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
