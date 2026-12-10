
"use client";

import { useState } from "react";

import { Button } from "@/components/form-controls";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function GoogleSignInButton({
  label = "Continue with Google",
  className,
}: {
  label?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setBusy(true);
    setError(null);

    try {
      const supabase = createClient();

      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });

      if (signInError) {
        setError(signInError.message);
        setBusy(false);
      }
    } catch {
      setError("Google sign-in is not available right now.");
      setBusy(false);
    }
  }

  return (
    <div className={cn("grid gap-3", className)}>
      <Button
        size="lg"
        onClick={() => void handleSignIn()}
        loading={busy}
        disabled={busy}
        className={cn(
          "group relative w-full overflow-hidden",
          "border border-white/10 bg-white text-slate-950",
          "shadow-[0_0_25px_rgba(56,189,248,0.08)]",
          "transition-all duration-300",
          "hover:border-cyan-300/50 hover:shadow-[0_0_30px_rgba(56,189,248,0.16)]",
        )}
      >
        {busy ? null : (
          <GoogleIcon className="size-5 shrink-0 transition-transform duration-300 group-hover:scale-110" />
        )}
        <span>{label}</span>
      </Button>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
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
