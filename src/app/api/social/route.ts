import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";

function errorResponse(error: unknown) {
  if (error instanceof Error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { error: "Could not process the request." },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 401 },
      );
    }

    const myProfile = await getMyProfile();

    if (!myProfile) {
      return NextResponse.json(
        { error: "Profile not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ profile: myProfile });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 401 },
      );
    }

    const myProfile = await getMyProfile();

    if (!myProfile) {
      return NextResponse.json(
        { error: "Profile not found." },
        { status: 404 },
      );
    }

    // In a full implementation, this would handle profile updates,
    // follow/unfollow actions, and profile sharing.
    // For now, just return the current profile.
    return NextResponse.json({ profile: myProfile });
  } catch (error) {
    return errorResponse(error);
  }
}
