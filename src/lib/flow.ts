/**
 * The flow runtime. It walks a bot's blocks exactly as the citizen would
 * experience them on WhatsApp, and is shared by the live simulator (Preview)
 * and by the shared-number routing described in Section 9.
 */
import { prisma } from "@/lib/db";
import { getModule, makeReference, mask } from "@/lib/modules";
import type { Block, Edge } from "@/generated/prisma/client";
import { LANGUAGES, parseOptions, type Option } from "@/lib/shared";

export type { Option };

type Graph = { blocks: Block[]; edges: Edge[] };

function nextBlock(graph: Graph, from: Block, branch?: string): Block | null {
  const outgoing = graph.edges.filter((e) => e.fromId === from.id);
  const matched = branch != null ? outgoing.find((e) => e.branch === branch) : undefined;
  const chosen = matched ?? outgoing.find((e) => !e.branch) ?? outgoing[0];
  if (!chosen) return null;
  return graph.blocks.find((b) => b.id === chosen.toId) ?? null;
}

/** Builds the numbered prompt an Ask-language block shows. */
function languagePrompt(block: Block, languages: string[]) {
  if (block.message.trim()) return block.message;
  const list = languages
    .map((code, i) => `${i + 1} for ${LANGUAGES[code] ?? code}`)
    .join(", ");
  return `Welcome! Reply ${list}.`;
}

function menuPrompt(block: Block) {
  const options = parseOptions(block.options);
  if (!options.length) return block.message;
  const lines = options.map((o) => `${o.key}. ${o.text}`).join("\n");
  return block.message.trim() ? `${block.message}\n${lines}` : lines;
}

export type Reply = { text: string };

type StepResult = {
  replies: Reply[];
  cursor: string | null;
  /** Set when the runtime is parked on a block that needs the citizen to type. */
  awaiting: boolean;
  variables: Record<string, string>;
  status: "ACTIVE" | "ENDED" | "HANDED_OVER";
  ticket?: string;
};

async function loadGraph(botId: string): Promise<Graph> {
  const [blocks, edges] = await Promise.all([
    prisma.block.findMany({ where: { botId } }),
    prisma.edge.findMany({ where: { botId } }),
  ]);
  return { blocks, edges };
}

/**
 * Runs the flow forward from `cursor` until it needs input or the chat ends.
 * `input` is the citizen's latest message; it is consumed by the block the
 * runtime was parked on.
 */
