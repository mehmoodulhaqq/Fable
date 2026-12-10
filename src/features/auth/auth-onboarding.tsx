"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, IconButton } from "@/components/form-controls";
import {
  DISPLAY_NAME_MAX_LENGTH,
  INTERESTS,
  MAX_INTERESTS,
  ONBOARDING_STEPS,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { normalizeText, validateText } from "@/lib/validation";
import { clearGuestChatData, getOrCreateSessionId, listGuestConversations } from "@/lib/guest-chat";
import type { GuestProfile, ProfileSummary } from "@/types/domain";

const GUEST_PROFILE_KEY = "fable.guest.profile";

let cachedGuestRaw: string | null | undefined;
let cachedGuestProfile: GuestProfile | null = null;

function parseGuestProfile(raw: string): GuestProfile | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GuestProfile>;

    return {
      displayName:
        typeof parsed.displayName === "string" ? parsed.displayName : "",
      interests: Array.isArray(parsed.interests)
        ? parsed.interests.filter((value) => typeof value === "string")
        : [],
      onboardingCompleted: parsed.onboardingCompleted === true,
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function readGuestProfile(): GuestProfile | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_KEY);

    if (raw === cachedGuestRaw) {
      return cachedGuestProfile;
    }

    cachedGuestRaw = raw;
    cachedGuestProfile = raw ? parseGuestProfile(raw) : null;

    return cachedGuestProfile;
  } catch {
    return cachedGuestProfile;
  }
}

function subscribeToGuestProfile(callback: () => void): () => void {
  window.addEventListener("storage", callback);

  return () => window.removeEventListener("storage", callback);
}

function getGuestServerSnapshot(): GuestProfile | null {
  return null;
}

export function writeGuestProfile(profile: ProfileSummary): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      GUEST_PROFILE_KEY,
      JSON.stringify({ ...profile, updatedAt: new Date().toISOString() }),
    );
    cachedGuestRaw = undefined;
  } catch {
    // Storage can be unavailable in private browsing; the session continues.
  }
}

export function clearGuestProfile(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(GUEST_PROFILE_KEY);
    cachedGuestRaw = undefined;
  } catch {
    // Ignore storage failures; the data simply stays on this device.
  }
}

async function migrateGuestProfile(): Promise<void> {
  const guest = readGuestProfile();
  const sessionId = getOrCreateSessionId();
  const conversations = listGuestConversations(sessionId);

  if (
    (!guest || (!guest.displayName && guest.interests.length === 0)) &&
    conversations.length === 0
  ) {
    return;
  }

  try {
    const response = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guest: {
          displayName: guest?.displayName ?? "",
          interests: guest?.interests ?? [],
          guestSessionId: sessionId || undefined,
          conversations,
        },
      }),
    });

    if (response.ok) {
      // Only clear local data after the server confirms the migration.
      clearGuestProfile();
      clearGuestChatData();
    }
  } catch {
    // Keep the guest data so the migration can retry on the next sign-in.
  }
}

function readAuthErrorFromUrl(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

  return (
    query.get("error_description") ??
    hash.get("error_description") ??
    query.get("error") ??
    hash.get("error")
  );
}

