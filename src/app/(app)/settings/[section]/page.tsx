import type { Metadata } from "next";
import { getCurrentUser } from "@/server/security/authorization";
import { SettingsWorkflow } from "@/features/settings/settings-workflow";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsSectionPage() {
  const user = await getCurrentUser().catch(() => null);
  return <SettingsWorkflow isGuest={!user} />;
}
