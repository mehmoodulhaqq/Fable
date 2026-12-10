"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextField, TextArea } from "@/components/form-controls";
import { cn } from "@/lib/utils";
import {
  CHARACTER_NAME_MAX_LENGTH,
  CHARACTER_TAGLINE_MAX_LENGTH,
  CHARACTER_DESCRIPTION_MAX_LENGTH,
  CHARACTER_DEFINITION_MAX_LENGTH,
  CHARACTER_SPEAKING_STYLE_MAX_LENGTH,
  CHARACTER_IMAGE_PROMPT_MAX_LENGTH,
  CHARACTER_GREETING_MAX_LENGTH,
  ONBOARDING_STEPS,
} from "@/lib/constants";
import { CategoryOption, CharacterVisibility } from "@/types/domain";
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
  "Name",
  "Appearance",
  "Portrait",
  "Greetings",
  "Details",
] as const;

const uploadLabelClasses =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised has-disabled:pointer-events-none has-disabled:opacity-50";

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
  const [error, setError] = useState<string | null>(null);

  async function generate(): Promise<boolean> {
    const prompt = appearance.trim();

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
      return true;
    } catch {
      setError("Could not generate images. Check your connection and try again.");
      return false;
    } finally {
      setGenerating(false);
    }
  }

  async function uploadFile(file: File): Promise<boolean> {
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
    error,
    generate,
    uploadFile,
  };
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

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => void studio.generate()}
          loading={studio.generating}
          disabled={disabled || studio.uploading}
        >
          Generate four variations
        </Button>
        <label className={cn(uploadLabelClasses, (studio.uploading || studio.generating) && "opacity-50")}>
          {studio.uploading ? "Uploading…" : "Upload an image"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={handleUpload}
            disabled={studio.uploading || studio.generating}
          />
        </label>
      </div>
      {studio.error ? (
        <p role="alert" className="text-xs text-destructive">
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
  const options: { value: CharacterVisibility; label: string; description: string }[] = [
    {
      value: "public",
      label: "Public",
      description: "Discoverable on Home and open to chats.",
    },
    {
      value: "private",
      label: "Private",
      description: "Only you can see and chat with this character.",
    },
  ];

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold text-foreground">
        Visibility
      </legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-colors has-checked:border-primary has-checked:bg-surface-raised"
        >
          <input
            type="radio"
            name="visibility"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="mt-1 size-4 accent-[var(--color-primary)]"
          />
          <span className="grid gap-0.5">
            <span className="text-sm font-medium text-foreground">
              {option.label}
            </span>
            <span className="text-xs leading-relaxed text-muted">
              {option.description}
            </span>
          </span>
        </label>
      ))}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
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
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold text-foreground">
        Tags
      </legend>
      <p className="text-xs text-muted">
        Tags choose where your character appears in discovery.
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
                "inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-contrast"
                  : "border-line bg-surface text-foreground hover:bg-surface-raised",
              )}
            >
              {category.name}
            </button>
          );
        })}
      </div>
    </fieldset>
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

  function goBack() {
    setFormError(null);
    setErrors({});
    setStep((current) => Math.max(1, current - 1));
  }

  function goNext() {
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
    setStep((current) => Math.min(ONBOARDING_STEPS, current + 1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

  function toggleCategory(id: string) {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((categoryId) => categoryId !== id)
        : [...current, id],
    );
  }

  return (
    <section className="max-w-2xl mx-auto p-6 sm:p-8 lg:p-8">
      <div className="grid gap-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Create character
            </h1>
            <p className="text-sm text-muted">
              Step {step} of {ONBOARDING_STEPS} · {WIZARD_STEPS[step - 1]}
            </p>
          </div>
        </div>

        <ol aria-label="Creation progress" className="flex gap-1.5">
          {WIZARD_STEPS.map((label, index) => (
            <li
              key={label}
              aria-current={index + 1 === step ? "step" : undefined}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                index + 1 <= step ? "bg-primary" : "bg-surface-raised",
              )}
            >
              <span className="sr-only">{label}</span>
            </li>
          ))}
        </ol>

        <form onSubmit={handleSubmit} className="grid gap-5">
          {step === 1 ? (
            <TextField
              label="Character name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={CHARACTER_NAME_MAX_LENGTH}
              error={errors.name}
              autoComplete="off"
              required
              autoFocus
            />
          ) : null}

          {step === 2 ? (
            <div className="grid gap-3">
              <TextArea
                label="Visual appearance"
                hint="Describe the character's look, style and mood. This is only used to create the portrait."
                value={studio.appearance}
                onChange={(event) => studio.setAppearance(event.target.value)}
                maxLength={CHARACTER_IMAGE_PROMPT_MAX_LENGTH}
                rows={4}
              />
              <ImageActions studio={studio} />
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-3">
              {studio.images.length > 0 ? (
                <ImageGrid
                  images={studio.images}
                  selectedUrl={studio.selectedImage}
                  onSelect={studio.setSelectedImage}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">
                  No portrait yet. Generate or upload one, or continue and add
                  one later.
                </div>
              )}
              <ImageActions studio={studio} />
              <p className="text-xs leading-relaxed text-muted">
                Four variations come from the same description. Pick your
                favourite, or regenerate.
              </p>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-5">
              <div className="grid gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    Greetings
                  </h2>
                  <span className="text-xs text-muted">
                    {greetings.length} added
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  New chats can open with one of these. Add as many as you like.
                </p>
                {greetings.map((greeting, index) => (
                  <div key={index} className="grid gap-1">
                    <TextArea
                      label={`Greeting ${index + 1}`}
                      value={greeting}
                      onChange={(event) =>
                        updateGreeting(index, event.target.value)
                      }
                      maxLength={CHARACTER_GREETING_MAX_LENGTH}
                      rows={2}
                    />
                    {greetings.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="justify-self-start"
                        onClick={() =>
                          setGreetings((current) =>
                            current.filter((_, position) => position !== index),
                          )
                        }
                      >
                        Remove greeting
                      </Button>
                    ) : null}
                  </div>
                ))}
                {errors.greetings ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.greetings}
                  </p>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  className="justify-self-start"
                  onClick={() => setGreetings((current) => [...current, ""])}
                >
                  Add greeting
                </Button>
              </div>

              <VisibilityPicker
                value={visibility}
                onChange={setVisibility}
                error={errors.visibility}
              />

              <CategoryPicker
                categories={categories}
                selectedIds={categoryIds}
                onToggle={toggleCategory}
              />
            </div>
          ) : null}

          {step === 5 ? (
            <div className="grid gap-4">
              <TextField
                label="Tagline"
                hint="A short line for character cards."
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                maxLength={CHARACTER_TAGLINE_MAX_LENGTH}
                error={errors.tagline}
                autoComplete="off"
                required
              />
              <TextArea
                label="Description"
                hint="Public background shown on the character's profile."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={CHARACTER_DESCRIPTION_MAX_LENGTH}
                error={errors.description}
                rows={4}
                required
              />
              <TextArea
                label="Character definition"
                hint="Private AI instructions: identity, personality, background, motivations and behaviour."
                value={definition}
                onChange={(event) => setDefinition(event.target.value)}
                maxLength={CHARACTER_DEFINITION_MAX_LENGTH}
                error={errors.definition}
                rows={6}
                required
              />
              <TextArea
                label="Speaking style"
                hint="How they communicate: tone, vocabulary, rhythm and catchphrases."
                value={speakingStyle}
                onChange={(event) => setSpeakingStyle(event.target.value)}
                maxLength={CHARACTER_SPEAKING_STYLE_MAX_LENGTH}
                error={errors.speakingStyle}
                rows={4}
                required
              />
            </div>
          ) : null}

          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="secondary"
              onClick={goBack}
              disabled={step === 1 || submitting}
            >
              Back
            </Button>
            {step < ONBOARDING_STEPS ? (
              <Button onClick={goNext}>Continue</Button>
            ) : (
              <Button type="submit" loading={submitting}>
                Create character
              </Button>
            )}
          </div>
        </form>
      </div>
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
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

      router.push(`/characters/${character.id}`);
      router.refresh();
    } catch {
      setFormError("Could not save the character. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-2xl mx-auto p-6 sm:p-8 lg:p-8">
      <div className="grid gap-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Edit character
          </h1>
          <p className="text-sm text-muted">
            Everything about your character in one place.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6">
          <section className="grid gap-3">
            <h2 className="text-sm font-semibold text-foreground">
              Character name
            </h2>
            <TextField
              label="Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={CHARACTER_NAME_MAX_LENGTH}
              error={errors.name}
              autoComplete="off"
              required
            />
          </section>

          <section className="grid gap-3">
            <h2 className="text-sm font-semibold text-foreground">
              Profile picture
            </h2>
            {studio.images.length > 0 ? (
              <ImageGrid
                images={studio.images}
                selectedUrl={studio.selectedImage}
                onSelect={studio.setSelectedImage}
              />
            ) : null}
            <TextArea
              label="Describe the look"
              hint="Used to regenerate four portrait variations."
              value={studio.appearance}
              onChange={(event) => studio.setAppearance(event.target.value)}
              maxLength={CHARACTER_IMAGE_PROMPT_MAX_LENGTH}
              rows={3}
            />
            <ImageActions studio={studio} />
          </section>

          <section className="grid gap-3">
            <h2 className="text-sm font-semibold text-foreground">Greetings</h2>
            {greetings.map((greeting, index) => (
              <div key={index} className="grid gap-1">
                <TextArea
                  label={`Greeting ${index + 1}`}
                  value={greeting}
                  onChange={(event) =>
                    updateGreeting(index, event.target.value)
                  }
                  maxLength={CHARACTER_GREETING_MAX_LENGTH}
                  rows={2}
                />
                {greetings.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="justify-self-start"
                    onClick={() =>
                      setGreetings((current) =>
                        current.filter((_, position) => position !== index),
                      )
                    }
                  >
                    Remove greeting
                  </Button>
                ) : null}
              </div>
            ))}
            {errors.greetings ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.greetings}
              </p>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              className="justify-self-start"
              onClick={() => setGreetings((current) => [...current, ""])}
            >
              Add greeting
            </Button>
            <VisibilityPicker
              value={visibility}
              onChange={setVisibility}
              error={errors.visibility}
            />
            <CategoryPicker
              categories={categories}
              selectedIds={categoryIds}
              onToggle={toggleCategory}
            />
          </section>

          <section className="grid gap-4">
            <h2 className="text-sm font-semibold text-foreground">Details</h2>
            <TextField
              label="Tagline"
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              maxLength={CHARACTER_TAGLINE_MAX_LENGTH}
              error={errors.tagline}
              autoComplete="off"
              required
            />
            <TextArea
              label="Description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={CHARACTER_DESCRIPTION_MAX_LENGTH}
              error={errors.description}
              rows={4}
              required
            />
            <TextArea
              label="Character definition"
              value={definition}
              onChange={(event) => setDefinition(event.target.value)}
              maxLength={CHARACTER_DEFINITION_MAX_LENGTH}
              error={errors.definition}
              rows={6}
              required
            />
            <TextArea
              label="Speaking style"
              value={speakingStyle}
              onChange={(event) => setSpeakingStyle(event.target.value)}
              maxLength={CHARACTER_SPEAKING_STYLE_MAX_LENGTH}
              error={errors.speakingStyle}
              rows={4}
              required
            />
          </section>

          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <Button type="submit" loading={saving} className="justify-self-start">
            Save changes
          </Button>
        </form>
      </div>
    </section>
  );
}