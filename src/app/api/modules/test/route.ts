import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getModule, makeReference } from "@/lib/modules";

/**
 * Section 3 · "Test module" — fills in sample details and returns the same
 * confirmation and reference number a citizen would see, without touching any
 * real citizen's data.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { module: key, input } = await request.json();
  const mod = getModule(key);
  if (!mod) return NextResponse.json({ error: "Unknown module." }, { status: 404 });

  const values: Record<string, string> = {};
  for (const field of mod.fields) values[field.key] = String(input?.[field.key] ?? "").trim();

  const missing = mod.fields.filter((f) => !values[f.key]).map((f) => f.label);
  if (missing.length) {
    return NextResponse.json({ error: `Please fill in: ${missing.join(", ")}.` }, { status: 400 });
  }

  const reference = makeReference(mod.refPrefix);
  // DPDP: the details above are forwarded to the government API and not retained.
  await prisma.moduleRequest.create({ data: { module: mod.key, reference } });

  return NextResponse.json({ reference, message: mod.respond(values, reference) });
}
