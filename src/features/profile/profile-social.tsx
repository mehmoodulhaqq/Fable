
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";

function ShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="m15 5 4 4M4 20l4.2-.8L19 8.4a2.8 2.8 0 0 0-4-4L4.8 15.8 4 20Z" />
    </svg>
  );
}

export function ProfileSocial({
  profile,
  onEdit,
  onShare,
  isGuest = false,
}: {
  profile: {
    displayName: string;
    username: string | null;
    description: string | null;
    avatarUrl: string | null;
    followersCount: number;
    followingCount: number;
    isOwner: boolean;
  };
  onEdit?: () => void;
  onShare?: () => void;
  isGuest?: boolean;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  function handleEdit() {
    if (onEdit) {
      onEdit();
    } else {
      router.push("/profile/edit");
    }
  }

  async function handleShare() {
    const url =
      typeof window !== "undefined"
        ? window.location.origin + window.location.pathname
        : "";

    try {
      if (navigator.share) {
        await navigator.share({ title: profile.displayName, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      onShare?.();
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        {profile.isOwner && (
          <Button
            onClick={handleEdit}
            className="w-full sm:w-auto"
          >
            <EditIcon />
            Edit profile
          </Button>
        )}

        {!isGuest && (
          <Button
            variant="secondary"
            onClick={() => void handleShare()}
            className="w-full border-border/80 bg-surface/70 sm:w-auto"
          >
            <ShareIcon />
            {copied ? "Link copied" : "Share profile"}
          </Button>
        )}
      </div>

      {isGuest && (
        <div className="relative isolate overflow-hidden rounded-2xl border border-primary/20 bg-surface/70 p-5 shadow-lg shadow-black/10 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 -z-10 size-64 rounded-full bg-primary/10 blur-[85px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-16 -z-10 size-56 rounded-full bg-violet-500/10 blur-[85px]"
          />

          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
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
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>

            <div className="min-w-0">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                Keep your Fable experience everywhere
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                Sign in to save your guest conversations and access your
                characters and history across devices.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <GoogleSignInButton className="w-full sm:max-w-xs" />
          </div>
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        {copied ? "Profile link copied" : ""}
      </span>
    </div>
  );
}