async function run(opts: {
  sessionId: string;
  botId: string;
  languages: string[];
  cursor: string | null;
  variables: Record<string, string>;
  input?: string;
  consumeInput: boolean;
  phone: string;
}): Promise<StepResult> {
  const graph = await loadGraph(opts.botId);
  const variables = { ...opts.variables };
  const replies: Reply[] = [];
  let status: StepResult["status"] = "ACTIVE";
  let ticket: string | undefined;

  let current: Block | null = opts.cursor
    ? (graph.blocks.find((b) => b.id === opts.cursor) ?? null)
    : (graph.blocks.find((b) => b.type === "START") ?? graph.blocks[0] ?? null);

  if (!current) {
    return {
      replies: [{ text: "This bot has no blocks yet. Add a Start block in the Bot Builder." }],
      cursor: null,
      awaiting: false,
      variables,
      status: "ENDED",
    };
  }

  // The block we were parked on consumes the citizen's message first.
  let branch: string | undefined;
  if (opts.consumeInput) {
    const input = (opts.input ?? "").trim();
    variables.__last = input;

    if (current.type === "ASK_LANGUAGE") {
      const picked = resolveLanguage(input, opts.languages);
      if (!picked) {
        replies.push({ text: languagePrompt(current, opts.languages) });
        return { replies, cursor: current.id, awaiting: true, variables, status };
      }
      variables.__language = picked;
    } else if (current.type === "QUESTION") {
      variables[current.label || "answer"] = input;
      // Modules fall back to this when no answer matches their field name.
      variables.__lastAnswer = input;
    } else if (current.type === "MENU") {
      const options = parseOptions(current.options);
      const match = matchOption(input, options);
      if (!match) {
        const fallback = await knowledgeBaseAnswer(input);
        if (fallback) {
          replies.push({ text: fallback });
        } else {
          await prisma.unhandledQuery.create({ data: { text: input.slice(0, 300) } });
          replies.push({ text: "Sorry, I did not understand that." });
        }
        replies.push({ text: menuPrompt(current) });
        return { replies, cursor: current.id, awaiting: true, variables, status };
      }
      variables[current.label || "menu"] = match.key;
      variables.__choice = match.key;
      branch = match.key;
    }

    current = nextBlock(graph, current, branch);
    branch = undefined;
  }

  // Walk forward until something needs the citizen, or we run out of blocks.
  const guard = new Set<string>();
  while (current) {
    if (guard.has(current.id)) break; // a loop with no input would spin forever
    guard.add(current.id);

    switch (current.type) {
      case "START":
        break;

      case "MESSAGE":
        if (current.message.trim()) replies.push({ text: fill(current.message, variables) });
        break;

      case "ASK_LANGUAGE":
        replies.push({ text: languagePrompt(current, opts.languages) });
        return { replies, cursor: current.id, awaiting: true, variables, status };

      case "QUESTION":
        replies.push({ text: fill(current.message, variables) });
        return { replies, cursor: current.id, awaiting: true, variables, status };

      case "MENU":
        replies.push({ text: fill(menuPrompt(current), variables) });
        return { replies, cursor: current.id, awaiting: true, variables, status };

      case "MODULE": {
        const mod = getModule(current.module);
        if (!mod) {
          replies.push({ text: "This service is not available right now." });
          break;
        }
        // Collect what the module needs from the answers gathered so far.
        const input: Record<string, string> = {};
        for (const field of mod.fields) {
          input[field.key] =
            variables[field.key] ??
            variables[current.label] ??
            variables.__lastAnswer ??
            variables.__last ??
            "";
        }
        const reference = makeReference(mod.refPrefix);
        // DPDP: only the module, reference and status are stored.
        await prisma.moduleRequest.create({
          data: { module: mod.key, reference, sessionId: opts.sessionId },
        });
        variables.__reference = reference;
        replies.push({ text: mod.respond(input, reference) });
        break;
      }

      case "CONDITION": {
        const value = variables[current.label] ?? variables.__choice ?? variables.__last ?? "";
        current = nextBlock(graph, current, value);
        continue;
      }

      case "HANDOVER": {
        if (current.message.trim()) replies.push({ text: fill(current.message, variables) });
        ticket = await openGrievance({
          sessionId: opts.sessionId,
          botId: opts.botId,
          phone: opts.phone,
          label: current.label || "Agent",
          variables,
        });
        replies.push({ text: `Your grievance is logged. Ticket: ${ticket}` });
        status = "HANDED_OVER";
        break;
      }

      case "END":
        if (current.message.trim()) replies.push({ text: fill(current.message, variables) });
        return {
          replies,
          cursor: null,
          awaiting: false,
          variables,
          status: status === "HANDED_OVER" ? "HANDED_OVER" : "ENDED",
          ticket,
        };
    }

    current = nextBlock(graph, current);
  }

  return { replies, cursor: null, awaiting: false, variables, status, ticket };
}

function resolveLanguage(input: string, languages: string[]) {
  const trimmed = input.trim().toLowerCase();
  const index = Number(trimmed);
  if (Number.isInteger(index) && index >= 1 && index <= languages.length) {
    return languages[index - 1];
  }
  const byName = languages.find(
    (code) =>
      code === trimmed || (LANGUAGES[code] ?? "").toLowerCase().startsWith(trimmed),
  );
  return byName ?? null;
}

function matchOption(input: string, options: Option[]) {
  const trimmed = input.trim().toLowerCase();
  return (
    options.find((o) => o.key.toLowerCase() === trimmed) ??
    options.find((o) => o.text.toLowerCase() === trimmed) ??
    null
  );
}

/** Replaces {{label}} with a collected answer; sensitive-looking values are masked. */
function fill(text: string, variables: Record<string, string>) {
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, key: string) => {
    const value = variables[key];
    if (value == null) return "";
    return /^\d{6,}$/.test(value) ? mask(value) : value;
  });
}

