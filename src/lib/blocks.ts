import type { BlockType } from "@/generated/prisma/enums";

export type BlockMeta = {
  type: BlockType;
  name: string;
  /** From the Cookbook's "The blocks, colour-coded as in this book" table. */
  useItTo: string;
  /** Legend group — drives the colour on the canvas. */
  tone: "terminal" | "io" | "menu" | "module" | "condition" | "handover";
  defaults: { label: string; message: string };
};

export const BLOCKS: BlockMeta[] = [
  {
    type: "START",
    name: "Start",
    useItTo: "Mark where the conversation begins (one per bot).",
    tone: "terminal",
    defaults: { label: "Start", message: "Conversation start" },
  },
  {
    type: "ASK_LANGUAGE",
    name: "Ask language",
    useItTo: "Let the citizen choose a language at the start.",
    tone: "io",
    defaults: { label: "language", message: "" },
  },
  {
    type: "MESSAGE",
    name: "Message",
    useItTo: "Send information — no reply needed.",
    tone: "io",
    defaults: { label: "", message: "" },
  },
  {
    type: "QUESTION",
    name: "Question",
    useItTo: "Ask for one input and remember it (its Label is the variable name).",
    tone: "io",
    defaults: { label: "answer", message: "" },
  },
  {
    type: "MENU",
    name: "Menu",
    useItTo: "Offer a short numbered list of choices.",
    tone: "menu",
    defaults: { label: "menu", message: "How can we help?" },
  },
  {
    type: "MODULE",
    name: "Sanchar module",
    useItTo:
      "Run a government service (CEIR, Chakshu, Intl call, TAFCOP, KYM, Wireline ISPs, Trusted Contacts).",
    tone: "module",
    defaults: { label: "", message: "" },
  },
  {
    type: "CONDITION",
    name: "Condition",
    useItTo: "Branch the conversation down different paths.",
    tone: "condition",
    defaults: { label: "menu", message: "" },
  },
  {
    type: "HANDOVER",
    name: "Human handover",
    useItTo: "Escalate to a staff agent; opens a grievance ticket.",
    tone: "handover",
    defaults: {
      label: "Agent",
      message: "No problem — connecting you to an operator who will help on this chat.",
    },
  },
  {
    type: "END",
    name: "End",
    useItTo: "Close the conversation with a final message.",
    tone: "terminal",
    defaults: { label: "End", message: "Thank you for using Sanchar Saathi." },
  },
];

export function blockMeta(type: BlockType) {
  return BLOCKS.find((b) => b.type === type) ?? BLOCKS[0];
}

/** Canvas styling per legend group. */
export const TONE_STYLE: Record<
  BlockMeta["tone"],
  { border: string; bg: string; text: string; dot: string }
> = {
  terminal: { border: "#c8d2e4", bg: "#eef1f8", text: "#1f2d3d", dot: "#8a97a6" },
  io: { border: "#17939e", bg: "#ffffff", text: "#0d6c76", dot: "#17939e" },
  menu: { border: "#e08a2e", bg: "#fffaf3", text: "#9a5c11", dot: "#e08a2e" },
  module: { border: "#14304a", bg: "#14304a", text: "#ffffff", dot: "#7ea6c9" },
  condition: { border: "#e08a2e", bg: "#fffaf3", text: "#9a5c11", dot: "#e08a2e" },
  handover: { border: "#d1495b", bg: "#fef4f5", text: "#a52f40", dot: "#d1495b" },
};
