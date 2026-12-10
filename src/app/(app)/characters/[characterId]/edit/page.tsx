import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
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
    redirect("/");
  }

  const character = await getEditableCharacter(user.id, characterId);

  if (!character) {
    notFound();
  }

  const categories = await getDiscoveryCategories();

  return (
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
  );
}
