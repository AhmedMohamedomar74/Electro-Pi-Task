"use client";

import { useEffect, useMemo, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import { addProjectMember } from "@/lib/api/projects";
import { listUsers } from "@/lib/api/users";
import type { Project, User } from "@/types/api";

interface AddMemberModalProps {
  project: Project;
  onClose: () => void;
  onAdded: (user: User) => void;
}

export default function AddMemberModal({ project, onClose, onAdded }: AddMemberModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listUsers(1, 100)
      .then((res) => {
        if (!cancelled) setUsers(res.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Could not load users.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const memberIds = useMemo(() => new Set(project.members.map((m) => m.userId)), [project]);

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => !memberIds.has(u.id))
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, memberIds, query]);

  const handleAdd = async (user: User) => {
    setAddingId(user.id);
    setError(null);
    try {
      await addProjectMember(project.id, user.id);
      onAdded(user);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not add this member. Please try again."
      );
      setAddingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <label className="relative block">
        <span className="sr-only">Search users</span>
        <input
          type="text"
          placeholder="Search by name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-outline-variant bg-surface px-4 py-3 pr-10 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </label>

      <div className="flex max-h-[320px] flex-col gap-2 overflow-y-auto">
        {loading && (
          <p className="py-8 text-center text-sm text-on-surface-variant">Loading users...</p>
        )}
        {!loading && candidates.length === 0 && (
          <p className="py-8 text-center text-sm text-on-surface-variant">
            {query ? "No matching users." : "Everyone is already a member."}
          </p>
        )}
        {candidates.map((user) => (
          <div
            key={user.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant/60 bg-surface px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={user.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">{user.name}</p>
                <p className="truncate text-xs text-outline">{user.email}</p>
              </div>
            </div>
            <Button
              variant="secondary"
              className="shrink-0 px-3 py-1.5"
              disabled={addingId === user.id}
              onClick={() => void handleAdd(user)}
            >
              {addingId === user.id ? "Adding..." : "Add"}
            </Button>
          </div>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}
