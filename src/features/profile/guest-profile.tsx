
"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Avatar } from "@/components/avatar";
import { Button, TextField } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import {
  readGuestProfile,
  writeGuestProfile,
} from "@/features/auth/auth-onboarding";
import { INTERESTS } from "@/lib/constants";
import { normalizeText } from "@/lib/validation";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function serverSnapshot() {
  return null;
}

function SparkleIcon() {
  return (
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
      <path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z" />
    </svg>
  );
}

export function GuestProfileView() {
  const guest = useSyncExternalStore(
    subscribe,
    readGuestProfile,
    serverSnapshot,
  );

  const [name, setName] = useState(guest?.displayName ?? "");
  const [saved, setSaved] = useState(false);

  const displayName = guest?.displayName?.trim() || "Guest";
  const interests = guest?.interests ?? [];

  useEffect(() => {
    setName(guest?.displayName ?? "");
  }, [guest?.displayName]);

  function handleSave() {
    const cleanName = normalizeText(name);

    if (!cleanName.trim()) return;

    writeGuestProfile({
      displayName: cleanName,
      interests,
      onboardingCompleted: guest?.onboardingCompleted ?? false,
    });

    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="relative isolate overflow-hidden rounded-3xl border border-border/70 bg-surface shadow-2xl shadow-black/10">
        {/* Ambient profile background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -right-24 -top-36 size-80 rounded-full bg-primary/10 blur-[100px]" />
          <div className="absolute -left-28 top-52 size-72 rounded-full bg-violet-500/[0.07] blur-[100px]" />
        </div>

        {/* Profile header */}
        <header className="relative border-b border-border/70 px-5 pb-6 pt-7 sm:px-8 sm:pb-8 sm:pt-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <div className="relative mx-auto sm:mx-0">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-full bg-primary/15 blur-xl"
              />
              <Avatar
                alt={displayName}
                size="xl"
                className="relative size-24 border-2 border-primary/30 text-2xl sm:size-28"
              />
              <span className="absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full border-4 border-surface bg-primary text-primary-contrast">
                <SparkleIcon />
              </span>
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                Guest profile
              </div>

              <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {displayName}
              </h1>

              <p className="mt-2 text-sm leading-6 text-muted">
                Your personal space on Fable. Your guest data is currently
                stored on this device.
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-7 p-5 sm:gap-8 sm:p-8">
          {/* Interests */}
          <section className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Your interests
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Used to personalize your Fable experience.
                </p>
              </div>

              <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium tabular-nums text-muted">
                {interests.length} selected
              </span>
            </div>

            {interests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {interests.map((id) => {
                  const interest = INTERESTS.find(
                    (item) => item.id === id,
                  );

                  return interest ? (
                    <span
                      key={id}
                      className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/[0.07] px-3.5 py-2 text-xs font-medium text-foreground"
                    >
                      <span className="size-1.5 rounded-full bg-primary" />
                      {interest.label}
                    </span>
                  ) : null;
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-background/40 px-4 py-6 text-center">
                <p className="text-sm text-muted">
                  No interests picked yet.
                </p>
              </div>
            )}
          </section>

          {/* Display name editor */}
          <section className="grid gap-4 rounded-2xl border border-border/70 bg-background/35 p-4 sm:p-5">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Personalize your profile
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Choose the name you want other people to see.
              </p>
            </div>

            <TextField
              label="Display name"
              name="displayName"
              autoComplete="nickname"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
              }}
              maxLength={40}
              placeholder="Your name"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">
                Up to 40 characters.
              </p>

              <Button
                onClick={handleSave}
                disabled={!name.trim()}
                className="w-full sm:w-auto"
              >
                {saved ? "Saved successfully" : "Save changes"}
              </Button>
            </div>

            <span className="sr-only" aria-live="polite">
              {saved ? "Your display name has been saved." : ""}
            </span>
          </section>

          {/* Account upgrade */}
          <section className="relative isolate overflow-hidden rounded-2xl border border-primary/20 bg-surface-raised/60 p-5 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-primary/10 blur-[80px]"
            />

            <div className="flex items-start gap-3">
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
                  <path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
                  <path d="M12 8v8M8 12h8" />
                </svg>
              </div>

              <div className="min-w-0">
                <h2 className="text-base font-semibold text-foreground">
                  Take your Fable experience with you
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Create an account to keep your conversations and access
                  your experience across devices.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <GoogleSignInButton className="w-full" />

              <Link
                href="/chats"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-background/50 px-4 text-sm font-medium text-foreground transition hover:border-primary/30 hover:bg-background"
              >
                View my guest conversations
              </Link>
            </div>

            <p className="mt-3 text-center text-[11px] leading-5 text-muted">
              Your guest conversations can be migrated when you sign in.
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
