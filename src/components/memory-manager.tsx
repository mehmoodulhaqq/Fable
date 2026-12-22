
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
  Brain,
} from "lucide-react";

import type {
  Memory,
  MemoryKind,
} from "@/server/services/memory-service";

interface MemoryManagerProps {
  characterId: string;
  initialMemories: Memory[];
}

const MEMORY_TYPES: {
  value: MemoryKind;
  label: string;
  description: string;
}[] = [
  {
    value: "preference",
    label: "Preference",
    description: "Things the user likes, dislikes, or prefers.",
  },
  {
    value: "event",
    label: "Event",
    description: "Important events and shared experiences.",
  },
  {
    value: "backstory",
    label: "Backstory",
    description: "Personal background and recurring context.",
  },
];

function getKindLabel(kind: MemoryKind): string {
  return MEMORY_TYPES.find((item) => item.value === kind)?.label ?? kind;
}

export function MemoryManager({
  characterId,
  initialMemories,
}: MemoryManagerProps) {
  const [memories, setMemories] = useState(initialMemories);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<MemoryKind>("preference");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setIsAdding(false);
    setEditingId(null);
    setKind("preference");
    setContent("");
    setError("");
  }

  function startEditing(memory: Memory) {
    setIsAdding(false);
    setEditingId(memory.id);
    setKind(memory.kind);
    setContent(memory.content);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent) {
      setError("Please enter some memory content.");
      return;
    }

    if (trimmedContent.length > 1000) {
      setError("Memory content must be 1,000 characters or fewer.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const isEditing = Boolean(editingId);

      const response = await fetch("/api/memories", {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isEditing
            ? {
                memoryId: editingId,
                kind,
                content: trimmedContent,
              }
            : {
                characterId,
                kind,
                content: trimmedContent,
              },
        ),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not save this memory.");
      }

      const savedMemory = result.memory as Memory;

      setMemories((current) =>
        isEditing
          ? current.map((memory) =>
              memory.id === savedMemory.id ? savedMemory : memory,
            )
          : [savedMemory, ...current],
      );

      resetForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(memoryId: string) {
    const confirmed = window.confirm(
      "Delete this memory? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingId(memoryId);
    setError("");

    try {
      const response = await fetch("/api/memories", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ memoryId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not delete this memory.");
      }

      setMemories((current) =>
        current.filter((memory) => memory.id !== memoryId),
      );

      if (editingId === memoryId) {
        resetForm();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const showForm = isAdding || Boolean(editingId);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted">
            {memories.length} saved{" "}
            {memories.length === 1 ? "memory" : "memories"}
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={() => {
              setIsAdding(true);
              setError("");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Plus className="size-4" />
            Add memory
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="text-lg font-semibold">
              {editingId ? "Edit memory" : "Add a memory"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              Add a detail this character should remember across conversations.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="memory-kind"
                className="mb-2 block text-sm font-medium"
              >
                Memory type
              </label>

              <select
                id="memory-kind"
                value={kind}
                onChange={(event) =>
                  setKind(event.target.value as MemoryKind)
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none transition focus:border-primary"
              >
                {MEMORY_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-xs text-muted">
                {
                  MEMORY_TYPES.find((item) => item.value === kind)
                    ?.description
                }
              </p>
            </div>

            <div>
              <label
                htmlFor="memory-content"
                className="mb-2 block text-sm font-medium"
              >
                Memory content
              </label>

              <textarea
                id="memory-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="For example: The user prefers thoughtful, detailed conversations."
                rows={4}
                maxLength={1000}
                className="w-full resize-y rounded-xl border border-border bg-background px-3 py-3 text-sm leading-relaxed outline-none transition placeholder:text-muted/60 focus:border-primary"
              />

              <p className="mt-1 text-right text-xs text-muted">
                {content.length}/1000
              </p>
            </div>

            {error && (
              <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="size-4" />
                {isSaving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Save memory"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-surface-hover disabled:opacity-50"
              >
                <X className="size-4" />
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {error && !showForm && (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
        </p>
      )}

      {memories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/40 px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Brain className="size-6" />
          </div>

          <h2 className="text-base font-semibold">No memories yet</h2>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Important details will appear here as they are saved. You can also
            add memories yourself.
          </p>

          {!showForm && (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <Plus className="size-4" />
              Create first memory
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {memories.map((memory) => (
            <article
              key={memory.id}
              className="group rounded-2xl border border-border bg-surface p-4 transition hover:border-primary/30 sm:p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                    {getKindLabel(memory.kind)}
                  </span>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
                    {memory.content}
                  </p>

                  <p className="mt-3 text-xs text-muted">
                    Updated{" "}
                    {new Date(memory.updatedAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEditing(memory)}
                    aria-label="Edit memory"
                    title="Edit memory"
                    className="rounded-lg p-2 text-muted transition hover:bg-primary/10 hover:text-primary"
                  >
                    <Pencil className="size-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(memory.id)}
                    disabled={deletingId === memory.id}
                    aria-label="Delete memory"
                    title="Delete memory"
                    className="rounded-lg p-2 text-muted transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>

              {deletingId === memory.id && (
                <p className="mt-3 text-xs text-muted">Deleting memory...</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
