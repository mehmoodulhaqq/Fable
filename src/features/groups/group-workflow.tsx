"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextField, TextArea } from "@/components/form-controls";

export function GroupWorkflow() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description.trim() || null,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          (payload && typeof payload === "object"
            ? ((payload as { error?: unknown }).error as string | undefined)
            : undefined) ?? "Could not create the group.",
        );
        return;
      }

      const group =
        payload && typeof payload === "object"
          ? (payload as { group?: { id?: string } }).group
          : undefined;

      if (group?.id) {
        router.push(`/groups/${group.id}`);
      }
    } catch {
      setError("Could not create the group. Check your connection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-sm mx-auto p-6 sm:p-8 lg:p-8 bg-surface rounded-lg border border-border">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Create group
        </h1>
        <p className="text-sm text-muted/70">
          Groups are for shared conversations with the same people.
        </p>
      </div>

      <div className="grid gap-3">
        <TextField
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          required
        />
        <TextArea
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" loading={submitting}>
        Create group
      </Button>
    </form>
  );
}