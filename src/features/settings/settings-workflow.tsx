"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, useState } from "react";

import { ConfirmDialog } from "@/components/dialogs";
import { Button } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import { readGuestProfile, writeGuestProfile } from "@/features/auth/auth-onboarding";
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

export function SettingsWorkflow({ isGuest = false }: { isGuest?: boolean }) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeId>(() => getStoredTheme());
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const guest = useSyncExternalStore(
    subscribe,
    readGuestProfile,
    guestServerSnapshot,
  );
  const [interests, setInterests] = useState<string[]>(guest?.interests ?? []);

  function handleThemeChange(next: ThemeId) {
    setTheme(next);
    applyTheme(next);
  }

  function toggleInterest(id: string) {
    setInterests((current) => {
      if (current.includes(id)) {
        const next = current.filter((item) => item !== id);
        persistInterests(next);
        return next;
      }
      if (current.length >= MAX_INTERESTS) {
        return current;
      }
      const next = [...current, id];
      persistInterests(next);
      return next;
    });
  }

  function persistInterests(next: string[]) {
    writeGuestProfile({
      displayName: guest?.displayName ?? "",
      interests: next,
      onboardingCompleted: guest?.onboardingCompleted ?? false,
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
    <section className="mx-auto w-full max-w-2xl p-4 sm:p-6 lg:p-8">
      <div className="grid gap-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

        <section className="grid gap-3 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">App theme</h2>
          <p className="text-xs text-muted">
            Saved on this device and applied everywhere.
          </p>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => handleThemeChange(option.id)}
                aria-pressed={theme === option.id}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                  theme === option.id
                    ? "border-primary bg-primary text-primary-contrast"
                    : "border-border bg-background text-foreground hover:bg-background/70",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <section className="grid gap-3 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">My interests</h2>
          <p className="text-xs text-muted">
            Pick up to {MAX_INTERESTS}. Used to tune your home feed.
          </p>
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
                    "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-contrast"
                      : "border-border bg-background text-foreground hover:bg-background/70",
                  )}
                >
                  {interest.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid gap-3 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">About</h2>
          <ul className="grid gap-2 text-sm text-muted">
            <li>
              <Link href="/settings/terms" className="hover:text-foreground">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/settings/support" className="hover:text-foreground">
                Support
              </Link>
            </li>
            <li>
              <Link href="/settings/about" className="hover:text-foreground">
                About Our App
              </Link>
            </li>
          </ul>
        </section>

        <section className="grid gap-3 rounded-lg border border-border bg-surface p-5">
          {isGuest ? (
            <>
              <h2 className="text-sm font-semibold text-foreground">
                Sign in to Fable
              </h2>
              <p className="text-xs leading-relaxed text-muted">
                Your guest chats and profile are saved to your Google account
                when you sign in — nothing is lost.
              </p>
              <GoogleSignInButton className="max-w-xs" />
            </>
          ) : (
            <>
              <h2 className="text-sm font-semibold text-foreground">Account</h2>
              <p className="text-xs leading-relaxed text-muted">
                Sign out of this device.
              </p>
              <div>
                <Button
                  variant="danger"
                  onClick={() => setConfirmLogout(true)}
                  disabled={loggingOut}
                >
                  Log Out
                </Button>
              </div>
            </>
          )}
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
    </section>
  );
}
