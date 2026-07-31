"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import TextInput from "@/components/ui/TextInput";
import { ApiError } from "@/lib/api/client";
import { createUser, updateUser } from "@/lib/api/users";
import type { Role, User } from "@/types/api";

interface UserFormModalProps {
  mode: "create" | "edit";
  user?: User;
  onClose: () => void;
  onSaved: (user: User) => void;
}

function extractFieldError(err: unknown, field: string): string | null {
  if (!(err instanceof ApiError) || !err.errors) return null;
  const node = (err.errors as Record<string, unknown>)[field] as
    | { errors?: string[] }
    | undefined;
  return node?.errors?.[0] ?? null;
}

const selectClass =
  "w-full rounded-lg border border-border bg-surface px-4 py-3 text-base text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";

export default function UserFormModal({ mode, user, onClose, onSaved }: UserFormModalProps) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(user?.role ?? "MEMBER");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(null);
    setFieldErrors({});
  }, [mode, user?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    if (!name.trim()) {
      setFieldErrors((prev) => ({ ...prev, name: "Name is required." }));
    }
    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: "Email is required." }));
    }
    if (mode === "create" && !password) {
      setFieldErrors((prev) => ({ ...prev, password: "Password is required." }));
    }
    if (!name.trim() || !email.trim() || (mode === "create" && !password)) return;

    setSaving(true);
    try {
      const saved =
        mode === "edit" && user
          ? await updateUser(user.id, { name: name.trim(), email: email.trim(), role })
          : await createUser({
              name: name.trim(),
              email: email.trim(),
              password,
              role,
            });
      onSaved(saved);
    } catch (err) {
      const fields = ["name", "email", "password"] as const;
      const found = fields
        .map((f) => [f, extractFieldError(err, f)] as const)
        .find(([, message]) => message !== null);
      if (found) {
        const [f, message] = found;
        setFieldErrors((prev) => ({ ...prev, [f]: message! }));
      } else {
        setError(
          err instanceof ApiError ? err.message : "Something went wrong. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <TextInput
        label="Name"
        name="name"
        placeholder="e.g. Alex Rivera"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldErrors.name}
        required
      />
      <TextInput
        label="Email"
        name="email"
        type="email"
        placeholder="alex@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
        required
      />
      {mode === "create" && (
        <TextInput
          label="Password"
          name="password"
          type="password"
          placeholder="Minimum 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          required
        />
      )}
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-foreground">Role</span>
        <select
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className={selectClass}
        >
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Admin</option>
        </select>
      </label>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {mode === "create" ? "Create User" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
