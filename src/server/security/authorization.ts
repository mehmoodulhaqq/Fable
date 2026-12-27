
import type { User } from "@supabase/supabase-js";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export class AuthorizationError extends Error {
  readonly status: 401 | 403;

  constructor(message: string, status: 401 | 403 = 401) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  await connection();

  const supabase = await createClient({ requestTimeoutMs: 8_000 });
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    return null;
  }

  return data.user;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthorizationError("You need to sign in to do that.", 401);
  }

  return user;
}

export async function requireOwnership(ownerId: string): Promise<User> {
  const user = await requireUser();

  if (user.id !== ownerId) {
    throw new AuthorizationError(
      "You do not have access to this resource.",
      403,
    );
  }

  return user;
}
