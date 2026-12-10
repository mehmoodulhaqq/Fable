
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
import {
  clearGuestChatData,
  getOrCreateSessionId,
  listGuestConversations,
} from "@/lib/guest-chat";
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
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_KEY);

    if (raw === cachedGuestRaw) return cachedGuestProfile;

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
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      GUEST_PROFILE_KEY,
      JSON.stringify({ ...profile, updatedAt: new Date().toISOString() }),
    );
    cachedGuestRaw = undefined;
  } catch {
    // Storage can be unavailable in private browsing.
  }
}

export function clearGuestProfile(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(GUEST_PROFILE_KEY);
    cachedGuestRaw = undefined;
  } catch {
    // Ignore storage failures.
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
      clearGuestProfile();
      clearGuestChatData();
    }
  } catch {
    // Keep guest data so migration can retry on the next sign-in.
  }
}

function readAuthErrorFromUrl(): string | null {
  if (typeof window === "undefined") return null;

  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

  return (
    query.get("error_description") ??
    hash.get("error_description") ??
    query.get("error") ??
    hash.get("error")
  );
}

/**
 * Shared visual atmosphere for the landing and onboarding screens.
 * CSS-only effects: no WebGL, canvas, or animation dependencies.
 */
function FableAtmosphere() {
  return (
    <>
      <style>{`
        @keyframes fable-float {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(0, -15px, 0) rotate(2deg); }
        }

        @keyframes fable-float-reverse {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(0, 13px, 0) rotate(-3deg); }
        }

        @keyframes fable-orbit {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes fable-orbit-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }

        @keyframes fable-glow {
          0%, 100% { opacity: .45; transform: scale(.95); }
          50% { opacity: .9; transform: scale(1.08); }
        }

        @keyframes fable-pulse {
          0%, 100% { opacity: .35; }
          50% { opacity: .8; }
        }

        @keyframes fable-enter {
          from { opacity: 0; transform: translateY(18px) scale(.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes fable-shimmer {
          0% { background-position: 180% 0; }
          100% { background-position: -180% 0; }
        }

        .fable-float {
          animation: fable-float 7s ease-in-out infinite;
        }

        .fable-float-reverse {
          animation: fable-float-reverse 8s ease-in-out infinite;
        }

        .fable-orbit {
          animation: fable-orbit 32s linear infinite;
        }

        .fable-orbit-reverse {
          animation: fable-orbit-reverse 25s linear infinite;
        }

        .fable-glow {
          animation: fable-glow 6s ease-in-out infinite;
        }

        .fable-pulse {
          animation: fable-pulse 4s ease-in-out infinite;
        }

        .fable-enter {
          animation: fable-enter .65s cubic-bezier(.2,.75,.25,1) both;
        }

        .fable-shimmer {
          background-size: 200% 100%;
          animation: fable-shimmer 5s ease-in-out infinite;
        }

        .fable-perspective {
          perspective: 1000px;
        }

        .fable-orb {
          transform-style: preserve-3d;
          box-shadow:
            inset -18px -22px 45px rgb(8 13 27 / 55%),
            inset 12px 12px 35px rgb(255 255 255 / 12%),
            0 0 55px rgb(139 92 246 / 30%),
            0 0 110px rgb(34 211 238 / 12%);
        }

        .fable-glass {
          border: 1px solid rgb(177 190 255 / 16%);
          background: linear-gradient(
            145deg,
            rgb(27 37 67 / 78%),
            rgb(12 19 38 / 76%)
          );
          box-shadow:
            0 20px 60px rgb(0 0 0 / 22%),
            inset 0 1px 0 rgb(255 255 255 / 7%);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }

        .fable-grid {
          background-image:
            linear-gradient(rgb(139 92 246 / 5%) 1px, transparent 1px),
            linear-gradient(90deg, rgb(139 92 246 / 5%) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: linear-gradient(to bottom, black, transparent 90%);
        }

        @media (prefers-reduced-motion: reduce) {
          .fable-float,
          .fable-float-reverse,
          .fable-orbit,
          .fable-orbit-reverse,
          .fable-glow,
          .fable-pulse,
          .fable-enter,
          .fable-shimmer {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="fable-grid absolute inset-0 opacity-70" />

        <div className="fable-glow absolute -left-48 -top-48 size-[32rem] rounded-full bg-primary/15 blur-[110px]" />

        <div className="fable-pulse absolute -right-40 top-[20%] size-[30rem] rounded-full bg-accent/10 blur-[120px]" />

        <div className="absolute -bottom-64 left-[30%] size-[35rem] rounded-full bg-blue-600/10 blur-[130px]" />

        <div className="fable-float absolute left-[8%] top-[22%] size-2 rounded-full bg-accent shadow-[0_0_18px_4px_rgba(34,211,238,.35)]" />

        <div className="fable-float-reverse absolute right-[12%] top-[35%] size-1.5 rounded-full bg-primary shadow-[0_0_20px_5px_rgba(139,92,246,.4)]" />

        <div className="fable-float absolute bottom-[22%] right-[28%] size-2 rounded-full bg-blue-400 shadow-[0_0_20px_5px_rgba(96,165,250,.35)]" />
      </div>
    </>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] shadow-lg">
        <Image
          src="/brand/mark.svg"
          alt=""
          width={23}
          height={23}
          unoptimized
          priority
          className="size-[23px]"
        />
        <span className="absolute -right-1 -top-1 size-2 rounded-full bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,.7)]" />
      </span>
      <span className="text-base font-bold tracking-[0.12em] text-foreground">
        FABLE
      </span>
    </div>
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

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m12 2 2.1 6.1L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-1.9L12 2Z" />
      <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
    </svg>
  );
}

function LandingArtwork() {
  return (
    <div className="fable-perspective relative mx-auto flex aspect-square w-full max-w-[540px] items-center justify-center">
      <div className="absolute inset-[9%] rounded-full border border-white/[0.07]" />
      <div className="absolute inset-[17%] rounded-full border border-dashed border-primary/20" />
      <div className="absolute inset-[26%] rounded-full border border-white/[0.06]" />

      <div className="fable-orbit absolute inset-[7%]">
        <span className="absolute left-[14%] top-[17%] size-3 rounded-full bg-accent shadow-[0_0_22px_5px_rgba(34,211,238,.45)]" />
        <span className="absolute bottom-[18%] right-[14%] size-2 rounded-full bg-primary shadow-[0_0_18px_5px_rgba(139,92,246,.55)]" />
      </div>

      <div className="fable-orbit-reverse absolute inset-[18%]">
        <span className="absolute right-[8%] top-[42%] size-2 rounded-full bg-blue-400 shadow-[0_0_18px_5px_rgba(96,165,250,.55)]" />
      </div>

      <div className="fable-glow absolute size-[65%] rounded-full bg-primary/20 blur-[65px]" />

      <div className="fable-float relative flex size-[47%] items-center justify-center">
        <div className="absolute inset-0 rounded-[36%] bg-gradient-to-br from-violet-500/30 via-blue-500/20 to-cyan-400/25 blur-2xl" />

        <div className="fable-orb relative flex size-full items-center justify-center overflow-hidden rounded-[36%] border border-white/20 bg-gradient-to-br from-[#7250D9] via-[#344EAB] to-[#0E9DBA]">
          <div className="absolute -left-[25%] -top-[15%] size-[85%] rounded-full bg-white/20 blur-3xl" />
          <div className="absolute -bottom-[30%] -right-[20%] size-[90%] rounded-full bg-cyan-300/40 blur-3xl" />

          <div className="absolute inset-[12%] rounded-[35%] border border-white/20" />
          <div className="absolute inset-[25%] rounded-[35%] border border-white/15" />

          <Image
            src="/brand/mark.svg"
            alt=""
            width={90}
            height={90}
            unoptimized
            priority
            className="relative z-10 size-[30%] drop-shadow-[0_0_25px_rgba(255,255,255,.45)]"
          />

          <span className="absolute right-[17%] top-[19%] size-2 rounded-full bg-white shadow-[0_0_15px_5px_rgba(255,255,255,.5)]" />
          <span className="absolute bottom-[18%] left-[19%] size-1.5 rounded-full bg-cyan-100 shadow-[0_0_15px_5px_rgba(255,255,255,.5)]" />
        </div>
      </div>

      {/* Floating character concept cards */}
      <div className="fable-float absolute left-[0%] top-[19%] z-20 w-[37%] max-w-[170px] rounded-2xl p-3 fable-glass">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-400 to-violet-600 text-sm font-bold text-white shadow-lg">
            M
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">Mysterious</p>
            <p className="text-[10px] text-white/55">A new connection</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          <span className="text-[10px] text-white/65">Ready to talk</span>
        </div>
      </div>

      <div className="fable-float-reverse absolute bottom-[15%] right-[0%] z-20 w-[39%] max-w-[180px] rounded-2xl p-3 fable-glass">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-700 text-sm font-bold text-white shadow-lg">
            A
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">Adventurer</p>
            <p className="text-[10px] text-white/55">Your next story</p>
          </div>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-violet-400 to-cyan-300" />
        </div>
      </div>

      <div className="fable-float absolute right-[4%] top-[13%] z-20 flex items-center gap-2 rounded-full px-3 py-2 fable-glass">
        <SparkleIcon className="size-4 text-cyan-300" />
        <span className="text-[10px] font-medium text-white/80">Infinite possibilities</span>
      </div>

      <div className="fable-float-reverse absolute bottom-[10%] left-[9%] z-20 flex items-center gap-2 rounded-full px-3 py-2 fable-glass">
        <span className="size-2 rounded-full bg-violet-400 shadow-[0_0_12px_3px_rgba(139,92,246,.6)]" />
        <span className="text-[10px] font-medium text-white/80">Stories come alive</span>
      </div>
    </div>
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

      if (cancelled) return;

      if (data.session) {
        await migrateGuestProfile();

        if (!cancelled) router.replace("/onboarding/1");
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
      <main
        id="main-content"
        className="flex min-h-dvh items-center justify-center bg-background px-6"
      >
        <FableAtmosphere />
        <span
          role="status"
          className="relative size-8 animate-spin rounded-full border-2 border-surface-raised border-t-accent"
        >
          <span className="sr-only">Loading Fable</span>
        </span>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="relative flex min-h-dvh flex-col overflow-hidden bg-background"
    >
      <FableAtmosphere />

      <header className="relative z-20 flex items-center justify-between px-5 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-8 lg:px-12">
        <Brand />

        <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3.5 py-2 sm:flex">
          <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,.45)]" />
          <span className="text-[11px] font-medium tracking-wide text-muted">
            YOUR IMAGINATION, UNLIMITED
          </span>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-4 px-5 pb-10 pt-8 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-0 lg:px-12 lg:py-8">
        <div className="fable-enter relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center text-center lg:mx-0 lg:items-start lg:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.09] px-3.5 py-2">
            <SparkleIcon className="size-4 text-accent" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              A universe of AI characters
            </span>
          </div>

          <h1 className="max-w-[780px] text-balance text-[clamp(2.8rem,6.3vw,5.8rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-foreground">
            Don't just imagine
            <span className="block brand-gradient-text">the story.</span>
            <span className="block">Live inside it.</span>
          </h1>

          <p className="mt-6 max-w-xl text-pretty text-sm leading-7 text-muted sm:text-base sm:leading-8">
            Meet unforgettable characters, create your own worlds, and step
            into conversations that can go anywhere. Your next story is waiting
            for you.
          </p>

          <div className="mt-8 grid w-full max-w-md gap-3">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-left text-sm text-danger"
              >
                {error}
              </p>
            )}

            <Button
              size="lg"
              onClick={handleGoogle}
              loading={busy === "google"}
              disabled={busy !== null}
              className="brand-glow-hover min-h-14 w-full justify-center rounded-2xl border border-white/15 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white shadow-[0_12px_35px_rgba(79,70,229,.25)] hover:brightness-110"
            >
              {busy === "google" ? null : <GoogleIcon className="size-5" />}
              Continue with Google
              <span className="ml-auto text-white/70">→</span>
            </Button>

            <Button
              size="lg"
              variant="secondary"
              onClick={handleGuest}
              loading={busy === "guest"}
              disabled={busy !== null}
              className="min-h-14 w-full justify-center rounded-2xl border border-white/10 bg-white/[0.045] text-foreground hover:bg-white/[0.09]"
            >
              Explore as Guest
              <span className="ml-auto text-muted">↗</span>
            </Button>

            <p className="pt-1 text-center text-xs text-muted lg:text-left">
              No account needed to explore. Guest progress stays on this device.
            </p>
          </div>

          <div className="mt-9 hidden items-center gap-4 border-t border-white/[0.08] pt-6 sm:flex">
            <div className="flex -space-x-2">
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-gradient-to-br from-fuchsia-400 to-violet-700 text-[10px] font-bold text-white">
                M
              </span>
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-gradient-to-br from-cyan-300 to-blue-700 text-[10px] font-bold text-white">
                A
              </span>
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-gradient-to-br from-amber-300 to-rose-600 text-[10px] font-bold text-white">
                K
              </span>
            </div>
            <p className="text-xs text-muted">
              Your characters. Your worlds. Your story.
            </p>
          </div>
        </div>

        <div className="fable-enter relative mx-auto w-full max-w-[620px] lg:col-start-2 lg:row-start-1">
          <LandingArtwork />
        </div>
      </section>

      <footer className="relative z-10 flex items-center justify-center px-5 pb-[max(1.2rem,env(safe-area-inset-bottom))] pt-2">
        <p className="text-[10px] tracking-wide text-muted/65">
          FABLE · A WORLD OF STORIES WITHOUT LIMITS
        </p>
      </footer>
    </main>
  );
}

interface OnboardingFlowProps {
  step: number;
  profile: ProfileSummary | null;
  userId: string | null;
}

export function OnboardingFlow({
  step,
  profile,
  userId,
}: OnboardingFlowProps) {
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
    if (isRegistered) return;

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

      if (saveError) throw saveError;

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
    <main
      id="main-content"
      className="relative flex min-h-dvh flex-col overflow-hidden bg-background"
    >
      <FableAtmosphere />

      <header className="relative z-20 flex items-center justify-between gap-4 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
        <Brand />

        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5">
          <SparkleIcon className="size-3.5 text-accent" />
          <span className="text-[10px] font-medium tracking-wide text-muted">
            LET'S GET YOU STARTED
          </span>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-2xl items-center gap-3 px-5 pt-8 sm:px-8">
        <IconButton
          label={step > 1 ? "Go back" : "Back to start"}
          onClick={() =>
            step > 1 ? goToStep(step - 1) : router.push("/")
          }
        >
          <BackIcon className="size-5" />
        </IconButton>

        <div
          className="flex flex-1 items-center gap-2"
          aria-label={`Step ${step} of ${ONBOARDING_STEPS}`}
        >
          {Array.from({ length: ONBOARDING_STEPS }, (_, index) => (
            <span
              key={index}
              className={cn(
                "relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]",
                index < step && "bg-primary/20",
              )}
            >
              {index < step && (
                <span className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400" />
              )}
            </span>
          ))}
        </div>

        <span className="w-12 text-right text-xs font-semibold tabular-nums text-muted">
          {step} / {ONBOARDING_STEPS}
        </span>
      </div>

      <section
        key={step}
        className="fable-enter relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-9 sm:px-8"
      >
        {step === 1 && (
          <div className="grid gap-8">
            <div className="text-center sm:text-left">
              <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <SparkleIcon className="size-6" />
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                Step 01 · Your identity
              </p>

              <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                Every story starts with
                <span className="block brand-gradient-text">a name.</span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-7 text-muted sm:text-base">
                What should your characters call you? Choose a name that feels
                like you.
              </p>
            </div>

            <div className="fable-glass rounded-3xl p-5 sm:p-7">
              <label
                htmlFor="onboarding-display-name"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Your display name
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
                  nameError ? "onboarding-name-error" : "onboarding-name-hint"
                }
                className={cn(
                  "min-h-14 w-full rounded-2xl border border-white/10 bg-[#080D1B]/70 px-4 text-base text-foreground outline-none transition placeholder:text-muted/55 focus:border-primary/70 focus:ring-4 focus:ring-primary/10",
                  nameError && "border-danger focus:border-danger",
                )}
              />

              {nameError ? (
                <p
                  id="onboarding-name-error"
                  role="alert"
                  className="mt-2 text-xs text-danger"
                >
                  {nameError}
                </p>
              ) : (
                <p
                  id="onboarding-name-hint"
                  className="mt-2 text-xs text-muted"
                >
                  {DISPLAY_NAME_MAX_LENGTH -
                    normalizeText(displayName).length}{" "}
                  characters remaining
                </p>
              )}

              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-lg font-semibold text-white shadow-lg">
                  {normalizeText(displayName).charAt(0).toUpperCase() || "?"}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Your profile preview
                  </p>
                  <p className="truncate text-xs text-muted">
                    {normalizeText(displayName) || "Your name will appear here"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-8">
            <div className="text-center sm:text-left">
              <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
                <SparkleIcon className="size-6" />
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                Step 02 · Your imagination
              </p>

              <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                What worlds
                <span className="block brand-gradient-text">draw you in?</span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-7 text-muted sm:text-base">
                Choose the stories and genres you enjoy. We'll use your
                interests to personalize your home feed.
              </p>
            </div>

            <div className="fable-glass rounded-3xl p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-foreground">
                  Explore your interests
                </p>
                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-accent">
                  {interests.length} / {MAX_INTERESTS}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {INTERESTS.map((interest) => {
                  const selected = interests.includes(interest.id);

                  return (
                    <button
                      key={interest.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleInterest(interest.id)}
                      className={cn(
                        "group relative min-h-11 overflow-hidden rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200",
                        selected
                          ? "border-transparent bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white shadow-[0_5px_20px_rgba(99,102,241,.22)]"
                          : "border-white/10 bg-white/[0.035] text-muted hover:border-primary/40 hover:bg-white/[0.07] hover:text-foreground",
                      )}
                    >
                      {selected && (
                        <span className="mr-1.5 inline-block text-white">✓</span>
                      )}
                      {interest.label}
                    </button>
                  );
                })}
              </div>

              <p className="mt-5 text-xs leading-5 text-muted">
                Pick up to {MAX_INTERESTS}. You can always change your
                preferences later.
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-8">
            <div className="text-center sm:text-left">
              <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
                <SparkleIcon className="size-6" />
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                Step 03 · Your new beginning
              </p>

              <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                Your world is
                <span className="block brand-gradient-text">taking shape.</span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-7 text-muted sm:text-base">
                Here's your profile. One last look before you step into Fable.
              </p>
            </div>

            <div className="fable-glass relative overflow-hidden rounded-3xl p-5 sm:p-7">
              <div className="absolute -right-16 -top-20 size-56 rounded-full bg-primary/20 blur-[70px]" />
              <div className="absolute -bottom-24 left-12 size-48 rounded-full bg-accent/10 blur-[70px]" />

              <div className="relative flex items-center gap-4">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-blue-500 to-cyan-400 text-2xl font-bold text-white shadow-[0_8px_30px_rgba(99,102,241,.3)]">
                  {normalizeText(displayName).charAt(0).toUpperCase() || "?"}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-xl font-semibold text-foreground">
                    {normalizeText(displayName) || "Your display name"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {isRegistered
                      ? "Registered Fable profile"
                      : "Guest profile · This device"}
                  </p>
                </div>
              </div>

              <div className="relative mt-7 border-t border-white/10 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Your interests
                  </p>
                  <span className="text-xs text-muted">
                    {selectedInterests.length} selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedInterests.length > 0 ? (
                    selectedInterests.map((interest) => (
                      <span
                        key={interest.id}
                        className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium text-accent"
                      >
                        {interest.label}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted">
                      No interests selected. You can discover everything.
                    </span>
                  )}
                </div>
              </div>

              <div className="relative mt-6 flex items-center gap-2 rounded-2xl border border-accent/15 bg-accent/[0.06] p-3.5">
                <SparkleIcon className="size-5 shrink-0 text-accent" />
                <p className="text-xs leading-5 text-muted">
                  Your next conversation could take you anywhere. Welcome to
                  Fable.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="relative z-10 mx-auto grid w-full max-w-2xl gap-3 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {step === 1 && (
          <Button
            size="lg"
            onClick={handleNameContinue}
            className="min-h-14 w-full rounded-2xl border border-white/10 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white shadow-[0_10px_30px_rgba(79,70,229,.2)] hover:brightness-110"
          >
            Continue
            <span className="ml-2">→</span>
          </Button>
        )}

        {step === 2 && (
          <>
            <Button
              size="lg"
              onClick={handleInterestsContinue}
              className="min-h-14 w-full rounded-2xl border border-white/10 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white hover:brightness-110"
            >
              Continue
              <span className="ml-2">→</span>
            </Button>

            <Button
              size="lg"
              variant="ghost"
              onClick={() => {
                setDraftInterests([]);
                persistDraft(displayName, [], false);
                goToStep(3);
              }}
              className="w-full text-muted hover:text-foreground"
            >
              Skip for now
            </Button>
          </>
        )}

        {step === 3 && (
          <Button
            size="lg"
            onClick={handleFinish}
            loading={saving}
            className="min-h-14 w-full rounded-2xl border border-white/10 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white shadow-[0_10px_30px_rgba(79,70,229,.2)] hover:brightness-110"
          >
            Start exploring
            <SparkleIcon className="ml-2 size-4" />
          </Button>
        )}
      </div>
    </main>
  );
}
