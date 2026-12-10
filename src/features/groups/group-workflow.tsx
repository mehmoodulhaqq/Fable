
"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextArea, TextField } from "@/components/form-controls";

export function GroupWorkflow() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          (payload && typeof payload === "object"
            ? (payload as { error?: unknown }).error as string | undefined
            : undefined) ?? "Could not create the group.",
        );
      }

      const group =
        payload && typeof payload === "object"
          ? (payload as { group?: { id?: string } }).group
          : undefined;

      if (group?.id) {
        router.push(`/groups/${group.id}`);
      } else {
        setError("Could not read the new group. Try again.");
      }
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not create the group. Check your connection.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <button
        type="button"
        onClick={() => router.push("/chats")}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-foreground"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
          aria-hidden="true"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        Back to chats
      </button>

      <div className="mb-6 flex items-start gap-4">
        <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/25 bg-primary/10 text-primary">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-br from-primary/15 via-transparent to-violet-500/20"
          />

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="relative size-7"
            aria-hidden="true"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="10" cy="7" r="4" />
            <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>

        <div className="min-w-0">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Together on Fable
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Create a group
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Bring people together in one shared conversation. Create your
            group and give it an identity.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative isolate grid gap-6 overflow-hidden rounded-3xl border border-border/70 bg-surface p-5 shadow-2xl shadow-black/10 sm:gap-7 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-36 -z-10 size-80 rounded-full bg-primary/[0.08] blur-[100px]"
        />

        <section className="grid gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Group details
            </h2>
            <p className="mt-1 text-sm text-muted">
              Start with a name that everyone will recognize.
            </p>
          </div>

          <TextField
            label="Group name"
            name="name"
            autoComplete="off"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            maxLength={60}
            required
            hint={`${name.length}/60 characters`}
          />

          <div className="grid gap-2">
            <TextArea
              label="Description"
              name="description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setError(null);
              }}
              rows={4}
              maxLength={500}
            />
            <p className="text-right text-xs tabular-nums text-muted">
              {description.length}/500
            </p>
          </div>
        </section>

        <section className="grid gap-3 rounded-2xl border border-border/70 bg-background/40 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Preview
          </p>

          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-linear-to-br from-primary/15 to-violet-500/15 text-primary">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-6"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="10" cy="7" r="4" />
                <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {name.trim() || "Your group name"}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                {description.trim() || "Your group description will appear here."}
              </p>
            </div>
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm leading-relaxed text-danger"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/chats")}
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={submitting}
            disabled={!name.trim()}
            className="w-full sm:w-auto"
          >
            Create group
          </Button>
        </div>
      </form>
    </div>
  );
}
