
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Button, TextField, TextArea } from "@/components/form-controls";
import { ConfirmDialog } from "@/components/dialogs";
import { cn } from "@/lib/utils";
import {
  CHARACTER_NAME_MAX_LENGTH,
  CHARACTER_TAGLINE_MAX_LENGTH,
  CHARACTER_DESCRIPTION_MAX_LENGTH,
  CHARACTER_DEFINITION_MAX_LENGTH,
  CHARACTER_SPEAKING_STYLE_MAX_LENGTH,
  CHARACTER_IMAGE_PROMPT_MAX_LENGTH,
  CHARACTER_GREETING_MAX_LENGTH,
} from "@/lib/constants";
import type { CategoryOption, CharacterVisibility } from "@/types/domain";
import { ImageGrid } from "@/features/characters/imagine-workflow";

export interface CharacterEditorValues {
  id: string;
  name: string;
  tagline: string;
  description: string;
  definition: string;
  speakingStyle: string;
  visibility: CharacterVisibility;
  avatarUrl: string | null;
  greetings: string[];
  categoryIds: string[];
}

const WIZARD_STEPS = [
  { title: "Identity", description: "Give your character a name." },
  { title: "Appearance", description: "Describe their visual identity." },
  { title: "Portrait", description: "Choose their profile image." },
  { title: "Personality", description: "Set greetings and discovery." },
  { title: "Details", description: "Bring their personality to life." },
] as const;

const uploadLabelClasses =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-5 text-sm font-semibold text-white transition-all hover:border-cyan-400/40 hover:bg-white/10 has-disabled:pointer-events-none has-disabled:opacity-50";

const panelClasses =
  "rounded-3xl border border-white/[0.09] bg-[#111827]/75 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-7";

const fieldHeadingClasses =
  "text-sm font-semibold tracking-wide text-white";

function readError(payload: unknown): string | null {
  if (
    payload &&
    typeof payload === "object" &&
    typeof (payload as { error?: unknown }).error === "string"
  ) {
    return (payload as { error: string }).error;
  }

  return null;
}

function readImageUrls(payload: unknown): string[] {
  const images =
    payload && typeof payload === "object"
      ? (payload as { images?: unknown }).images
      : null;

  if (!Array.isArray(images)) {
    return [];
  }

  return images
    .map((item) =>
      item &&
      typeof item === "object" &&
      typeof (item as { url?: unknown }).url === "string"
        ? (item as { url: string }).url
        : null,
    )
    .filter((url): url is string => Boolean(url));
}

