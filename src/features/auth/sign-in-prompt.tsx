"use client";

import Link from "next/link";

import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import { ROUTES } from "@/lib/constants";

export function SignInPrompt({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="mx-auto w-full max-w-md p-4 sm:p-6 lg:p-8">
      <div className="grid gap-4 rounded-lg border border-border bg-surface p-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm leading-relaxed text-muted">{description}</p>
        <GoogleSignInButton />
        <Link
          href={ROUTES.home}
          className="text-sm font-medium text-muted hover:text-foreground"
        >
          Keep exploring as a guest
        </Link>
      </div>
    </section>
  );
}
