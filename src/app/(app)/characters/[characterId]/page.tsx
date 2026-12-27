
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StandaloneCharacterBackButton } from "@/components/standalone-character-back-button";
import { CharacterProfileView } from "@/features/characters/character-profiles";
import { getCurrentUser } from "@/server/security/authorization";
import {
  getCharacterProfile,
  getRelatedCharacters,
} from "@/server/services/character-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterPage({
  params,
}: PageProps<"/characters/[characterId]">) {
  const { characterId } = await params;

  const character = await getCharacterProfile(characterId);

  if (!character) {
    notFound();
  }

  const [user, relatedCharacters] = await Promise.all([
    getCurrentUser().catch(() => null),
    getRelatedCharacters(
      character.id,
      character.categories.map((category) => category.id),
    ),
  ]);

  return (
    <main className="relative min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-8 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 size-96 -translate-x-1/2 rounded-full bg-primary/10 blur-[140px]"
      />

      <div className="relative mx-auto w-full max-w-7xl">
        <StandaloneCharacterBackButton />

        <CharacterProfileView
          character={character}
          isOwner={Boolean(user && user.id === character.creatorId)}
          relatedCharacters={relatedCharacters}
        />
      </div>
    </main>
  );
}
