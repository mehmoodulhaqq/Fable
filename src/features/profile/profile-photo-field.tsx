
"use client";

import { useEffect, useId, useState, type ChangeEvent } from "react";

import { Avatar } from "@/components/avatar";
import { Button } from "@/components/form-controls";

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function ProfilePhotoField({
  value,
  name,
  onChanged,
}: {
  value: string | null;
  name: string;
  onChanged?: (avatarUrl: string | null) => void;
}) {
  const inputId = useId();

  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [pending, setPending] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shownSrc = localPreview ?? value;

  useEffect(() => {
    return () => {
      if (localPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  function revokePreviewUrl(url: string | null) {
    if (url?.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }

  function clearLocalPreview() {
    revokePreviewUrl(localPreview);
    setLocalPreview(null);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || pending) return;

    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      return;
    }

    if (file.size === 0) {
      setError("Choose a nonempty image.");
      return;
    }

    if (file.size > MAX_PROFILE_IMAGE_BYTES) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    clearLocalPreview();
    setLocalPreview(objectUrl);
    setPending("upload");

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: form,
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          payload && typeof payload === "object"
            ? ((payload as { error?: unknown }).error as
                | string
                | undefined) ?? "Could not upload your picture."
            : "Could not upload your picture.",
        );
      }

      const avatarUrl =
        payload && typeof payload === "object"
          ? (payload as { avatarUrl?: unknown }).avatarUrl
          : null;

      if (typeof avatarUrl !== "string") {
        throw new Error("Could not read the uploaded picture.");
      }

      revokePreviewUrl(objectUrl);
      setLocalPreview(null);
      onChanged?.(avatarUrl);
    } catch (failure) {
      revokePreviewUrl(objectUrl);
      setLocalPreview(null);

      setError(
        failure instanceof Error
          ? failure.message
          : "Could not upload your picture. Try again.",
      );
    } finally {
      setPending(null);
    }
  }

  async function remove() {
    if (pending) return;

    setPending("remove");
    setError(null);

    try {
      const response = await fetch("/api/profile/avatar", {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);

        throw new Error(
          payload && typeof payload === "object"
            ? ((payload as { error?: unknown }).error as
                | string
                | undefined) ?? "Could not remove your picture."
            : "Could not remove your picture.",
        );
      }

      clearLocalPreview();
      onChanged?.(null);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not remove your picture. Try again.",
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <fieldset
      className="grid gap-4 rounded-2xl border border-border/70 bg-background/35 p-4 sm:p-5"
      aria-busy={pending !== null || undefined}
    >
      <legend className="sr-only">Profile picture</legend>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="relative shrink-0">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-full bg-primary/15 blur-xl"
          />

          <div className="relative rounded-full border-2 border-primary/30 p-1">
            <Avatar
              src={shownSrc}
              alt={name || "Profile"}
              size="xl"
            />
          </div>

          {pending === "upload" && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-background/75 backdrop-blur-sm">
              <span className="size-7 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
            </div>
          )}
        </div>

        <div className="grid min-w-0 flex-1 gap-2 text-center sm:text-left">
          <div>
            <p className="text-sm font-semibold text-foreground">
              {shownSrc ? "Your profile picture" : "Add a profile picture"}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Use a clear image so people can recognize you.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor={inputId}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-primary/30 bg-primary/10 px-4 text-sm font-semibold text-primary transition hover:bg-primary/15 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary has-disabled:pointer-events-none has-disabled:opacity-50"
            >
              {pending === "upload"
                ? "Uploading..."
                : shownSrc
                  ? "Change picture"
                  : "Choose picture"}

              <input
                id={inputId}
                name="profilePicture"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={pending !== null}
                onChange={(event) => void upload(event)}
                aria-describedby={`${inputId}-hint${error ? ` ${inputId}-error` : ""}`}
                aria-invalid={error ? true : undefined}
              />
            </label>

            {shownSrc && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void remove()}
                loading={pending === "remove"}
                disabled={pending === "upload"}
                className="w-full sm:w-auto"
              >
                Remove picture
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="h-px bg-border/60" />

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <p id={`${inputId}-hint`} className="text-xs text-muted">
          PNG, JPEG, or WebP
        </p>
        <p className="text-xs text-muted">
          Maximum file size: 5 MB
        </p>
      </div>

      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <p className="sr-only" aria-live="polite">
        {pending === "upload"
          ? "Uploading profile picture"
          : pending === "remove"
            ? "Removing profile picture"
            : ""}
      </p>
    </fieldset>
  );
}