function useImageStudio(initialAppearance = "", initialAvatar: string | null) {
  const [appearance, setAppearance] = useState(initialAppearance);
  const [images, setImages] = useState<string[]>(
    initialAvatar ? [initialAvatar] : [],
  );
  const [selectedImage, setSelectedImage] = useState<string | null>(
    initialAvatar,
  );
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [generationSuccess, setGenerationSuccess] = useState<number | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  async function generate(): Promise<boolean> {
    const prompt = appearance.trim();

    setUploadSuccess(false);
    setGenerationSuccess(null);

    if (prompt.length < 10) {
      setError("Describe the appearance in a little more detail.");
      return false;
    }

    setGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate", prompt }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(readError(payload) ?? "Could not generate images.");
        return false;
      }

      const urls = readImageUrls(payload);

      if (urls.length === 0) {
        setError("The image service returned no images.");
        return false;
      }

      setImages(urls);
      setSelectedImage(urls[0]);
      setGenerationSuccess(urls.length);
      return true;
    } catch {
      setError("Could not generate images. Check your connection and try again.");
      return false;
    } finally {
      setGenerating(false);
    }
  }

  async function uploadFile(file: File): Promise<boolean> {
    setUploadSuccess(false);
    setGenerationSuccess(null);

    if (file.size > 5 * 1024 * 1024) {
      setError("Images must be 5 MB or smaller.");
      return false;
    }

    setUploading(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/images", {
        method: "POST",
        body: form,
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(readError(payload) ?? "Could not upload the image.");
        return false;
      }

      const url =
        payload && typeof payload === "object"
          ? (payload as { url?: unknown }).url
          : null;

      if (typeof url !== "string") {
        setError("Could not upload the image.");
        return false;
      }

      setImages([url]);
      setSelectedImage(url);
      setUploadSuccess(true);
      return true;
    } catch {
      setError("Could not upload the image. Check your connection and try again.");
      return false;
    } finally {
      setUploading(false);
    }
  }

  return {
    appearance,
    setAppearance,
    images,
    selectedImage,
    setSelectedImage,
    generating,
    uploading,
    uploadSuccess,
    generationSuccess,
    error,
    generate,
    uploadFile,
  };
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5 grid gap-1.5">
      {eyebrow ? (
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-lg font-semibold tracking-tight text-white">
        {title}
      </h2>
      {description ? (
        <p className="max-w-xl text-sm leading-relaxed text-slate-400">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function ImageActions({
  studio,
  disabled,
}: {
  studio: ReturnType<typeof useImageStudio>;
  disabled?: boolean;
}) {
  function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (file) {
      void studio.uploadFile(file);
    }
  }

  const busy = Boolean(disabled) || studio.generating || studio.uploading;

  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="primary"
          onClick={() => void studio.generate()}
          loading={studio.generating}
          disabled={busy}
          className="min-h-11 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-950/30 hover:brightness-110"
        >
          {studio.generating
            ? "Generating images…"
            : "Generate four variations"}
        </Button>

        <label
          className={cn(
            uploadLabelClasses,
            busy && "pointer-events-none opacity-50",
          )}
        >
          <span aria-hidden="true">
            {studio.uploadSuccess ? "✓" : "↑"}
          </span>
          {studio.uploading
            ? "Uploading…"
            : studio.uploadSuccess
              ? "Image uploaded"
              : "Upload an image"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={handleUpload}
            disabled={busy}
          />
        </label>
      </div>

      {studio.generationSuccess !== null ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-xs font-medium text-emerald-300"
        >
          ✓ {studio.generationSuccess}{" "}
          {studio.generationSuccess === 1 ? "portrait" : "portraits"} generated
          successfully! Your images are ready to choose.
        </p>
      ) : null}

      {studio.uploadSuccess ? (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-emerald-300"
        >
          ✓ Your image has been uploaded successfully.
        </p>
      ) : null}

      {studio.error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-3 py-2 text-xs text-red-300"
        >
          {studio.error}
        </p>
      ) : null}
    </div>
  );
}

function VisibilityPicker({
  value,
  onChange,
  error,
}: {
  value: CharacterVisibility;
  onChange: (value: CharacterVisibility) => void;
  error?: string;
}) {
  const options: {
    value: CharacterVisibility;
    label: string;
    description: string;
    symbol: string;
  }[] = [
    {
      value: "public",
      label: "Public",
      description: "Discoverable on Home and open to chats.",
      symbol: "◎",
    },
    {
      value: "private",
      label: "Private",
      description: "Only you can see and chat with this character.",
      symbol: "◈",
    },
  ];

  return (
    <fieldset className="grid gap-3">
      <legend className={fieldHeadingClasses}>Visibility</legend>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const active = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "relative flex cursor-pointer gap-3 rounded-2xl border p-4 transition-all",
                active
                  ? "border-cyan-400/50 bg-cyan-400/[0.08] shadow-[0_0_24px_rgba(34,211,238,0.07)]"
                  : "border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]",
              )}
            >
              <input
                type="radio"
                name="visibility"
                value={option.value}
                checked={active}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />

              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl text-lg",
                  active
                    ? "bg-cyan-400/15 text-cyan-300"
                    : "bg-white/[0.06] text-slate-400",
                )}
              >
                {option.symbol}
              </span>

              <span className="grid gap-1">
                <span className="text-sm font-semibold text-white">
                  {option.label}
                </span>
                <span className="text-xs leading-relaxed text-slate-400">
                  {option.description}
                </span>
              </span>

              <span
                className={cn(
                  "absolute right-3 top-3 size-2 rounded-full",
                  active
                    ? "bg-cyan-300 shadow-[0_0_9px_rgba(103,232,249,0.8)]"
                    : "bg-slate-700",
                )}
              />
            </label>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function CategoryPicker({
  categories,
  selectedIds,
  onToggle,
}: {
  categories: CategoryOption[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <fieldset className="grid gap-3">
      <legend className={fieldHeadingClasses}>Discovery tags</legend>
      <p className="text-xs leading-relaxed text-slate-400">
        Choose where your character appears in discovery.
      </p>

      <div className="flex flex-wrap gap-2">
        {categories.map((category) => {
          const active = selectedIds.includes(category.id);

          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(category.id)}
              className={cn(
                "inline-flex min-h-9 items-center rounded-full border px-4 text-xs font-semibold transition-all",
                active
                  ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200 shadow-[0_0_15px_rgba(34,211,238,0.06)]"
                  : "border-white/10 bg-white/[0.035] text-slate-400 hover:border-white/25 hover:text-white",
              )}
            >
              {active ? "✓ " : "+ "}
              {category.name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function GreetingFields({
  greetings,
  errors,
  onChange,
  onAdd,
  onRemove,
  maxLength,
}: {
  greetings: string[];
  errors: Record<string, string>;
  onChange: (index: number, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  maxLength?: number;
}) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Opening greetings</h3>
          <p className="mt-1 text-xs text-slate-400">
            The first message someone sees when starting a chat.
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
          {greetings.length} added
        </span>
      </div>

      {greetings.map((greeting, index) => (
        <div
          key={index}
          className="rounded-2xl border border-white/[0.08] bg-black/10 p-3 sm:p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Greeting {index + 1}
            </span>
            {greetings.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemove(index)}
                className="min-h-8 px-2 text-xs text-slate-400 hover:text-red-300"
              >
                Remove
              </Button>
            ) : null}
          </div>

          <TextArea
            label={`Greeting ${index + 1}`}
            value={greeting}
            onChange={(event) => onChange(index, event.target.value)}
            {...(maxLength !== undefined ? { maxLength } : {})}
            rows={3}
            className="border-white/10 bg-[#0b1220] focus-visible:border-cyan-400 focus-visible:ring-cyan-400/10"
          />
        </div>
      ))}

      {errors.greetings ? (
        <p role="alert" className="text-xs text-red-300">
          {errors.greetings}
        </p>
      ) : null}

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onAdd}
        className="justify-self-start rounded-xl border-dashed border-white/15 bg-white/[0.025] text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
      >
        + Add another greeting
      </Button>
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm text-red-300"
    >
      {message}
    </p>
  );
}

function WorkflowHeader({
  mode,
  title,
  description,
}: {
  mode: "create" | "edit";
  title: string;
  description: string;
}) {
  return (
    <div className="relative mb-6 overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#14243a] via-[#111827] to-[#17132d] p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 size-52 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-3 py-1.5">
          <span className="size-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">
            {mode === "create" ? "Character studio" : "Character settings"}
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

export function CreateCharacterWizard({
  categories,
}: {
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const studio = useImageStudio("", null);
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [greetings, setGreetings] = useState<string[]>([""]);
  const [visibility, setVisibility] = useState<CharacterVisibility>("public");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [definition, setDefinition] = useState("");
  const [speakingStyle, setSpeakingStyle] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDestination, setPendingDestination] = useState<string | null>(
    null,
  );

  const totalSteps = WIZARD_STEPS.length;
  const currentStep = WIZARD_STEPS[step - 1];
  const imageBusy = studio.generating || studio.uploading;

  const hasUnsavedChanges = Boolean(
    name ||
      studio.appearance ||
      studio.selectedImage ||
      tagline ||
      description ||
      definition ||
      speakingStyle ||
      greetings.some(Boolean) ||
      visibility !== "public" ||
      categoryIds.length > 0,
  );

  useEffect(() => {
    function handleNavigation(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (!(target instanceof Element)) return;

      const link = target.closest("a[href]");

      if (!(link instanceof HTMLAnchorElement)) return;

      if (
        link.target === "_blank" ||
        link.hasAttribute("download")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);

      if (destination.origin !== window.location.origin) return;

      const currentPath = window.location.pathname;

      if (
        destination.pathname === currentPath &&
        destination.search === window.location.search &&
        destination.hash
      ) {
        return;
      }

      if (!hasUnsavedChanges) return;

      event.preventDefault();
      event.stopPropagation();

      setPendingDestination(
        `${destination.pathname}${destination.search}${destination.hash}`,
      );
      setConfirmOpen(true);
    }

    document.addEventListener("click", handleNavigation, true);

    return () => {
      document.removeEventListener("click", handleNavigation, true);
    };
  }, [hasUnsavedChanges]);

  function goBack() {
    if (imageBusy || submitting) return;

    setFormError(null);
    setErrors({});

    if (step > 1) {
      setStep((current) => current - 1);
      return;
    }

    if (hasUnsavedChanges) {
      setPendingDestination(null);
      setConfirmOpen(true);
      return;
    }

    router.back();
  }

  function goNext() {
    if (imageBusy || submitting) return;

    setFormError(null);

    if (step === 1 && !name.trim()) {
      setErrors({ name: "Give your character a name." });
      return;
    }

    if (
      step === 4 &&
      greetings.every((greeting) => !greeting.trim())
    ) {
      setErrors({ greetings: "Add at least one greeting." });
      return;
    }

    setErrors({});
    setStep((current) => Math.min(totalSteps, current + 1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (imageBusy || submitting) {
      setFormError("Wait for the image operation to finish before creating your character.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setErrors({});

    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          tagline,
          description,
          definition,
          speakingStyle,
          visibility,
          greetings: greetings
            .map((greeting) => greeting.trim())
            .filter(Boolean),
          categoryIds,
          avatarUrl: studio.selectedImage,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const fieldErrors =
          payload && typeof payload === "object"
            ? (payload as { errors?: Record<string, string> }).errors
            : undefined;

        if (fieldErrors) {
          setErrors(fieldErrors);
        }

        setFormError(readError(payload) ?? "Could not create the character.");
        return;
      }

      const id =
        payload && typeof payload === "object"
          ? (payload as { id?: unknown }).id
          : null;

      if (typeof id !== "string") {
        setFormError("Could not create the character.");
        return;
      }

      router.push(`/characters/${id}`);
      router.refresh();
    } catch {
      setFormError("Could not create the character. Check your connection.");
    } finally {
      setSubmitting(false);
    }
  }

  function updateGreeting(index: number, value: string) {
    setGreetings((current) =>
      current.map((greeting, position) =>
        position === index ? value : greeting,
      ),
    );
  }

  function removeGreeting(index: number) {
    setGreetings((current) =>
      current.filter((_, position) => position !== index),
    );
  }

  function toggleCategory(id: string) {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((categoryId) => categoryId !== id)
        : [...current, id],
    );
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <WorkflowHeader
        mode="create"
        title="Create your character"
        description="Build a personality, design their appearance, and give them a voice. Your next conversation starts here."
      />

      <div className={panelClasses}>
        <div className="mb-7 grid gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                Creation process
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                {currentStep.title}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {currentStep.description}
              </p>
            </div>

            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-300">
              {String(step).padStart(2, "0")} / {String(totalSteps).padStart(2, "0")}
            </span>
          </div>

          <ol
            aria-label="Character creation progress"
            className="grid grid-cols-5 gap-2"
          >
            {WIZARD_STEPS.map((item, index) => (
              <li
                key={item.title}
                aria-current={index + 1 === step ? "step" : undefined}
                className="grid gap-2"
              >
                <div
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    index + 1 <= step
                      ? "bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_12px_rgba(34,211,238,0.25)]"
                      : "bg-white/10",
                  )}
                />
                <span
                  className={cn(
                    "hidden text-[10px] font-medium sm:block",
                    index + 1 === step
                      ? "text-cyan-200"
                      : index + 1 < step
                        ? "text-slate-300"
                        : "text-slate-600",
                  )}
                >
                  {item.title}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6">
          {step === 1 ? (
            <div className="grid gap-5">
              <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.045] p-4">
                <p className="text-sm font-semibold text-cyan-100">
                  Every great character starts with a name.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Choose something memorable. You can shape their personality and appearance in the next steps.
                </p>
              </div>

              <TextField
                label="Character name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={errors.name}
                autoComplete="off"
                required
                autoFocus
                className="border-white/10 bg-[#0b1220]"
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-5">
              <div className="rounded-2xl border border-white/[0.08] bg-black/10 p-4">
                <p className="text-sm font-semibold text-white">
                  Picture them in your imagination.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Describe their face, clothing, hairstyle, setting, art style, and overall mood. This description is used to create their portrait.
                </p>
              </div>

              <TextArea
                label="Visual appearance"
                hint="Be descriptive. A detailed prompt gives the image generator more direction."
                value={studio.appearance}
                onChange={(event) => studio.setAppearance(event.target.value)}
                rows={6}
                className="border-white/10 bg-[#0b1220]"
              />

              <ImageActions studio={studio} />
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-5">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Choose their portrait
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Select the image that best represents your character. You can also upload your own image or generate another set.
                </p>
              </div>

              {studio.images.length > 0 ? (
                <ImageGrid
                  images={studio.images}
                  selectedUrl={studio.selectedImage}
                  onSelect={studio.setSelectedImage}
                />
              ) : (
                <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-white/15 bg-black/10 p-6 text-center">
                  <div>
                    <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.07] text-2xl text-cyan-200">
                      ◈
                    </div>
                    <p className="text-sm font-semibold text-white">
                      Your portrait is waiting
                    </p>
                    <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                      Generate a portrait from your description or upload an image. You can also continue without one.
                    </p>
                  </div>
                </div>
              )}

              <ImageActions studio={studio} />

              {studio.selectedImage ? (
                <p className="text-xs text-emerald-300">
                  ✓ Portrait selected
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-7">
              <GreetingFields
                greetings={greetings}
                errors={errors}
                onChange={updateGreeting}
                onAdd={() => setGreetings((current) => [...current, ""])}
                onRemove={removeGreeting}
              />

              <div className="h-px bg-white/[0.08]" />

              <VisibilityPicker
                value={visibility}
                onChange={setVisibility}
                error={errors.visibility}
              />

              <div className="h-px bg-white/[0.08]" />

              <CategoryPicker
                categories={categories}
                selectedIds={categoryIds}
                onToggle={toggleCategory}
              />
            </div>
          ) : null}

          {step === 5 ? (
            <div className="grid gap-5">
              <div className="rounded-2xl border border-violet-400/15 bg-violet-400/[0.045] p-4">
                <p className="text-sm font-semibold text-violet-100">
                  Give your character depth.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  These details shape how your character is presented and how they behave in conversations.
                </p>
              </div>

              <TextField
                label="Tagline"
                hint="A short line displayed on character cards."
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                error={errors.tagline}
                autoComplete="off"
                required
                className="border-white/10 bg-[#0b1220]"
              />

              <TextArea
                label="Description"
                hint="A public background shown on the character's profile."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                error={errors.description}
                rows={4}
                required
                className="border-white/10 bg-[#0b1220]"
              />

              <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.035] p-4">
                <TextArea
                  label="Character definition"
                  hint="Private AI instructions: identity, personality, background, motivations, boundaries, and behaviour."
                  value={definition}
                  onChange={(event) => setDefinition(event.target.value)}
                  error={errors.definition}
                  rows={7}
                  required
                  className="border-white/10 bg-[#0b1220]"
                />
              </div>

              <TextArea
                label="Speaking style"
                hint="How they communicate: tone, vocabulary, rhythm, humour, and catchphrases."
                value={speakingStyle}
                onChange={(event) => setSpeakingStyle(event.target.value)}
                error={errors.speakingStyle}
                rows={4}
                required
                className="border-white/10 bg-[#0b1220]"
              />
            </div>
          ) : null}

          <FormError message={formError} />

          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="secondary"
              onClick={goBack}
              disabled={submitting || imageBusy}
              className="rounded-xl border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
            >
              ← Back
            </Button>

            {step < totalSteps ? (
              <Button
                type="button"
                onClick={goNext}
                disabled={submitting || imageBusy}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-blue-950/30 hover:brightness-110"
              >
                Continue <span aria-hidden="true">→</span>
              </Button>
            ) : (
              <Button
                type="submit"
                loading={submitting}
                disabled={imageBusy}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-blue-950/30 hover:brightness-110"
              >
                Create character <span aria-hidden="true">✦</span>
              </Button>
            )}
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);

          if (!open) {
            setPendingDestination(null);
          }
        }}
        title="Leave character creation?"
        description="You have unsaved changes. If you leave now, your character creation progress will be lost."
        confirmLabel="Leave"
        cancelLabel="Stay"
        destructive
        onConfirm={() => {
          if (pendingDestination) {
            router.push(pendingDestination);
          } else {
            router.back();
          }
        }}
      />
    </section>
  );
}

export function CharacterEditor({
  character,
  categories,
}: {
  character: CharacterEditorValues;
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const studio = useImageStudio("", character.avatarUrl);
  const [name, setName] = useState(character.name);
  const [tagline, setTagline] = useState(character.tagline);
  const [description, setDescription] = useState(character.description);
  const [definition, setDefinition] = useState(character.definition);
  const [speakingStyle, setSpeakingStyle] = useState(character.speakingStyle);
  const [visibility, setVisibility] = useState(character.visibility);
  const [categoryIds, setCategoryIds] = useState(character.categoryIds);
  const [greetings, setGreetings] = useState(
    character.greetings.length > 0 ? character.greetings : [""],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const imageBusy = studio.generating || studio.uploading;

  function toggleCategory(id: string) {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((categoryId) => categoryId !== id)
        : [...current, id],
    );
  }

  function updateGreeting(index: number, value: string) {
    setGreetings((current) =>
      current.map((greeting, position) =>
        position === index ? value : greeting,
      ),
    );
  }

  function removeGreeting(index: number) {
    setGreetings((current) =>
      current.filter((_, position) => position !== index),
    );
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${character.name}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setFormError(null);

    try {
      const response = await fetch("/api/characters", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: character.id }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setFormError(
          readError(payload) ?? "Could not delete the character.",
        );
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setFormError(
        "Could not delete the character. Check your connection and try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (imageBusy || saving || deleting || saved) {
      return;
    }

    setSaving(true);
    setSaved(false);
    setFormError(null);
    setErrors({});

    try {
      const response = await fetch("/api/characters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: character.id,
          name,
          tagline,
          description,
          definition,
          speakingStyle,
          visibility,
          greetings: greetings
            .map((greeting) => greeting.trim())
            .filter(Boolean),
          categoryIds,
          avatarUrl: studio.selectedImage,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const fieldErrors =
          payload && typeof payload === "object"
            ? (payload as { errors?: Record<string, string> }).errors
            : undefined;

        if (fieldErrors) {
          setErrors(fieldErrors);
        }

        setFormError(readError(payload) ?? "Could not save the character.");
        return;
      }

      setSaved(true);
      setSaving(false);

      // Keep the success confirmation visible before leaving the editor.
      await new Promise((resolve) => window.setTimeout(resolve, 1200));

      router.push(`/characters/${character.id}`);
      router.refresh();
    } catch {
      setSaved(false);
      setFormError("Could not save the character. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <WorkflowHeader
        mode="edit"
        title="Edit your character"
        description="Refine their identity, update their portrait, and fine-tune the way they interact with people."
      />

      <form onSubmit={handleSubmit} className="grid gap-5">
        <div className={panelClasses}>
          <SectionHeading
            eyebrow="01 · Identity"
            title="Character identity"
            description="The name and short introduction people see when they discover your character."
          />

          <div className="grid gap-4">
            <TextField
              label="Character name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
              }}
              maxLength={CHARACTER_NAME_MAX_LENGTH}
              error={errors.name}
              autoComplete="off"
              required
              className="border-white/10 bg-[#0b1220]"
            />

            <TextField
              label="Tagline"
              hint="A short line displayed on character cards."
              value={tagline}
              onChange={(event) => {
                setTagline(event.target.value);
                setSaved(false);
              }}
              maxLength={CHARACTER_TAGLINE_MAX_LENGTH}
              error={errors.tagline}
              autoComplete="off"
              required
              className="border-white/10 bg-[#0b1220]"
            />

            <TextArea
              label="Description"
              hint="Public background shown on the character's profile."
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setSaved(false);
              }}
              maxLength={CHARACTER_DESCRIPTION_MAX_LENGTH}
              error={errors.description}
              rows={4}
              required
              className="border-white/10 bg-[#0b1220]"
            />
          </div>
        </div>

        <div className={panelClasses}>
          <SectionHeading
            eyebrow="02 · Appearance"
            title="Profile portrait"
            description="Choose an existing portrait, generate new variations, or upload an image."
          />

          {studio.images.length > 0 ? (
            <div className="mb-5">
              <ImageGrid
                images={studio.images}
                selectedUrl={studio.selectedImage}
                onSelect={(url) => {
                  studio.setSelectedImage(url);
                  setSaved(false);
                }}
              />
            </div>
          ) : (
            <div className="mb-5 rounded-2xl border border-dashed border-white/15 bg-black/10 p-5 text-center">
              <p className="text-sm font-medium text-white">
                No portrait available
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Generate a new portrait or upload an image.
              </p>
            </div>
          )}

          <div className="grid gap-4">
            <TextArea
              label="Describe the look"
              hint="Used to generate four portrait variations."
              value={studio.appearance}
              onChange={(event) => studio.setAppearance(event.target.value)}
              maxLength={CHARACTER_IMAGE_PROMPT_MAX_LENGTH}
              rows={4}
              className="border-white/10 bg-[#0b1220]"
            />

            <ImageActions studio={studio} />
          </div>
        </div>

        <div className={panelClasses}>
          <SectionHeading
            eyebrow="03 · Conversation"
            title="Opening greetings"
            description="Control how new conversations begin. Add multiple greetings if you want users to have different starting points."
          />

          <GreetingFields
            greetings={greetings}
            errors={errors}
            onChange={(index, value) => {
              updateGreeting(index, value);
              setSaved(false);
            }}
            onAdd={() => {
              setGreetings((current) => [...current, ""]);
              setSaved(false);
            }}
            onRemove={(index) => {
              removeGreeting(index);
              setSaved(false);
            }}
            maxLength={CHARACTER_GREETING_MAX_LENGTH}
          />
        </div>

        <div className={panelClasses}>
          <SectionHeading
            eyebrow="04 · Discovery"
            title="Visibility and tags"
            description="Decide who can find your character and where they appear."
          />

          <div className="grid gap-6">
            <VisibilityPicker
              value={visibility}
              onChange={(value) => {
                setVisibility(value);
                setSaved(false);
              }}
              error={errors.visibility}
            />

            <div className="h-px bg-white/[0.08]" />

            <CategoryPicker
              categories={categories}
              selectedIds={categoryIds}
              onToggle={(id) => {
                toggleCategory(id);
                setSaved(false);
              }}
            />
          </div>
        </div>

        <div className={panelClasses}>
          <SectionHeading
            eyebrow="05 · Personality"
            title="Character definition"
            description="These instructions help shape the character's personality and responses."
          />

          <div className="grid gap-5">
            <TextArea
              label="Character definition"
              hint="Private AI instructions: identity, personality, background, motivations, boundaries, and behaviour."
              value={definition}
              onChange={(event) => {
                setDefinition(event.target.value);
                setSaved(false);
              }}
              maxLength={CHARACTER_DEFINITION_MAX_LENGTH}
              error={errors.definition}
              rows={7}
              required
              className="border-white/10 bg-[#0b1220]"
            />

            <TextArea
              label="Speaking style"
              hint="How they communicate: tone, vocabulary, rhythm, humour, and catchphrases."
              value={speakingStyle}
              onChange={(event) => {
                setSpeakingStyle(event.target.value);
                setSaved(false);
              }}
              maxLength={CHARACTER_SPEAKING_STYLE_MAX_LENGTH}
              error={errors.speakingStyle}
              rows={5}
              required
              className="border-white/10 bg-[#0b1220]"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-red-400/20 bg-red-400/[0.035] p-5 sm:p-7">
          <h2 className="text-sm font-semibold text-red-300">
            Delete character
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Permanently delete this character. This action cannot be undone.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleDelete()}
            loading={deleting}
            disabled={saving || imageBusy || deleting}
            className="mt-4 rounded-xl border border-red-400/30 bg-red-400/[0.08] text-red-300 hover:bg-red-400/[0.15]"
          >
            Delete character
          </Button>
        </div>

        {saved ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm font-medium text-emerald-300"
          >
            ✓ Changes saved successfully! Returning to your character…
          </p>
        ) : null}

        <FormError message={formError} />

        <div className="flex flex-col-reverse gap-3 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(`/characters/${character.id}`)}
            disabled={saving || imageBusy || deleting || saved}
            className="rounded-xl border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={saving}
            disabled={imageBusy || deleting || saved}
            className={cn(
              "rounded-xl text-white shadow-lg transition-all",
              saved
                ? "bg-emerald-600 shadow-emerald-950/30"
                : "bg-gradient-to-r from-cyan-500 to-blue-600 shadow-blue-950/30 hover:brightness-110",
            )}
          >
            {saving
              ? "Saving changes…"
              : saved
                ? "Saved ✓"
                : "Save changes ✓"}
          </Button>
        </div>
      </form>
    </section>
  );
}
