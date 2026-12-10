export type ThemeId =
  | "midnight-ocean"
  | "crimson-story"
  | "golden-hour"
  | "mystic-plum"
  | "enchanted-forest";

export type NavItemKey = "home" | "chats" | "create" | "gallery" | "profile";

export interface NavItem {
  key: NavItemKey;
  label: string;
  href?: string;
}

export interface ProfileSummary {
  displayName: string;
  interests: string[];
  onboardingCompleted: boolean;
}

export interface GuestProfile extends ProfileSummary {
  updatedAt: string;
}

export type CreateMenuItemKey = "group" | "character";

export interface CreateMenuItem {
  key: CreateMenuItemKey;
  label: string;
  description: string;
  href: string;
}

export interface CategoryOption {
  id: string;
  name: string;
}

export type CharacterVisibility = "public" | "private";
