
"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const STORAGE_KEY = "fable.chat.style";

const PRESETS = [
  {
    name: "Warm",
    description: "Friendly, thoughtful, and supportive.",
    example: "Of course! I'd be happy to help you figure that out.",
    icon: "☀",
    accent: "from-amber-400/20 to-orange-400/5",
  },
  {
    name: "Concise",
    description: "Direct answers without unnecessary details.",
    example: "Sure. Here's the solution, step by step.",
    icon: "✦",
    accent: "from-cyan-400/20 to-blue-400/5",
  },
  {
    name: "Playful",
    description: "Lighthearted, expressive, and full of personality.",
    example: "Ooh, I've got an idea! Let's make this interesting.",
    icon: "✧",
    accent: "from-fuchsia-400/20 to-violet-400/5",
  },
  {
    name: "Formal",
    description: "Professional, composed, and structured.",
    example: "Certainly. I can assist you with that request.",
    icon: "◇",
    accent: "from-violet-400/20 to-indigo-400/5",
  },
] as const;

type ChatStyle = (typeof PRESETS)[number]["name"];

interface StylePageProps {
  params: Promise<{
    characterId: string;
  }>;
  searchParams: Promise<{
    conversationId?: string | string[];
  }>;
}

function normalizeStoredStyle(value: string | null): ChatStyle | undefined {
  if (!value) {
    return undefined;
  }

  return PRESETS.find(
    (preset) => preset.name.toLowerCase() === value.toLowerCase(),
  )?.name;
}

export default function StylePage({
  params,
  searchParams,
}: StylePageProps) {
  const router = useRouter();

  const { characterId } = use(params);
  const query = use(searchParams);

  const conversationId = Array.isArray(query.conversationId)
    ? query.conversationId[0]
    : query.conversationId;

  const [selected, setSelected] = useState<ChatStyle>("Warm");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      const normalizedStyle = normalizeStoredStyle(stored);

      if (normalizedStyle) {
        setSelected(normalizedStyle);

        // Keep storage in the lowercase format expected by the chat API.
        window.localStorage.setItem(
          STORAGE_KEY,
          normalizedStyle.toLowerCase(),
        );
      }
    } catch {
      // Storage can be unavailable (private mode).
    }
  }, []);

  function choose(style: ChatStyle) {
    setSelected(style);

    try {
      window.localStorage.setItem(STORAGE_KEY, style.toLowerCase());
    } catch {
      // Storage can be unavailable (private mode).
    }
  }

  function goBack() {
    if (conversationId) {
      router.replace(
        `/characters/${encodeURIComponent(characterId)}/chat/${encodeURIComponent(conversationId)}`,
        { scroll: false },
      );
      return;
    }

    router.replace(
      `/characters/${encodeURIComponent(characterId)}/chat`,
      { scroll: false },
    );
  }

  const activePreset =
    PRESETS.find((preset) => preset.name === selected) ?? PRESETS[0];

  return (
    <main
      className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain"
      aria-labelledby="style-heading"
    >
      <div className="relative mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-0 -z-10 size-64 rounded-full bg-primary/10 blur-[100px] sm:-right-24 sm:-top-12 sm:size-72"
        />

        <div className="mb-8 sm:mb-10">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border/70 bg-surface px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:border-primary/30 hover:bg-surface-raised hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="size-4" />
            Back to conversation
          </button>
        </div>

        <div className="mb-10 max-w-2xl sm:mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
            <span className="size-1.5 rounded-full bg-primary" />
            PERSONALIZATION
          </div>

          <h1
            id="style-heading"
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Your conversation,
            <span className="block bg-linear-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              your style.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-muted sm:text-base">
            Choose the overall tone you prefer when chatting with AI. This
            preference is separate from each character's individual speaking
            personality.
          </p>
        </div>

        <section className="mb-10 space-y-5 sm:mb-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Choose your tone
              </h2>
              <p className="mt-1 text-sm text-muted">
                Pick the personality that feels most natural to you.
              </p>
            </div>

            <span className="text-xs font-medium text-muted">
              {PRESETS.length} styles available
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {PRESETS.map((preset) => {
              const isSelected = selected === preset.name;

              return (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => choose(preset.name)}
                  className={`group relative isolate flex min-h-44 flex-col overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-6 ${
                    isSelected
                      ? "border-primary/50 bg-primary/[0.06] shadow-lg shadow-primary/5 ring-1 ring-primary/20"
                      : "border-border/80 bg-surface hover:border-primary/30 hover:bg-surface-raised"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -right-12 -top-16 -z-10 size-40 rounded-full bg-linear-to-br ${preset.accent} blur-2xl transition-opacity ${
                      isSelected
                        ? "opacity-100"
                        : "opacity-40 group-hover:opacity-80"
                    }`}
                  />

                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`flex size-11 items-center justify-center rounded-xl border text-xl transition-colors ${
                        isSelected
                          ? "border-primary/20 bg-primary/15 text-primary"
                          : "border-border bg-background text-muted group-hover:text-foreground"
                      }`}
                    >
                      {preset.icon}
                    </span>

                    <span
                      className={`flex size-5 items-center justify-center rounded-full border transition-all ${
                        isSelected
                          ? "border-primary bg-primary text-primary-contrast"
                          : "border-border bg-background text-transparent"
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

                  <div className="mt-5">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold">
                        {preset.name}
                      </span>

                      {isSelected && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                          Selected
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted">
                      {preset.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mb-8 overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xl shadow-black/5 sm:mb-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-5"
                  aria-hidden="true"
                >
                  <path
                    d="M8 10h8M8 14h5m-8 6 2.5-3H17a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v11a3 3 0 0 0 1 3Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div>
                <h2 className="text-sm font-semibold">Response preview</h2>
                <p className="mt-0.5 text-xs text-muted">
                  See how your selected tone might sound
                </p>
              </div>
            </div>

            <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              {selected}
            </span>
          </div>

          <div className="space-y-6 bg-background/30 p-5 sm:p-7">
            <div className="flex justify-end">
              <div className="max-w-[88%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm leading-6 text-primary-contrast shadow-lg shadow-primary/10 sm:max-w-[75%]">
                Can you help me with something?
              </div>
            </div>

            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-linear-to-br from-primary/20 to-accent/10 text-lg text-primary shadow-sm">
                ✦
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xs font-semibold">Fable AI</span>
                  <span className="size-1 rounded-full bg-primary" />
                  <span className="text-[11px] text-muted">
                    {selected} tone
                  </span>
                </div>

                <div className="inline-block max-w-full rounded-2xl rounded-tl-md border border-border/70 bg-surface px-4 py-3.5 text-sm leading-7 text-foreground shadow-sm sm:px-5">
                  {activePreset.example}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border/70 px-5 py-3 sm:px-7">
            <p className="text-xs text-muted">
              Preview only · Your selection is saved automatically.
            </p>
          </div>
        </section>

        <aside className="mb-6 flex items-start gap-3 rounded-2xl border border-border/70 bg-surface/60 p-4 sm:p-5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm text-primary">
            i
          </span>

          <div>
            <h3 className="text-sm font-semibold">
              About your preference
            </h3>
            <p className="mt-1 text-xs leading-6 text-muted sm:text-sm">
              Your preference is saved on this device. The preview illustrates
              the selected tone; actual AI responses will only change if your
              chat system reads and applies this preference.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