export function LandingScreen() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState<"google" | "guest" | null>(null);
  const [error, setError] = useState<string | null>(readAuthErrorFromUrl);

  useEffect(() => {
    let cancelled = false;

    if (readAuthErrorFromUrl()) {
      window.history.replaceState(null, "", "/");
    }

    void (async () => {
      const hadAuthCode = new URLSearchParams(window.location.search).has(
        "code",
      );
      let supabase: ReturnType<typeof createClient>;

      try {
        supabase = createClient();
      } catch {
        if (!cancelled) {
          if (readGuestProfile()?.onboardingCompleted) {
            router.replace("/home");
          } else {
            setChecking(false);
          }
        }

        return;
      }

      const { data } = await supabase.auth.getSession();

      if (cancelled) {
        return;
      }

      if (data.session) {
        await migrateGuestProfile();

        if (!cancelled) {
          router.replace("/onboarding/1");
        }

        return;
      }

      if (hadAuthCode) {
        window.history.replaceState(null, "", "/");
        setError("Sign-in didn't complete. Please try again.");
        setChecking(false);
        return;
      }

      if (readGuestProfile()?.onboardingCompleted) {
        router.replace("/home");
        return;
      }

      setChecking(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleGoogle() {
    setError(null);
    setBusy("google");

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/` },
      });

      if (signInError) {
        setError(signInError.message);
        setBusy(null);
      }
    } catch {
      setError("Google sign-in is not available right now.");
      setBusy(null);
    }
  }

  function handleGuest() {
    setError(null);
    setBusy("guest");
    router.push(
      readGuestProfile()?.onboardingCompleted ? "/home" : "/onboarding/1",
    );
  }

  if (checking) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6">
        <span
          role="status"
          className="size-7 animate-spin rounded-full border-2 border-surface-raised border-t-primary"
        >
          <span className="sr-only">Loading Fable</span>
        </span>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 size-80 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <header className="flex items-center gap-2.5 px-6 pt-[max(1.75rem,env(safe-area-inset-top))]">
        <Image
          src="/brand/mark.svg"
          alt=""
          width={30}
          height={30}
          unoptimized
          priority
          className="size-[30px]"
        />
        <span className="text-sm font-semibold tracking-wide">Fable</span>
      </header>

      <section className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-9 px-6 py-10">
        <div
          aria-hidden="true"
          className="animate-scale-in relative mx-auto flex size-52 items-center justify-center"
        >
          <div className="absolute inset-0 rounded-full border border-line/70" />
          <div className="absolute inset-8 rounded-full border border-line/40" />
          <div className="absolute inset-10 rounded-full bg-primary/15 blur-2xl" />
          <span className="relative flex size-24 items-center justify-center rounded-[1.75rem] border border-line/60 bg-surface/80 shadow-2xl backdrop-blur">
            <Image
              src="/brand/mark.svg"
              alt=""
              width={48}
              height={48}
              unoptimized
              priority
              className="size-12"
            />
          </span>
          <span className="absolute -left-1 top-7 flex size-11 items-center justify-center rounded-full bg-linear-to-br from-primary to-accent text-sm font-semibold text-primary-contrast shadow-lg">
            M
          </span>
          <span className="absolute right-0 top-16 flex size-9 items-center justify-center rounded-full border border-line bg-surface-raised text-xs font-semibold text-foreground shadow-lg">
            K
          </span>
          <span className="absolute bottom-1 left-12 flex size-10 items-center justify-center rounded-full bg-accent/80 text-xs font-semibold text-primary-contrast shadow-lg">
            N
          </span>
        </div>

        <div className="grid gap-3 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-accent">
            Original AI characters
          </p>
          <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight">
            Step into a story that answers back.
          </h1>
          <p className="text-pretty text-sm leading-relaxed text-muted">
            Meet characters with their own voices, histories and moods. Start
            chatting in seconds — no account needed to explore.
          </p>
        </div>
      </section>

      <div className="relative mx-auto grid w-full max-w-md gap-3 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        ) : null}

        <Button
          size="lg"
          onClick={handleGoogle}
          loading={busy === "google"}
          disabled={busy !== null}
          className="w-full"
        >
          {busy === "google" ? null : <GoogleIcon className="size-5" />}
          Continue with Google
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={handleGuest}
          loading={busy === "guest"}
          disabled={busy !== null}
          className="w-full"
        >
          Explore as Guest
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted">
          Guest progress stays on this device until you sign in.
        </p>
      </div>
    </main>
  );
}

interface OnboardingFlowProps {
  step: number;
  profile: ProfileSummary | null;
  userId: string | null;
}

export function OnboardingFlow({ step, profile, userId }: OnboardingFlowProps) {
  const router = useRouter();
  const isRegistered = Boolean(userId);
  const guest = useSyncExternalStore(
    subscribeToGuestProfile,
    readGuestProfile,
    getGuestServerSnapshot,
  );
  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftInterests, setDraftInterests] = useState<string[] | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const displayName =
    draftName ?? profile?.displayName ?? guest?.displayName ?? "";
  const interests =
    draftInterests ??
    (profile?.interests.length ? profile.interests : (guest?.interests ?? []));

  useEffect(() => {
    if (!isRegistered && guest?.onboardingCompleted) {
      router.replace("/home");
    }
  }, [guest?.onboardingCompleted, isRegistered, router]);

  function persistDraft(
    nextName: string,
    nextInterests: string[],
    completed: boolean,
  ) {
    if (isRegistered) {
      return;
    }

    writeGuestProfile({
      displayName: normalizeText(nextName),
      interests: nextInterests,
      onboardingCompleted: completed,
    });
  }

  function goToStep(target: number) {
    router.push(`/onboarding/${target}`);
  }

  function handleNameContinue() {
    const message = validateText(displayName, {
      label: "Display name",
      required: true,
      maxLength: DISPLAY_NAME_MAX_LENGTH,
    });

    if (message) {
      setNameError(message);
      return;
    }

    setNameError(null);
    persistDraft(displayName, interests, false);

    goToStep(2);
  }

  function handleInterestsContinue() {
    persistDraft(displayName, interests, false);
    goToStep(3);
  }

  function toggleInterest(id: string) {
    const current = draftInterests ?? interests;
    const next = current.includes(id)
      ? current.filter((value) => value !== id)
      : current.length >= MAX_INTERESTS
        ? current
        : [...current, id];

    setDraftInterests(next);
    persistDraft(displayName, next, false);
  }

  async function handleFinish() {
    setError(null);

    const message = validateText(displayName, {
      label: "Display name",
      required: true,
      maxLength: DISPLAY_NAME_MAX_LENGTH,
    });

    if (message) {
      setNameError(message);
      goToStep(1);
      return;
    }

    if (!isRegistered || !userId) {
      persistDraft(displayName, interests, true);
      router.replace("/home");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();
      const { error: saveError } = await supabase.from("profiles").upsert(
        {
          id: userId,
          display_name: normalizeText(displayName),
          interests,
          onboarding_completed: true,
        },
        { onConflict: "id" },
      );

      if (saveError) {
        throw saveError;
      }

      router.replace("/home");
    } catch {
      setError("We couldn't save your profile. Please try again.");
      setSaving(false);
    }
  }

  const selectedInterests = INTERESTS.filter((interest) =>
    interests.includes(interest.id),
  );

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-28 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
      </div>

      <header className="flex items-center gap-4 px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {step > 1 ? (
          <IconButton label="Go back" onClick={() => goToStep(step - 1)}>
            <BackIcon className="size-5" />
          </IconButton>
        ) : (
          <IconButton label="Back to start" onClick={() => router.push("/")}>
            <BackIcon className="size-5" />
          </IconButton>
        )}
        <div className="flex flex-1 items-center gap-1.5">
          {Array.from({ length: ONBOARDING_STEPS }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                index < step ? "bg-primary" : "bg-surface",
              )}
            />
          ))}
        </div>
        <span className="w-11 text-right text-xs font-medium text-muted">
          {step}/{ONBOARDING_STEPS}
        </span>
      </header>

      <section
        key={step}
        className="animate-scale-in relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-7 px-6 py-10"
      >
        {step === 1 ? (
          <>
            <div className="grid gap-2">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-accent">
                Welcome to Fable
              </p>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight">
                What should we call you?
              </h1>
              <p className="text-sm leading-relaxed text-muted">
                This is how you appear across Fable. You can change it later.
              </p>
            </div>
            <div className="grid gap-1.5">
              <label
                htmlFor="onboarding-display-name"
                className="text-sm font-medium text-foreground"
              >
                Display name
              </label>
              <input
                id="onboarding-display-name"
                value={displayName}
                onChange={(event) => {
                  setDraftName(event.target.value);
                  persistDraft(event.target.value, interests, false);
                  setNameError(null);
                }}
                maxLength={DISPLAY_NAME_MAX_LENGTH}
                autoComplete="nickname"
                placeholder="e.g. Rowan Vale"
                aria-invalid={nameError ? true : undefined}
                aria-describedby={
                  nameError ? "onboarding-name-error" : undefined
                }
                className={cn(
                  "w-full min-h-12 rounded-xl border border-line bg-surface px-3.5 py-3 text-base text-foreground placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  nameError && "border-danger",
                )}
              />
              {nameError ? (
                <p
                  id="onboarding-name-error"
                  role="alert"
                  className="text-xs text-danger"
                >
                  {nameError}
                </p>
              ) : (
                <p className="text-xs text-muted">
                  {DISPLAY_NAME_MAX_LENGTH - normalizeText(displayName).length}{" "}
                  characters left
                </p>
              )}
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="grid gap-2">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-accent">
                Shape your world
              </p>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight">
                What stories pull you in?
              </h1>
              <p className="text-sm leading-relaxed text-muted">
                Pick up to {MAX_INTERESTS}. We use these to tune your home feed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((interest) => {
                const selected = interests.includes(interest.id);

                return (
                  <button
                    key={interest.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleInterest(interest.id)}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-contrast"
                        : "border-line bg-surface text-foreground hover:bg-surface-raised",
                    )}
                  >
                    {interest.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted">
              {interests.length} of {MAX_INTERESTS} selected
            </p>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="grid gap-2">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-accent">
                Ready
              </p>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight">
                Your story begins here.
              </h1>
              <p className="text-sm leading-relaxed text-muted">
                Here&rsquo;s how your profile looks. You can refine it anytime.
              </p>
            </div>
            <div className="rounded-3xl border border-line bg-surface/70 p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-14 items-center justify-center rounded-full bg-linear-to-br from-primary to-accent text-lg font-semibold text-primary-contrast">
                  {normalizeText(displayName).charAt(0).toUpperCase() || "?"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold">
                    {normalizeText(displayName) || "Your display name"}
                  </p>
                  <p className="text-xs text-muted">
                    {isRegistered ? "Google account" : "Guest on this device"}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {selectedInterests.length > 0 ? (
                  selectedInterests.map((interest) => (
                    <span
                      key={interest.id}
                      className="rounded-full bg-background px-3 py-1 text-xs font-medium text-accent"
                    >
                      {interest.label}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted">
                    No interests picked yet.
                  </span>
                )}
              </div>
            </div>
          </>
        ) : null}
      </section>

      <div className="relative mx-auto grid w-full max-w-md gap-2 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        ) : null}

        {step === 1 ? (
          <Button size="lg" onClick={handleNameContinue} className="w-full">
            Continue
          </Button>
        ) : null}

        {step === 2 ? (
          <>
            <Button
              size="lg"
              onClick={handleInterestsContinue}
              className="w-full"
            >
              Continue
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={() => {
                setDraftInterests([]);
                persistDraft(displayName, [], false);
                goToStep(3);
              }}
              className="w-full"
            >
              Skip for now
            </Button>
          </>
        ) : null}

        {step === 3 ? (
          <Button
            size="lg"
            onClick={handleFinish}
            loading={saving}
            className="w-full"
          >
            Start exploring
          </Button>
        ) : null}
      </div>
    </main>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.16-3.16C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

function BackIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
