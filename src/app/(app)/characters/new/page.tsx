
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
      <section className="mx-auto flex min-h-[65vh] w-full max-w-6xl items-center justify-center py-8 sm:py-12">
        <div className="relative isolate w-full max-w-4xl overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 -z-10 size-80 rounded-full bg-primary/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-24 -z-10 size-72 rounded-full bg-primary/10 blur-3xl"
          />

          <div className="grid md:grid-cols-[1fr_0.85fr]">
            {/* Main content */}
            <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
              <div className="mb-7 flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-3xl text-primary">
                ✦
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                Bring an idea to life
              </p>

              <h1 className="mt-3 max-w-md text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Create a character that's uniquely yours.
              </h1>

              <p className="mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
                Give your imagination a personality. Design a character,
                shape their story, and create someone people will love talking
                to.
              </p>

              <div className="mt-8 space-y-3">
                <GoogleSignInButton />
                <p className="text-center text-xs leading-5 text-muted">
                  Sign in to create, save, and share your characters.
                </p>
              </div>

              <div className="mt-8 border-t border-border pt-6">
                <Link
                  href={ROUTES.home}
                  className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-foreground"
                >
                  <span aria-hidden="true">←</span>
                  Continue exploring as a guest
                </Link>
              </div>
            </div>

            {/* Decorative preview panel */}
            <div className="relative hidden min-h-[480px] items-center justify-center overflow-hidden border-l border-border bg-background/50 p-10 md:flex">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, currentColor 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              />

              <div className="relative w-full max-w-xs">
                <div className="absolute -right-5 -top-8 size-20 rounded-2xl border border-primary/20 bg-primary/10 blur-[1px]" />
                <div className="absolute -bottom-7 -left-6 size-24 rounded-full border border-primary/20 bg-primary/10" />

                <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Character preview
                    </span>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-medium text-primary">
                      Your creation
                    </span>
                  </div>

                  <div className="mt-5 flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/20 via-surface to-primary/5">
                    <span className="text-7xl text-primary/70">✧</span>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="h-3 w-2/3 rounded-full bg-foreground/10" />
                    <div className="h-2 w-full rounded-full bg-foreground/5" />
                    <div className="h-2 w-4/5 rounded-full bg-foreground/5" />
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                      ✦
                    </span>
                    <span className="text-xs text-muted">
                      A new story begins with you.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const categories = await getDiscoveryCategories();

  return (
    <section className="mx-auto w-full max-w-6xl py-4 sm:py-8">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Character studio
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Create someone unforgettable.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
          Build a personality, give them a story, and bring your next
          conversation to life.
        </p>
      </div>

      <CreateCharacterWizard categories={categories} />
    </section>
  );
}
