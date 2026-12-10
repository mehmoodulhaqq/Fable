import type { CreateMenuItem, NavItem } from "@/types/domain";

export const APP_NAME = "Fable";
export const APP_DESCRIPTION = "Discover, create, and chat with original AI characters.";

export const DEFAULT_AVATAR_SRC = "/defaults/avatar.svg";

export const ROUTES = {
  home: "/home",
  chats: "/chats",
  search: "/search",
  gallery: "/gallery",
  profile: "/profile",
  settings: "/settings",
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "home", label: "Home", href: ROUTES.home },
  { key: "chats", label: "Chats", href: ROUTES.chats },
  { key: "create", label: "Create" },
  { key: "gallery", label: "Gallery", href: ROUTES.gallery },
  { key: "profile", label: "Profile", href: ROUTES.profile },
];

export const CREATE_MENU_ITEMS: readonly CreateMenuItem[] = [
  {
    key: "group",
    label: "Create Group",
    description: "Bring several characters into one conversation.",
    href: "/groups/new",
  },
  {
    key: "character",
    label: "Create Character",
    description: "Design a character and give it a voice.",
    href: "/characters/new",
  },
];
