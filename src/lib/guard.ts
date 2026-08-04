import { NextResponse } from "next/server";
import { getSession, canEdit, type Session } from "@/lib/auth";

/** Returns the session, or a ready-made error response for API routes. */
export async function requireEdit(
  screen: string,
): Promise<{ session: Session } | { error: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  if (!canEdit(session.role, screen)) {
    return {
      error: NextResponse.json(
        { error: "Your role does not allow changes on this screen." },
        { status: 403 },
      ),
    };
  }
  return { session };
}

export async function requireSession(): Promise<
  { session: Session } | { error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  return { session };
}
