
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, useState } from "react";

import { ConfirmDialog } from "@/components/dialogs";
import { Button } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import {
  readGuestProfile,
  writeGuestProfile,
} from "@/features/auth/auth-onboarding";
import { INTERESTS, MAX_INTERESTS } from "@/lib/constants";
import { applyTheme, getStoredTheme, THEMES } from "@/lib/theme";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { ThemeId } from "@/types/domain";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function guestServerSnapshot() {
  return null;
}

export function SettingsWorkflow({
  isGuest = false,
}: {
  isGuest?: boolean;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeId>(() => getStoredTheme());
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const guest = useSyncExternalStore(
    subscribe,
    readGuestProfile,
    guestServerSnapshot,
  );

  const [interests, setInterests] = useState<string[]>(
    guest?.interests ?? [],
  );

  function handleThemeChange(next: ThemeId) {
    setTheme(next);
    applyTheme(next);
  }

  function persistInterests(next: string[]) {
    writeGuestProfile({
      displayName: guest?.displayName ?? "",
      interests: next,
      onboardingCompleted: guest?.onboardingCompleted ?? false,
    });
  }

  function toggleInterest(id: string) {
    setInterests((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < MAX_INTERESTS
          ? [...current, id]
          : current;

      if (next !== current) {
        persistInterests(next);
      }

      return next;
    });
  }

  async function handleLogout() {
    setLoggingOut(true);

    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Preferences
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Settings
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
          Make Fable feel like yours. Manage your appearance, interests, and
          account preferences.
        </p>
      </div>

      <div className="grid gap-5">
        {/* Appearance */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="size-5"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 3v18M12 3a9 9 0 0 1 0 18" />
                </svg>
              </div>
              <div>
                <h2 className="font-semibold text-foreground">Appearance</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Choose the atmosphere of your Fable experience.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-foreground">
                Color theme
              </p>
              <span className="text-xs text-muted">Saved on this device</span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEMES.map((option) => {
                const active = theme === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleThemeChange(option.id)}
                    aria-pressed={active}
                    className={cn(
                      "group flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-3 text-left text-sm font-medium transition-all duration-200",
                      active
                        ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                        : "border-border bg-background text-muted hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    <span>{option.label}</span>
                    {active ? (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-contrast">
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          className="size-3"
                          aria-hidden="true"
                        >
                          <path
                            d="m3.5 8 3 3 6-6"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    ) : (
                      <span className="size-2 rounded-full bg-muted/40 transition-colors group-hover:bg-primary/60" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interests */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="size-5"
                  aria-hidden="true"
                >
                  <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
                </svg>
              </div>
              <div>
                <h2 className="font-semibold text-foreground">
                  My interests
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Personalize the characters and stories you discover.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-foreground">
                Choose your interests
              </p>
              <span className="rounded-full bg-background px-3 py-1 text-xs font-medium text-muted">
                {interests.length}/{MAX_INTERESTS} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((interest) => {
                const active = interests.includes(interest.id);

                return (
                  <button
                    key={interest.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleInterest(interest.id)}
                    className={cn(
                      "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200",
                      active
                        ? "border-primary bg-primary text-primary-contrast shadow-sm shadow-primary/10"
                        : "border-border bg-background text-muted hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {active && (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        className="size-3.5"
                        aria-hidden="true"
                      >
                        <path
                          d="m3.5 8 3 3 6-6"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                    {interest.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Your selections help tune your home feed. You can change them
              whenever you like.
            </p>
          </div>
        </section>

        {/* About */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="size-5"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5m0-8h.01" />
                </svg>
              </div>
              <div>
                <h2 className="font-semibold text-foreground">About Fable</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Helpful information and support.
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-border px-5 sm:px-6">
            {[
              {
                href: "/settings/terms",
                label: "Terms & Conditions",
                description: "Read the terms of using Fable.",
              },
              {
                href: "/settings/support",
                label: "Support",
                description: "Get help with something.",
              },
              {
                href: "/settings/about",
                label: "About Our App",
                description: "Learn more about Fable.",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex min-h-[68px] items-center justify-between gap-4 py-3 transition-colors"
              >
                <span>
                  <span className="block text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                    {item.label}
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {item.description}
                  </span>
                </span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-1 group-hover:text-primary"
                  aria-hidden="true"
                >
                  <path
                    d="m9 18 6-6-6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            ))}
          </div>
        </section>

        {/* Account */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="p-5 sm:p-6">
            {isGuest ? (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        className="size-4"
                        aria-hidden="true"
                      >
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <h2 className="font-semibold text-foreground">
                      Your account
                    </h2>
                  </div>
                  <p className="text-sm leading-relaxed text-muted">
                    Sign in to save your guest chats and profile to your
                    Google account, so you can keep them when you switch
                    devices.
                  </p>
                </div>
                <GoogleSignInButton className="w-full shrink-0 sm:w-auto" />
              </div>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-foreground">Account</h2>
                  <p className="mt-1 text-sm text-muted">
                    Sign out of your Fable account on this device.
                  </p>
                </div>
                <Button
                  variant="danger"
                  onClick={() => setConfirmLogout(true)}
                  disabled={loggingOut}
                >
                  Log Out
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Log out?"
        description="You can sign back in with Google at any time."
        confirmLabel="Log Out"
        destructive
        onConfirm={handleLogout}
      />
    </main>
  );
}
