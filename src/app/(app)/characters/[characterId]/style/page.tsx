
"use client";

import { useState } from "react";

const STORAGE_KEY = "fable.chat.style";

const PRESETS = [
  {
    name: "Warm",
    description: "Friendly, thoughtful, and supportive.",
    example: "Of course! I'd be happy to help you figure that out.",
    icon: "☀",
  },
  {
    name: "Concise",
    description: "Direct answers without unnecessary details.",
    example: "Sure. Here's the solution, step by step.",
    icon: "✦",
  },
  {
    name: "Playful",
    description: "Lighthearted, expressive, and full of personality.",
    example: "Ooh, I've got an idea! Let's make this interesting.",
    icon: "✧",
  },
  {
    name: "Formal",
    description: "Professional, composed, and structured.",
    example: "Certainly. I can assist you with that request.",
    icon: "◇",
  },
] as const;

type ChatStyle = (typeof PRESETS)[number]["name"];

export default function StylePage() {
  const [selected, setSelected] = useState<ChatStyle>(() => {
    if (typeof window === "undefined") {
      return "Warm";
    }

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);

      return PRESETS.some((preset) => preset.name === stored)
        ? (stored as ChatStyle)
        : "Warm";
    } catch {
      return "Warm";
    }
  });

  function choose(style: ChatStyle) {
    setSelected(style);

    try {
      window.localStorage.setItem(STORAGE_KEY, style);
    } catch {
      // Storage can be unavailable (private mode).
    }
  }

  const activePreset =
    PRESETS.find((preset) => preset.name === selected) ?? PRESETS[0];

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-8 pb-8">
      {/* Heading */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Preferences
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Chat style
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base">
          Choose the overall tone you prefer when chatting with AI. This is
          separate from each character's individual speaking personality.
        </p>
      </div>

      {/* Style options */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Choose your tone
          </h2>
          <p className="mt-1 text-sm text-muted">
            Select the response style that feels right to you.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {PRESETS.map((preset) => {
            const isSelected = selected === preset.name;

            return (
              <button
                key={preset.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => choose(preset.name)}
                className={`group relative flex min-h-32 flex-col items-start rounded-2xl border p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                  isSelected
                    ? "border-primary bg-primary/[0.07] shadow-sm ring-1 ring-primary/30"
                    : "border-border bg-surface hover:border-primary/40 hover:bg-surface-raised"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`flex size-10 items-center justify-center rounded-xl text-xl ${
                      isSelected
                        ? "bg-primary/15 text-primary"
                        : "bg-background text-muted"
                    }`}
                  >
                    {preset.icon}
                  </span>

                  <span
                    className={`flex size-5 items-center justify-center rounded-full border transition ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-transparent"
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected && (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        className="size-3"
                      >
                        <path
                          d="m3.5 8 3 3 6-6"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                </div>

                <span className="mt-4 text-base font-semibold">
                  {preset.name}
                </span>
                <span className="mt-1 text-sm leading-5 text-muted">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live preview */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold">Response preview</h2>
            <p className="mt-0.5 text-xs text-muted">
              Example of the selected tone
            </p>
          </div>

          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {selected}
          </span>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm leading-6 text-primary-foreground">
              Can you help me with something?
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-lg text-primary">
              ✦
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-medium text-muted">Fable AI</p>
              <div className="inline-block max-w-full rounded-2xl rounded-tl-md bg-background px-4 py-3 text-sm leading-6 text-foreground">
                {activePreset.example}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Information */}
      <div className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-4">
        <span className="mt-0.5 text-primary" aria-hidden="true">
          ⓘ
        </span>
        <p className="text-xs leading-5 text-muted">
          Your preference is saved on this device. The preview illustrates
          the selected tone; actual AI responses will only change if your
          chat system reads and applies this preference.
        </p>
      </div>
    </div>
  );
}
