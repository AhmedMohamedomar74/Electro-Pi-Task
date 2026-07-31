"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useActionSlot } from "@/components/ui/action-slot";
import { useAuth } from "@/lib/auth";
import { deleteProject, listProjects } from "@/lib/api/projects";
import { ApiError } from "@/lib/api/client";
import type { PaginationMeta, Project } from "@/types/api";
import AvatarGroup from "@/components/ui/AvatarGroup";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ErrorBanner from "@/components/ui/ErrorBanner";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import { Icon } from "@/components/ui/Icon";
import ProjectFormModal from "./ProjectFormModal";

type ModalState =
  | { mode: "create" }
  | { mode: "edit"; project: Project }
  | { mode: "delete"; project: Project }
  | null;

const LIMIT = 20;

export default function ProjectsList() {
  const { user } = useAuth();
  const { setAction } = useActionSlot();
  const isAdmin = user?.role === "ADMIN";

  const [projects, setProjects] = useState<Project[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listProjects(targetPage, LIMIT);
      setProjects(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(page);
  }, [load, page]);

  useEffect(() => {
    if (isAdmin) {
      setAction(
        <Button
          onClick={() => setModal({ mode: "create" })}
          className="px-4 py-2"
        >
          <Icon name="plus" className="h-4 w-4" />
          New Project
        </Button>
      );
    }
    return () => setAction(null);
  }, [isAdmin, setAction]);

  const handleSaved = (saved: Project) => {
    setModal(null);
    if (modal?.mode === "edit") {
      setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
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
      await deleteProject(modal.project.id);
      setModal(null);
      setPage(1);
      void load(1);
    } catch (err) {
      setDeleteError(
        err instanceof ApiError ? err.message : "Could not delete the project."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading && projects.length === 0) {
    return (
      <div className="p-6">
        <LoadingSkeleton variant="card" count={6} />
      </div>
    );
  }

  if (error && projects.length === 0) {
    return (
      <div className="p-6">
        <ErrorBanner message={error} onRetry={() => void load(page)} />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <EmptyState
        icon="folder"
        title="No projects yet"
        description={
          isAdmin
            ? "Create your first project to start organizing tasks."
            : "Projects you're added to will appear here."
        }
        action={
          isAdmin ? (
            <Button onClick={() => setModal({ mode: "create" })}>
              <Icon name="plus" className="h-4 w-4" />
              Create First Project
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      <div className="p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="group flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Icon name="folder" className="h-5 w-5 text-primary" />
                </span>
                {isAdmin && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${project.name}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setModal({ mode: "edit", project });
                      }}
                      className="rounded-lg p-2 text-outline opacity-0 transition-all group-hover:opacity-100 hover:bg-surface-low hover:text-primary"
                    >
                      <Icon name="pencil" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${project.name}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setModal({ mode: "delete", project });
                      }}
                      className="rounded-lg p-2 text-outline opacity-0 transition-all group-hover:opacity-100 hover:bg-surface-low hover:text-destructive"
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h3 className="truncate font-semibold text-on-surface group-hover:text-primary">
                  {project.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-outline">
                  {project.description || "No description"}
                </p>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-outline-variant/50 pt-3">
                <AvatarGroup users={project.members.map((m) => m.user)} />
                <span className="text-xs font-semibold text-outline">
                  {project.members.length}{" "}
                  {project.members.length === 1 ? "member" : "members"}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {meta && (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onChange={(next) => setPage(next)}
          />
        )}
      </div>

      {modal?.mode === "create" && (
        <Modal title="New Project" onClose={() => setModal(null)}>
          <ProjectFormModal
            mode="create"
            onClose={() => setModal(null)}
            onSaved={handleSaved}
          />
        </Modal>
      )}

      {modal?.mode === "edit" && (
        <Modal title="Edit Project" onClose={() => setModal(null)}>
          <ProjectFormModal
            mode="edit"
            project={modal.project}
            onClose={() => setModal(null)}
            onSaved={handleSaved}
          />
        </Modal>
      )}

      {modal?.mode === "delete" && (
        <Modal
          title="Delete Project"
          onClose={() => setModal(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setModal(null)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => void handleDelete()} loading={deleting}>
                Delete Project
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
            <span className="font-semibold text-on-surface">{modal.project.name}</span>? This
            permanently removes the project and all of its tasks. This action can&apos;t be undone.
          </p>
        </Modal>
      )}
    </>
  );
}
