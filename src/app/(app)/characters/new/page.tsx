import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { CreateCharacterWizard } from "@/features/characters/character-workflows";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getDiscoveryCategories } from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Create character",
};

export default async function NewCharacterPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <EmptyState
        title="Sign in to create a character"
        description="Creating characters is available to signed-in creators. Guest discovery and chats stay open."
        action={
          <Link
            href={ROUTES.home}
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-contrast transition-colors hover:bg-primary/90"
          >
            Back to Home
          </Link>
        }
      />
    );
  }

  const categories = await getDiscoveryCategories();

  return <CreateCharacterWizard categories={categories} />;
}
