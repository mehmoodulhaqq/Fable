"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextArea, TextField } from "@/components/form-controls";

export function GroupWorkflow() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), description: description.trim() || null }) });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error((payload && typeof payload === "object" ? (payload as { error?: unknown }).error as string | undefined : undefined) ?? "Could not create the group.");
      const group = payload && typeof payload === "object" ? (payload as { group?: { id?: string } }).group : undefined;
      if (group?.id) router.push(`/groups/${group.id}`);
      else setError("Could not read the new group. Try again.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not create the group. Check your connection."); } finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto grid max-w-2xl gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6 lg:p-8">
      <div><h1 className="text-balance text-2xl font-semibold tracking-tight">Create group</h1><p className="mt-2 text-pretty text-sm leading-relaxed text-muted">Groups are for shared conversations with the same people.</p></div>
      <div className="grid gap-3">
        <TextField label="Name" name="name" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required />
        <TextArea label="Description" name="description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} maxLength={500} />
      </div>
      {error ? <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p> : null}
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="ghost" onClick={() => router.push("/chats")} disabled={submitting}>Cancel</Button><Button type="submit" loading={submitting} disabled={!name.trim()}>Create group</Button></div>
    </form>
  );
}
