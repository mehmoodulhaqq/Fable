
import type { Metadata } from "next";

import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { MemoryManager } from "@/components/memory-manager";
import { getCurrentUser } from "@/server/security/authorization";
import { listMemoriesForCharacter } from "@/server/services/memory-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Memories",
};

export default async function MemoryPage({
  params,
}: PageProps<"/characters/[characterId]/memory">) {
  const { characterId } = await params;

  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto w-full max-w-5xl">
          <SignInPrompt
            title="Memories"
            description="Your saved memories belong to your account. Sign in to view, add, and manage what this character remembers."
          />
        </div>
      </main>
    );
  }

  const memories = await listMemoriesForCharacter(characterId);

  return (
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
            Important details remembered about this character over time.
            Manage what is remembered and add details yourself.
          </p>
        </header>

        <MemoryManager
          characterId={characterId}
          initialMemories={memories}
        />
      </div>
    </main>
  );
}
