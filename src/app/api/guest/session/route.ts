import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const SESSION_NAME = "fable_guest_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function isValidSessionId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 8 &&
    value.length <= 80 &&
    /^[A-Za-z0-9._-]+$/.test(value)
  );
}

function sessionCookie(value: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; secure" : "";
  return `${SESSION_NAME}=${value}; httpOnly; sameSite=lax; path=/; max-age=${MAX_AGE}${secure}`;
}

/** Ensure a guest session cookie exists, reusing a valid one when possible. */
export async function GET() {
  try {
    const cookieStore = await cookies();
    const existing = cookieStore.get(SESSION_NAME)?.value;
    const sessionId = isValidSessionId(existing)
      ? existing
      : crypto.randomUUID();

    const response = NextResponse.json({ success: true, sessionId });
    response.headers.set("Set-Cookie", sessionCookie(sessionId));
    return response;
  } catch (error) {
    console.error("Guest session creation failed", error);
    return NextResponse.json(
      { error: "Could not create guest session." },
      { status: 503 },
    );
  }
}

/** Bind an existing client-generated session id into an httpOnly cookie. */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => null);
    const sessionId =
      body && typeof body === "object"
        ? (body as { sessionId?: unknown }).sessionId
        : null;

    if (!isValidSessionId(sessionId)) {
      return NextResponse.json({ error: "Invalid session id." }, { status: 400 });
    }

    const response = NextResponse.json({ success: true, sessionId });
    response.headers.set("Set-Cookie", sessionCookie(sessionId));
    return response;
  } catch (error) {
    console.error("Guest session creation failed", error);
    return NextResponse.json(
      { error: "Could not create guest session." },
      { status: 503 },
    );
  }
}
