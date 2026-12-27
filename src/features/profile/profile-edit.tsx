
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
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-5 sm:mb-7">
        <button
          type="button"
          onClick={() => router.push("/profile")}
          className="group mb-5 inline-flex min-h-10 items-center gap-2 rounded-xl text-sm font-medium text-muted transition hover:text-foreground"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 transition-transform group-hover:-translate-x-0.5"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to profile
        </button>

        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="size-1.5 rounded-full bg-primary" />
            Account settings
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Edit profile
          </h1>

          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Personalize your identity and how others see you on Fable.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-xl shadow-black/5 sm:rounded-3xl"
      >
        <section className="p-4 sm:p-7">
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-foreground">
              Profile picture
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              This is how people will recognize you.
            </p>
          </div>

          <div className="flex justify-center rounded-2xl border border-border/60 bg-background/40 px-3 py-6 sm:py-8">
            <ProfilePhotoField
              value={avatarUrl}
              name={displayName || "Profile"}
              onChanged={setAvatarUrl}
            />
          </div>
        </section>

        <div className="h-px bg-border/70" />

        <section className="grid gap-5 p-4 sm:gap-6 sm:p-7">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Personal information
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Update your name, username, and introduction.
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

            <div className="flex justify-between gap-3">
              <span className="text-xs text-muted">
                A short introduction about yourself.
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted">
                {description.length}/300
              </span>
            </div>
          </div>
        </section>

        {error ? (
          <div className="px-4 pb-4 sm:px-7">
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm leading-relaxed text-danger"
            >
              {error}
            </p>
          </div>
        ) : null}

        {saved ? (
          <div className="px-4 pb-4 sm:px-7">
            <p
              role="status"
              className="rounded-xl border border-primary/20 bg-primary/10 px-3.5 py-3 text-sm text-primary"
            >
              Your profile has been saved successfully.
            </p>
          </div>
        ) : null}

        <div className="border-t border-border/70 bg-background/30 p-4 sm:px-7 sm:py-5">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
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
        </div>
      </form>
    </div>
  );
}
