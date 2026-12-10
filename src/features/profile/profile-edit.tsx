
"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextArea, TextField } from "@/components/form-controls";
import { ProfilePhotoField } from "@/features/profile/profile-photo-field";

export function ProfileEdit({
  displayName: initialDisplayName,
  username: initialUsername,
  description: initialDescription,
  avatarUrl: initialAvatarUrl,
}: {
  displayName: string;
  username: string | null;
  description: string | null;
  avatarUrl: string | null;
}) {
  const router = useRouter();

  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [username, setUsername] = useState(initialUsername ?? "");
  const [description, setDescription] = useState(initialDescription ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const cleanName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanName || cleanName.length > 40) {
      setError("Display name must be 1–40 characters.");
      return;
    }

    if (
      cleanUsername &&
      !/^[a-z0-9_]{3,24}$/.test(cleanUsername)
    ) {
      setError(
        "Username must be 3–24 lowercase letters, numbers, or underscores.",
      );
      return;
    }

    if (description.trim().length > 300) {
      setError("Description must be 300 characters or fewer.");
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: cleanName,
          username: cleanUsername || null,
          description: description.trim() || null,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          payload && typeof payload === "object"
            ? ((payload as { error?: unknown }).error as
                | string
                | undefined) ?? "Could not save your profile."
            : "Could not save your profile.",
        );
      }

      setSaved(true);
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not save your profile. Check your connection.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6">
        <button
          type="button"
          onClick={() => router.push("/profile")}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-foreground"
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
          Back to profile
        </button>

        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
              aria-hidden="true"
            >
              <path d="m15 5 4 4M4 20l4.2-.8L19 8.4a2.8 2.8 0 0 0-4-4L4.8 15.8 4 20Z" />
            </svg>
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Edit your profile
            </h1>
            <p className="mt-1 text-sm text-muted">
              Make your Fable identity your own.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative isolate grid gap-7 overflow-hidden rounded-3xl border border-border/70 bg-surface p-5 shadow-2xl shadow-black/10 sm:gap-8 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-36 -z-10 size-80 rounded-full bg-primary/[0.08] blur-[100px]"
        />

        <section className="grid gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Profile picture
            </h2>
            <p className="mt-1 text-sm text-muted">
              Choose an image that represents you.
            </p>
          </div>

          <ProfilePhotoField
            value={avatarUrl}
            name={displayName || "Profile"}
            onChanged={setAvatarUrl}
          />
        </section>

        <div className="h-px bg-border/70" />

        <section className="grid gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Personal information
            </h2>
            <p className="mt-1 text-sm text-muted">
              These details help people recognize you.
            </p>
          </div>

          <TextField
            label="Display name"
            name="displayName"
            autoComplete="name"
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
              setSaved(false);
              setError(null);
            }}
            maxLength={40}
            required
          />

          <TextField
            label="Username"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => {
              setUsername(
                event.target.value.toLowerCase().replace(/\s/g, ""),
              );
              setSaved(false);
              setError(null);
            }}
            minLength={3}
            maxLength={24}
            spellCheck={false}
            hint="3–24 lowercase letters, numbers, or underscores."
          />

          <div className="grid gap-2">
            <TextArea
              label="About you"
              name="description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setSaved(false);
                setError(null);
              }}
              maxLength={300}
              rows={4}
            />
            <p className="text-right text-xs tabular-nums text-muted">
              {description.length}/300
            </p>
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm leading-6 text-danger"
          >
            {error}
          </p>
        ) : null}

        {saved ? (
          <p
            role="status"
            className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary"
          >
            Your profile has been saved successfully.
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/profile")}
            disabled={saving}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={saving}
            className="w-full sm:w-auto"
          >
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
