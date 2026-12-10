
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { CharacterEditor } from "@/features/characters/character-workflows";
import { getCurrentUser } from "@/server/security/authorization";
import { getEditableCharacter } from "@/server/services/character-service";
import { getDiscoveryCategories } from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit character",
};

export default async function EditCharacterPage({
  params,
}: PageProps<"/characters/[characterId]/edit">) {
  const { characterId } = await params;
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <SignInPrompt
        title="Edit character"
        description="Only account owners can edit their characters. Sign in with Google to continue — your guest chats move with you too."
      />
    );
  }

  const character = await getEditableCharacter(user.id, characterId);

  if (!character) {
    notFound();
  }

  const categories = await getDiscoveryCategories();

  return (
    <main className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="pointer-events-none absolute right-0 top-0 -z-10 size-80 rounded-full bg-primary/10 blur-[130px]" />

      <header className="mb-7 max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
          <span className="size-1.5 rounded-full bg-primary" />
          CHARACTER STUDIO
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Edit character
        </h1>

        <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
          Refine your character's identity, appearance, personality, and
          conversation experience.
        </p>
      </header>

      <section className="relative isolate overflow-hidden rounded-3xl border border-border/70 bg-surface/60 p-3 shadow-xl shadow-black/5 backdrop-blur-sm sm:p-6 lg:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 -z-10 size-80 rounded-full bg-primary/10 blur-3xl"
        />

        <CharacterEditor
          character={{
            id: character.id,
            name: character.name,
            tagline: character.tagline,
            description: character.description,
            definition: character.definition,
            speakingStyle: character.speakingStyle,
            visibility: character.visibility,
            avatarUrl: character.avatarUrl,
            greetings: character.greetings,
            categoryIds: character.categoryIds,
          }}
          categories={categories}
        />
      </section>
    </main>
  );
}
