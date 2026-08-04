import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/generated/prisma/enums";

export const SESSION_COOKIE = "sanchar_session";

export type Session = {
  userId: string;
  name: string;
  email: string;
  role: Role;
};

function secret() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET ?? "sanchar-saathi-studio-dev-secret-change-me",
  );
}

export async function createSessionToken(session: Session) {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
}

/** Reads the signed cookie. Returns null when signed out or the token is stale. */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      userId: String(payload.userId),
      name: String(payload.name),
      email: String(payload.email),
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

// Role rules live in roles.ts so client components can import them too.
export { SCREEN_ACCESS, canSee, canEdit } from "@/lib/roles";
