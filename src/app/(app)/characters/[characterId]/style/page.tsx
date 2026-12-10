"use client";

import { useState } from "react";

const STORAGE_KEY = "fable.chat.style";
const PRESETS = ["Warm", "Concise", "Playful", "Formal"];

export default function StylePage() {
  const [selected, setSelected] = useState<string>(() => {
    if (typeof window === "undefined") {
      return "Warm";
    }

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);

      return stored && PRESETS.includes(stored) ? stored : "Warm";
    } catch {
      return "Warm";
    }
  });

  function choose(style: string) {
    setSelected(style);

    try {
      window.localStorage.setItem(STORAGE_KEY, style);
    } catch {
      // Storage can be unavailable (private mode).
    }
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Chat style</h1>
        <p className="text-sm text-muted">
          How the AI responds in conversations. Distinct from the character
          speaking style.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={selected === preset}
            onClick={() => choose(preset)}
            className={
              selected === preset
                ? "inline-flex min-h-9 items-center rounded-full border border-primary bg-primary px-3.5 text-sm font-medium text-primary-contrast"
                : "inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
            }
          >
            {preset}
          </button>
        ))}
      </div>
    </div>
  );
}
