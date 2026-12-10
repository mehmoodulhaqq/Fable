import { NextResponse } from "next/server";

const SESSION_NAME = "fable_guest_session";
const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 30, // 30 days
};

export async function GET() {
  try {
    // Set the guest session cookie via the response headers
    const sessionValue = crypto.randomUUID();

    const response = NextResponse.json({ 
      success: true,
      sessionId: sessionValue,
    });

    // Set HTTP-only cookie via response headers
    response.headers.set(
      `Set-Cookie`,
      `${SESSION_NAME}=${sessionValue}; httpOnly; secure; sameSite=lax; path=/; max-age=${COOKIE_OPTS.maxAge}`
    );

    return response;
  } catch (error) {
    console.error("Guest session creation failed", error);
    return NextResponse.json(
      { error: "Could not create guest session." },
      { status: 503 },
    );
  }
}