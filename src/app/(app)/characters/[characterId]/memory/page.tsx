
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterWorkspaceNav } from "@/components/character-workspace-nav";
import { EmptyState } from "@/components/feedback-states";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { listMemoriesForCharacter } from "@/server/services/memory-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Memories",
};

export default async function MemoryPage({
  params,
  searchParams,
}: PageProps<"/characters/[characterId]/memory">) {
  const { characterId } = await params;
  const query = await searchParams;

  const conversationId =
    typeof query.conversationId === "string"
      ? query.conversationId
      : undefined;

  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
        <CharacterWorkspaceNav
          characterId={characterId}
          conversationId={conversationId}
        />

        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 lg:py-12">
          <div className="mx-auto w-full max-w-5xl">
            <SignInPrompt
              title="Memories"
              description="Memory cards are saved to your account. Sign in with Google to see what this character remembers — your guest chats move with you too."
            />
          </div>
        </main>
      </div>
    );
  }

  const character = await getCharacterProfile(characterId);

  if (!character) {
    notFound();
  }

  const memories = await listMemoriesForCharacter(characterId);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <CharacterWorkspaceNav
        characterId={characterId}
        conversationId={conversationId}
      />

      <main className="relative min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 lg:py-12">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

        <div className="relative mx-auto w-full max-w-5xl">
          <header className="mb-8">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Character memory
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Memories
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              A collection of things remembered about this character from your
              conversations and saved memories.
            </p>
          </header>

          {memories.length === 0 ? (
            <div className="rounded-3xl border border-border/70 bg-surface/60 px-4 py-12 shadow-lg shadow-black/5 sm:px-8 sm:py-16">
              <EmptyState
                title="No memories yet"
                description="Memories are saved about this character from chats and by you."
              />
            </div>
          ) : (
            <section aria-label="Saved memories">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    Remembered details
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Information collected over time.
                  </p>
                </div>

                <span className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-muted">
                  <span className="text-foreground tabular-nums">
                    {memories.length}
                  </span>{" "}
                  {memories.length === 1 ? "memory" : "memories"}
                </span>
              </div>

              <ul className="grid gap-3 sm:gap-4">
                {memories.map((memory, index) => (
                  <li
                    key={memory.id}
                    className="group relative overflow-hidden rounded-2xl border border-border/70 bg-surface/75 p-5 shadow-lg shadow-black/5 backdrop-blur-sm transition-all duration-200 hover:border-primary/30 hover:shadow-primary/5 sm:p-6"
                  >
                    <div className="absolute bottom-0 left-0 top-0 w-1 bg-linear-to-b from-primary/70 to-accent/50 opacity-60 transition-opacity group-hover:opacity-100" />

                    <div className="flex min-w-0 items-start gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-sm font-semibold text-primary">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                          {memory.kind}
                        </p>

                        <p className="mt-2 whitespace-pre-line text-sm leading-7 text-foreground/90 sm:text-base">
                          {memory.content}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
