import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CharacterProfileView } from "@/features/characters/character-profiles";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterInfoPage({
  params,
}: PageProps<"/characters/[characterId]/info">) {
  const { characterId } = await params;
  const character = await getCharacterProfile(characterId);

  if (!character) {
    notFound();
  }

  const user = await getCurrentUser().catch(() => null);

  return (
    <CharacterProfileView
      character={character}
      isOwner={Boolean(user && user.id === character.creatorId)}
    />
  );
}
