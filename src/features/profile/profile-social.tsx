"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/form-controls";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";

export function ProfileSocial({
  profile,
  onEdit,
  onShare,
  isGuest = false,
}: {
  profile: { displayName: string; username: string | null; description: string | null; avatarUrl: string | null; followersCount: number; followingCount: number; isOwner: boolean };
  onEdit?: () => void;
  onShare?: () => void;
  isGuest?: boolean;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  function handleEdit() { if (onEdit) onEdit(); else router.push("/profile/edit"); }

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
    try { if (navigator.share) await navigator.share({ title: profile.displayName, url }); else { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } } catch { onShare?.(); }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={handleEdit}>Edit Profile</Button>{isGuest ? null : <Button variant="secondary" onClick={() => void handleShare()}>{copied ? "Link Copied" : "Share Profile"}</Button>}</div>
      {isGuest ? <div className="grid gap-2 rounded-lg border border-border bg-surface/50 p-4"><p className="text-sm font-medium text-foreground">Keep your characters and history everywhere?</p><p className="text-sm leading-relaxed text-muted">Sign in to save your guest chats to your account. Nothing is lost.</p><GoogleSignInButton className="max-w-xs" /></div> : null}
      <span className="sr-only" aria-live="polite">{copied ? "Profile link copied" : ""}</span>
    </div>
  );
}
