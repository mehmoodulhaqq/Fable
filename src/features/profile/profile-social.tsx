"use client";

import { useState } from "react";

import { Button } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";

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
  onEdit: () => void;
  onShare: () => void;
  isGuest?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/profile${profile.username ? `/@${profile.username}` : ""}`
        : "";

    try {
      if (navigator.share) {
        await navigator.share({ title: profile.displayName, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }
    } catch {
      onShare();
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onEdit}>
          Edit Profile
        </Button>
        {isGuest ? null : (
          <Button variant="secondary" onClick={() => void handleShare()}>
            {copied ? "Link copied" : "Share Profile"}
          </Button>
        )}
      </div>

      {isGuest ? (
        <div className="grid gap-2 rounded-lg border border-border bg-surface/50 p-4">
          <p className="text-sm font-medium text-foreground">
            Want to keep your characters and history everywhere?
          </p>
          <p className="text-xs leading-relaxed text-muted">
            Sign in to save your guest chats to your account. Nothing is lost.
          </p>
          <GoogleSignInButton className="max-w-xs" />
        </div>
      ) : null}
    </div>
  );
}
