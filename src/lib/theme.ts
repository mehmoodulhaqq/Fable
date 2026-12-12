
import type { ThemeId } from "@/types/domain";

export const DEFAULT_THEME: ThemeId = "crimson-story";
export const THEME_STORAGE_KEY = "fable.theme.v2";

export const THEME_BACKGROUNDS: Record<ThemeId, string> = {
  "midnight-ocean": "#0b1118",
  "crimson-story": "#171014",
  "golden-hour": "#15130f",
  "mystic-plum": "#14101c",
  "enchanted-forest": "#0e1714",
};

export const THEMES: ReadonlyArray<{ id: ThemeId; label: string }> = [
  { id: "midnight-ocean", label: "Midnight Ocean" },
  { id: "crimson-story", label: "Crimson Story" },
  { id: "golden-hour", label: "Golden Hour" },
  { id: "mystic-plum", label: "Mystic Plum" },
  { id: "enchanted-forest", label: "Enchanted Forest" },
];

export const THEME_IDS: readonly ThemeId[] = THEMES.map((theme) => theme.id);

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_IDS.some((id) => id === value);
}

export function getStoredTheme(): ThemeId {
  if (typeof window === "undefined") {
    return DEFAULT_THEME;
  }

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeId(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(themeId: ThemeId): void {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.setAttribute("data-theme", themeId);

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_BACKGROUNDS[themeId]);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // Storage can be unavailable (private mode); the active theme still applies.
  }
}

export const THEME_INIT_SCRIPT = `(() => {
  try {
    var theme = window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});

    if (!theme || ${JSON.stringify(THEME_IDS)}.indexOf(theme) === -1) {
      theme = ${JSON.stringify(DEFAULT_THEME)};
    }

    document.documentElement.setAttribute("data-theme", theme);

    var meta = document.querySelector('meta[name="theme-color"]');

    if (meta) {
      meta.setAttribute(
        "content",
        ${JSON.stringify(
          Object.fromEntries(
            THEMES.map((theme) => [
              theme.id,
              THEME_BACKGROUNDS[theme.id],
            ])
          )
        )}[theme]
      );
    }
  } catch (error) {}
})();`;
