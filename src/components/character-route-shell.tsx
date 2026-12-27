
"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { CharacterWorkspaceHeader } from "@/components/character-workspace-header";
import { CharacterWorkspaceNav } from "@/components/character-workspace-nav";
import { CharacterWorkspaceShell } from "@/components/character-workspace-shell";

interface CharacterRouteShellProps {
  characterId: string;
  characterName: string;
  characterAvatarUrl: string | null;
  characterTagline: string;
  children: ReactNode;
}

export function CharacterRouteShell({
  characterId,
  characterName,
  characterAvatarUrl,
  characterTagline,
  children,
}: CharacterRouteShellProps) {
  const pathname = usePathname();

  const standaloneProfilePath = `/characters/${characterId}`;
  const editCharacterPath = `/characters/${characterId}/edit`;

  const isStandaloneProfile = pathname === standaloneProfilePath;
  const isEditCharacterPage = pathname === editCharacterPath;

  if (isStandaloneProfile || isEditCharacterPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="relative z-30 shrink-0 border-b border-border/60 bg-background">
        <CharacterWorkspaceHeader
          characterId={characterId}
          characterName={characterName}
          characterAvatarUrl={characterAvatarUrl}
          characterTagline={characterTagline}
        />

        <CharacterWorkspaceNav characterId={characterId} />
      </header>

      <CharacterWorkspaceShell characterId={characterId}>
        {children}
      </CharacterWorkspaceShell>
    </div>
  );
}
