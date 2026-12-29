
import type { ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { CharacterRouteShell } from "@/components/character-route-shell";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";

interface CharacterLayoutProps {
  children: ReactNode;
  params: Promise<{
    characterId: string;
  }>;
}

export default async function CharacterLayout({
  children,
  params,
}: CharacterLayoutProps) {
  await connection();

  const { characterId } = await params;

  const [character, user] = await Promise.all([
    getCharacterProfile(characterId),
    getCurrentUser().catch(() => null),
  ]);

  if (!character) {
    notFound();
  }

  // Private characters must only be accessible to their creator.
  if (
    character.visibility === "private" &&
    character.creatorId !== user?.id
  ) {
    notFound();
  }

  return (
    <CharacterRouteShell
      characterId={characterId}
      characterName={character.name}
      characterAvatarUrl={character.avatarUrl}
      characterTagline={character.tagline}
    >
      {children}
    </CharacterRouteShell>
  );
}