async function knowledgeBaseAnswer(question: string) {
  const words = question
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3);
  if (!words.length) return null;
  const entries = await prisma.kbEntry.findMany({ take: 200 });
  let best: { score: number; answer: string } | null = null;
  for (const entry of entries) {
    const haystack = entry.question.toLowerCase();
    const score = words.filter((w) => haystack.includes(w)).length;
    if (score && (!best || score > best.score)) best = { score, answer: entry.answer };
  }
  return best && best.score >= 2 ? best.answer : null;
}

/** Section 4 · a Human handover block automatically opens a grievance ticket. */
async function openGrievance(opts: {
  sessionId: string;
  botId: string;
  phone: string;
  label: string;
  variables: Record<string, string>;
}) {
  const year = new Date().getFullYear();
  const count = await prisma.grievance.count();
  const ticket = `GRV-${year}-${String(count + 1).padStart(5, "0")}`;
  // Carry the citizen's answers over as context, masking anything identifying.
  const context: Record<string, string> = {};
  for (const [key, value] of Object.entries(opts.variables)) {
    if (key.startsWith("__")) continue;
    context[key] = /^\d{6,}$/.test(value) ? mask(value) : value;
  }
  const bot = await prisma.bot.findUnique({ where: { id: opts.botId } });
  await prisma.grievance.create({
    data: {
      ticket,
      phone: opts.phone,
      category: bot?.name ?? "General",
      description:
        Object.entries(context)
          .map(([k, v]) => `${k}: ${v}`)
          .join(" · ") || "Raised from a chat handover.",
      context,
      botId: opts.botId,
      sessionId: opts.sessionId,
    },
  });
  return ticket;
}

// ---------------------------------------------------------------- public API

export async function startChat(botId: string, channel = "preview", phone?: string) {
  const bot = await prisma.bot.findUnique({ where: { id: botId } });
  if (!bot) throw new Error("Bot not found");

  const session = await prisma.chatSession.create({
    data: {
      botId,
      channel,
      phone: phone ?? "+91 90000 00000",
      language: bot.languages[0] ?? "en",
    },
  });

  const result = await run({
    sessionId: session.id,
    botId,
    languages: bot.languages,
    cursor: null,
    variables: {},
    consumeInput: false,
    phone: session.phone,
  });

  await persist(session.id, result, []);
  return { sessionId: session.id, replies: result.replies, done: !result.awaiting };
}

export async function sendMessage(sessionId: string, text: string) {
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
    include: { bot: true },
  });
  if (!session) throw new Error("Session not found");
  if (session.status !== "ACTIVE") {
    return { replies: [{ text: "This conversation has ended. Tap restart to begin again." }], done: true };
  }

  const result = await run({
    sessionId,
    botId: session.botId,
    languages: session.bot.languages,
    cursor: session.cursor,
    variables: (session.variables as Record<string, string>) ?? {},
    input: text,
    consumeInput: session.cursor != null,
    phone: session.phone,
  });

  await persist(sessionId, result, [{ direction: "IN", text }]);
  return { replies: result.replies, done: !result.awaiting, ticket: result.ticket };
}

async function persist(
  sessionId: string,
  result: StepResult,
  incoming: { direction: string; text: string }[],
) {
  await prisma.message.createMany({
    data: [
      ...incoming.map((m) => ({ sessionId, direction: m.direction, text: m.text })),
      ...result.replies.map((r) => ({ sessionId, direction: "OUT", text: r.text })),
    ],
  });
  await prisma.chatSession.update({
    where: { id: sessionId },
    data: {
      cursor: result.cursor,
      variables: result.variables,
      language: result.variables.__language ?? undefined,
      status: result.status,
      endedAt: result.status === "ACTIVE" ? null : new Date(),
    },
  });
}

/**
 * Section 9 · routing. A citizen messages the one official number; the backend
 * checks the text against each published bot's keyword.
 */
export async function routeKeyword(text: string) {
  const bots = await prisma.bot.findMany({ where: { status: "PUBLISHED" } });
  const lowered = text.trim().toLowerCase();
  const matched = bots.find((b) => b.keyword && lowered.includes(b.keyword.toLowerCase()));
  return { matched: matched ?? null, published: bots };
}
