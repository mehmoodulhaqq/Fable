import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";
import {
  createGroup,
  listGroupsForUser,
} from "@/server/services/group-service";

function errorResponse(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error("Group request failed", error);

  return NextResponse.json(
    { error: "Could not process the request." },
    { status: 500 },
  );
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const user = await requireUser();
    const groups = await listGroupsForUser(user.id);

    return NextResponse.json({ groups });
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
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 400 },
      );
    }

    const { name } = body as Record<string, unknown>;

    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "A group name is required." },
        { status: 400 },
      );
    }

    if (name.trim().length > 60) {
      return NextResponse.json(
        { error: "Group name must be 60 characters or fewer." },
        { status: 400 },
      );
    }

    const description =
      typeof (body as Record<string, unknown>).description === "string"
        ? ((body as Record<string, unknown>).description as string)
        : null;

    const group = await createGroup(user.id, name.trim(), description);

    return NextResponse.json({ group }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
