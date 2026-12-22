
import type { ReactNode } from "react";
import { notFound } from "next/navigation";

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

  const avatarUrl = character.avatarUrl;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {/* Shared character header */}
      <header className="relative z-20 shrink-0 border-b border-border/60 bg-background">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
          {/* Character avatar */}
          <div
            role="img"
            aria-label={`${character.name} profile picture`}
            className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-muted"
            style={
              avatarUrl
                ? {
                    backgroundImage: `url("${avatarUrl}")`,
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }
                : undefined
            }
          >
            {!avatarUrl && (
              <span className="text-base font-semibold text-muted-foreground">
                {character.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {/* Character details */}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
              {character.name}
            </h1>

            {character.tagline && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
                {character.tagline}
              </p>
            )}
          </div>
        </div>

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
