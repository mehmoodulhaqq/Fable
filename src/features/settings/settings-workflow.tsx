"use client";

import { useState } from "react";
import { Button, TextField, TextArea } from "@/components/form-controls";

const THEMES = ["Midnight Ocean", "Crimson Story", "Golden Hour", "Mystic Plum", "Enchanted Forest"];

export function SettingsWorkflow() {
  const [selectedTheme, setSelectedTheme] = useState<string>("midnight-ocean");
  const [displayName, setDisplayName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleThemeChange(theme: string) {
    setSelectedTheme(theme);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    // In a full implementation, this would save settings to the server.
    // For now, just close the editor.
    setSaving(false);
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      </div>

      <div className="grid gap-5">
        <div>
          <h2 className="text-sm font-medium text-foreground">Theme</h2>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => handleThemeChange(theme)}
                className={
                  selectedTheme === theme
                    ? "inline-flex min-h-9 items-center rounded-full border border-primary bg-primary px-3 text-[0.65rem] font-medium text-primary-contrast"
                    : "inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
                }
                aria-pressed={selectedTheme === theme}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-medium text-foreground">Display Name</h2>
          <TextField
            label="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={40}
          />
        </div>

        <div>
          <h2 className="text-sm font-medium text-foreground">Description</h2>
          <TextArea
            label="About you"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm text-danger">{error}</p>
        ) : null}

        <div>
          <Button type="submit" onClick={handleSave} loading={saving}>
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}
