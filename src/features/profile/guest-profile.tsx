"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { Button, TextField } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import { readGuestProfile, writeGuestProfile } from "@/features/auth/auth-onboarding";
import { INTERESTS } from "@/lib/constants";
import { normalizeText } from "@/lib/validation";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function serverSnapshot() {
  return null;
}

export function GuestProfileView() {
  const guest = useSyncExternalStore(subscribe, readGuestProfile, serverSnapshot);
  const [name, setName] = useState(guest?.displayName ?? "");
  const [saved, setSaved] = useState(false);

  const displayName = guest?.displayName?.trim() || "Guest";
  const interests = guest?.interests ?? [];

  function handleSave() {
    writeGuestProfile({
      displayName: normalizeText(name),
      interests,
      onboardingCompleted: guest?.onboardingCompleted ?? false,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  }

  return (
    <section className="mx-auto w-full max-w-2xl p-4 sm:p-6 lg:p-8">
      <div className="grid gap-6 rounded-lg border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-full bg-linear-to-br from-primary to-accent text-2xl font-semibold text-primary-contrast">
            {displayName.charAt(0).toUpperCase()}
          </span>
          <div className="grid gap-0.5">
            <h1 className="text-2xl font-semibold tracking-tight">{displayName}</h1>
            <p className="text-sm text-muted">Guest on this device</p>
          </div>
        </div>

        <div className="grid gap-2">
          <h2 className="text-sm font-semibold text-foreground">Interests</h2>
          {interests.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {interests.map((id) => {
                const interest = INTERESTS.find((item) => item.id === id);
                return interest ? (
                  <span
                    key={id}
                    className="rounded-full bg-background px-3 py-1 text-xs font-medium text-accent"
                  >
                    {interest.label}
                  </span>
                ) : null;
              })}
            </div>
          ) : (
            <p className="text-sm text-muted">No interests picked yet.</p>
          )}
        </div>

        <div className="grid gap-2">
          <h2 className="text-sm font-semibold text-foreground">Edit display name</h2>
          <TextField
            label="Display name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
          />
          <div>
            <Button onClick={handleSave} disabled={!name.trim()}>
              {saved ? "Saved" : "Save name"}
            </Button>
          </div>
        </div>

        <div className="grid gap-2 rounded-lg border border-border bg-background/40 p-4">
          <p className="text-sm font-medium text-foreground">
            Keep your conversations everywhere
          </p>
          <p className="text-xs leading-relaxed text-muted">
            Signing in saves your guest chats to your account. You keep every
            conversation.
          </p>
          <GoogleSignInButton className="max-w-xs" />
          <Link
            href="/chats"
            className="mt-1 text-sm font-medium text-primary hover:underline"
          >
            View my guest chats
          </Link>
        </div>
      </div>
    </section>
  );
}
