import type { Metadata } from "next";
import Link from "next/link";
import { CreateCharacterWizard } from "@/features/characters/character-workflows";
import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getDiscoveryCategories } from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Create character",
};

export default async function NewCharacterPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <section className="mx-auto w-full max-w-md p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 rounded-lg border border-border bg-surface p-6 text-center">
          <span
            aria-hidden="true"
            className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/15 text-2xl"
          >
            ✦
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create your own character
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            You can explore and chat as a guest, but creating and saving your own
            characters needs an account. Sign in with Google — your guest chats
            and profile move with you, so nothing is lost.
          </p>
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

  const categories = await getDiscoveryCategories();

  return <CreateCharacterWizard categories={categories} />;
}
