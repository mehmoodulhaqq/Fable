import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CharacterProfileView } from "@/features/characters/character-profiles";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";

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

  const user = await getCurrentUser().catch(() => null);

  return (
    <section className="max-w-2xl mx-auto p-6 sm:p-8 lg:p-8 bg-surface rounded-lg border border-border">
      <CharacterProfileView
        character={character}
        isOwner={Boolean(user && user.id === character.creatorId)}
      />
    </section>
  );
}