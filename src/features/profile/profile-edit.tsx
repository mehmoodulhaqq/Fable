"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextArea, TextField } from "@/components/form-controls";
import { ProfilePhotoField } from "@/features/profile/profile-photo-field";

export function ProfileEdit({
  displayName: initialDisplayName,
  username: initialUsername,
  description: initialDescription,
  avatarUrl: initialAvatarUrl,
}: {
  displayName: string;
  username: string | null;
  description: string | null;
  avatarUrl: string | null;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [username, setUsername] = useState(initialUsername ?? "");
  const [description, setDescription] = useState(initialDescription ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (saving) return;
    const cleanName = displayName.trim(); const cleanUsername = username.trim().toLowerCase();
    if (!cleanName || cleanName.length > 40) { setError("Display name must be 1–40 characters."); return; }
    if (cleanUsername && !/^[a-z0-9_]{3,24}$/.test(cleanUsername)) { setError("Username must be 3–24 lowercase letters, numbers, or underscores."); return; }
    if (description.trim().length > 300) { setError("Description must be 300 characters or fewer."); return; }
    setSaving(true); setError(null); setSaved(false);
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: cleanName, username: cleanUsername || null, description: description.trim() || null }) });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload && typeof payload === "object" ? (payload as { error?: unknown }).error as string | undefined ?? "Could not save your profile." : "Could not save your profile.");
      setSaved(true); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not save your profile. Check your connection."); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto grid max-w-2xl gap-6 rounded-2xl border border-border bg-surface p-4 sm:p-6 lg:p-8" noValidate>
      <ProfilePhotoField value={avatarUrl} name={displayName || "Profile"} onChanged={setAvatarUrl} />
      <div className="grid gap-4">
        <TextField label="Display name" name="displayName" autoComplete="name" value={displayName} onChange={(event) => { setDisplayName(event.target.value); setSaved(false); }} maxLength={40} required />
        <TextField label="Username" name="username" autoComplete="username" value={username} onChange={(event) => { setUsername(event.target.value.toLowerCase().replace(/\s/g, "")); setSaved(false); }} minLength={3} maxLength={24} spellCheck={false} hint="3–24 lowercase letters, numbers, or underscores." />
        <TextArea label="Description" name="description" value={description} onChange={(event) => { setDescription(event.target.value); setSaved(false); }} maxLength={300} rows={4} />
      </div>
      {error ? <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p> : null}
      {saved ? <p role="status" className="text-sm text-primary">Profile saved.</p> : null}
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="ghost" onClick={() => router.push("/profile")} disabled={saving}>Cancel</Button><Button type="submit" loading={saving}>Save changes</Button></div>
    </form>
  );
}
