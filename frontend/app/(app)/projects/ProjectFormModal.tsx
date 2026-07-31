"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import TextInput from "@/components/ui/TextInput";
import { ApiError } from "@/lib/api/client";
import { createProject, updateProject } from "@/lib/api/projects";
import type { Project } from "@/types/api";

interface ProjectFormModalProps {
  mode: "create" | "edit";
  project?: Project;
  onClose: () => void;
  onSaved: (project: Project) => void;
}

function extractFieldError(err: unknown, field: string): string | null {
  if (!(err instanceof ApiError) || !err.errors) return null;
  const node = (err.errors as Record<string, unknown>)[field] as
    | { errors?: string[] }
    | undefined;
  return node?.errors?.[0] ?? null;
}

export default function ProjectFormModal({
  mode,
  project,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(null);
    setFieldError(undefined);
  }, [mode, project?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldError(undefined);
    if (!name.trim()) {
      setFieldError("Project name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = { name: name.trim(), description: description.trim() || undefined };
      const saved =
        mode === "edit" && project
          ? await updateProject(project.id, payload)
          : await createProject(payload);
      onSaved(saved);
    } catch (err) {
      const field = extractFieldError(err, "name") ?? extractFieldError(err, "description");
      if (field) {
        setFieldError(field);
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
        label="Project name"
        name="name"
        placeholder="e.g. Sprint 24"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldError}
        required
      />
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-on-surface-variant">Description</span>
        <textarea
          name="description"
          rows={4}
          placeholder="What is this project about?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="resize-none rounded-lg border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {mode === "create" ? "Create Project" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
