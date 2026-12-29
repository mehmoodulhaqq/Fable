
import { createServerClient } from "@supabase/ssr";
import { connection } from "next/server";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

interface CreateClientOptions {
  requestTimeoutMs?: number;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  return { url, anonKey };
}

export async function createClient(options: CreateClientOptions = {}) {
  await connection();

  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseConfig();

  const clientOptions = {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: {
        name: string;
        value: string;
        options?: Record<string, unknown>;
      }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies; the proxy refreshes sessions.
        }
      },
    },
    ...(options.requestTimeoutMs
      ? {
          global: {
            fetch: ((input: RequestInfo | URL, init?: RequestInit) => {
              const timeoutSignal = AbortSignal.timeout(
                options.requestTimeoutMs!,
              );

              const signal = init?.signal
                ? AbortSignal.any([init.signal, timeoutSignal])
                : timeoutSignal;

              return fetch(input, {
                ...init,
                signal,
              });
            }) as typeof fetch,
          },
        }
      : {}),
  };

  return createServerClient<Database>(url, anonKey, clientOptions);
}
