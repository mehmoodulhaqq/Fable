import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { CharacterWorkspaceHeader } from "@/components/character-workspace-header";
import { CharacterWorkspaceNav } from "@/components/character-workspace-nav";
import { CharacterWorkspaceShell } from "@/components/character-workspace-shell";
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
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {/* Shared character header and chat controls */}
      <header className="relative z-30 shrink-0 border-b border-border/60 bg-background">
        <CharacterWorkspaceHeader
          characterId={characterId}
          characterName={character.name}
          characterAvatarUrl={character.avatarUrl}
          characterTagline={character.tagline}
        />

        {/* Four workspace sections */}
        <CharacterWorkspaceNav characterId={characterId} />
      </header>

      {/* Animated and swipe-enabled workspace */}
      <CharacterWorkspaceShell characterId={characterId}>
        {children}
      </CharacterWorkspaceShell>
    </div>
  );
}