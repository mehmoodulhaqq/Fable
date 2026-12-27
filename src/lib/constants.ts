
import type { CreateMenuItem, NavItem } from "@/types/domain";

export const APP_NAME = "Fable";
export const APP_DESCRIPTION = "Discover, create, and chat with original AI characters.";

export const DEFAULT_AVATAR_SRC = "/defaults/avatar.svg";

export const DISPLAY_NAME_MAX_LENGTH = 40;
export const MAX_INTERESTS = 5;
export const ONBOARDING_STEPS = 3;

// Character text fields have no application-imposed character limit.
// Keep these exports for compatibility with any existing imports.
export const CHARACTER_NAME_MAX_LENGTH = 2_147_483_647;
export const CHARACTER_TAGLINE_MAX_LENGTH = 2_147_483_647;
export const CHARACTER_DESCRIPTION_MAX_LENGTH = 2_147_483_647;
export const CHARACTER_DEFINITION_MAX_LENGTH = 2_147_483_647;
export const CHARACTER_SPEAKING_STYLE_MAX_LENGTH = 2_147_483_647;
export const CHARACTER_GREETING_MAX_LENGTH = 2_147_483_647;

export const CHARACTER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const CHARACTER_IMAGE_PROMPT_MAX_LENGTH = 2_147_483_647;
export const CHARACTER_IMAGE_VARIATIONS = 4;

export interface Interest {
  id: string;
  label: string;
}

export const INTERESTS: readonly Interest[] = [
  { id: "fantasy", label: "Fantasy" },
  { id: "sci-fi", label: "Sci-fi" },
  { id: "romance", label: "Romance" },
  { id: "mystery", label: "Mystery" },
  { id: "adventure", label: "Adventure" },
  { id: "drama", label: "Drama" },
  { id: "comedy", label: "Comedy" },
  { id: "horror", label: "Horror" },
  { id: "historical", label: "Historical" },
  { id: "slice-of-life", label: "Slice of life" },
  { id: "mythology", label: "Mythology" },
  { id: "supernatural", label: "Supernatural" },
] as const;

export const INTEREST_IDS: ReadonlySet<string> = new Set(
  INTERESTS.map((interest) => interest.id),
);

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
