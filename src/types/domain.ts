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

export type CreateMenuItemKey = "group" | "character";

export interface CreateMenuItem {
  key: CreateMenuItemKey;
  label: string;
  description: string;
  href: string;
}
