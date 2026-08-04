/**
 * Seeds the Studio with the three bots from the Bot Builder Cookbook, plus the
 * staff accounts, knowledge base, templates and a few grievances so every screen
 * has something to show.
 *
 * Run with: npx prisma db seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import type { BlockType, Role } from "../src/generated/prisma/enums";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

type SeedBlock = {
  key: string;
  type: BlockType;
  label?: string;
  message?: string;
  module?: string;
  options?: { key: string; text: string }[];
};
type SeedEdge = [from: string, to: string, branch?: string];

async function seedBot(spec: {
  name: string;
  description: string;
  keyword: string;
  languages: string[];
  blocks: SeedBlock[];
  edges: SeedEdge[];
}) {
  const existing = await prisma.bot.findFirst({ where: { name: spec.name } });
  if (existing) {
    await prisma.bot.delete({ where: { id: existing.id } });
  }

  const bot = await prisma.bot.create({
    data: {
      name: spec.name,
      description: spec.description,
      keyword: spec.keyword,
      languages: spec.languages,
      status: "PUBLISHED",
    },
  });

  // Lay the flow out left to right, exactly like the diagrams in the Cookbook.
  const ids = new Map<string, string>();
  for (const [index, block] of spec.blocks.entries()) {
    const created = await prisma.block.create({
      data: {
        botId: bot.id,
        type: block.type,
        label: block.label ?? "",
        message: block.message ?? "",
        module: block.module ?? null,
        options: block.options ?? [],
        x: 40 + index * 216,
        y: 120,
      },
    });
    ids.set(block.key, created.id);
  }

  for (const [from, to, branch] of spec.edges) {
    await prisma.edge.create({
      data: {
        botId: bot.id,
        fromId: ids.get(from)!,
        toId: ids.get(to)!,
        branch: branch ?? null,
      },
    });
  }

  return bot;
}

async function main() {
  console.log("Seeding Sanchar Saathi Bot Studio…");

  // ------------------------------------------------------------ staff (§8)
  const staff: { name: string; email: string; role: Role; password: string }[] = [
    { name: "Asha Menon", email: "admin@sancharsaathi.gov.in", role: "ADMIN", password: "admin123" },
    { name: "Ravi Kulkarni", email: "builder@sancharsaathi.gov.in", role: "BUILDER", password: "builder123" },
    { name: "Fatima Sheikh", email: "operator@sancharsaathi.gov.in", role: "OPERATOR", password: "operator123" },
    { name: "Deep Nair", email: "viewer@sancharsaathi.gov.in", role: "VIEWER", password: "viewer123" },
  ];

  for (const person of staff) {
    await prisma.user.upsert({
      where: { email: person.email },
      update: { name: person.name, role: person.role },
      create: {
        name: person.name,
        email: person.email,
        role: person.role,
        passwordHash: await bcrypt.hash(person.password, 10),
        mustReset: false,
      },
    });
  }

  // ------------------------------------------------------- Bot 1 of 3 (Cookbook p.4)
  // Start · Ask language · Question ×2 · Sanchar module · End
  await seedBot({
    name: "Block Lost/Stolen Phone",
    description: "Files a CEIR request so a lost handset is blocked on every network.",
    keyword: "block phone",
    languages: ["en", "hi"],
    blocks: [
      { key: "start", type: "START", label: "Start", message: "Conversation start" },
      {
        key: "lang",
        type: "ASK_LANGUAGE",
        label: "language",
        message: "Welcome! Reply 1 for English, 2 for Hindi.",
      },
      {
        key: "mobile",
        type: "QUESTION",
        label: "mobileNumber",
        message: "Please enter the lost mobile number.",
      },
      {
        key: "imei",
        type: "QUESTION",
        label: "imei",
        message: "Now enter the 15-digit IMEI (dial *#06# if known).",
      },
      { key: "ceir", type: "MODULE", label: "Block with CEIR", module: "ceir_block" },
      {
        key: "end",
        type: "END",
        label: "End",
        message: "The device will be blocked across networks. Stay safe!",
      },
    ],
    edges: [
      ["start", "lang"],
      ["lang", "mobile"],
      ["mobile", "imei"],
      ["imei", "ceir"],
      ["ceir", "end"],
    ],
  });

  // ------------------------------------------------------- Bot 2 of 3 (Cookbook p.5)
  // Start · Ask language · Menu · Message · Human handover · End
  await seedBot({
    name: "Help & Grievance",
    description: "Answers common questions and hands a complaint to a staff agent.",
    keyword: "help",
    languages: ["en", "hi"],
    blocks: [
      { key: "start", type: "START", label: "Start", message: "Conversation start" },
      {
        key: "lang",
        type: "ASK_LANGUAGE",
        label: "language",
        message: "Reply 1 for English, 2 for Hindi.",
      },
      {
        key: "menu",
        type: "MENU",
        label: "menu",
        message: "How can we help?",
        options: [
          { key: "1", text: "Common questions" },
          { key: "2", text: "Raise a complaint" },
        ],
      },
      {
        key: "answer",
        type: "MESSAGE",
        message:
          "Blocking is usually applied across networks within 24 hours; you will get a reference number to track it.",
      },
      {
        key: "agent",
        type: "HANDOVER",
        label: "Agent",
        message: "No problem — connecting you to an operator who will help on this chat.",
      },
      {
        key: "end",
        type: "END",
        label: "End",
        message: "You will get a ticket number and updates here.",
      },
    ],
    edges: [
      ["start", "lang"],
      ["lang", "menu"],
      // Choice 1 reads the FAQ answer; choice 2 goes straight to a human.
      ["menu", "answer", "1"],
      ["menu", "agent", "2"],
      ["answer", "end"],
      ["agent", "end"],
    ],
  });

  // ------------------------------------------------------- Bot 3 of 3 (Cookbook p.6)
  // Start · Ask language · Question · Menu · Condition · Sanchar module ×2 · End
  await seedBot({
    name: "Front Desk",
    description: "Branches to a lookup: licensed wireline ISPs, or official helpline numbers.",
    keyword: "menu",
    languages: ["en", "hi", "mr"],
    blocks: [
      { key: "start", type: "START", label: "Start", message: "Conversation start" },
      {
        key: "lang",
        type: "ASK_LANGUAGE",
        label: "language",
        message: "Welcome! Reply 1 for English, 2 for Hindi, 3 for Marathi.",
      },
      { key: "input", type: "QUESTION", label: "input", message: "Enter your PIN code or area." },
      {
        key: "menu",
        type: "MENU",
        label: "menu",
        message: "Reply 1 to find internet providers, or 2 for helpline numbers.",
        options: [
          { key: "1", text: "Find internet providers" },
          { key: "2", text: "Helpline numbers" },
        ],
      },
      {
        key: "branch",
        type: "CONDITION",
        label: "menu",
        options: [
          { key: "1", text: "Chose providers" },
          { key: "2", text: "Chose helplines" },
        ],
      },
      { key: "isps", type: "MODULE", label: "Find ISPs", module: "wireline_isp" },
      { key: "helplines", type: "MODULE", label: "Helplines", module: "trusted_contacts" },
      { key: "end", type: "END", label: "End", message: "Reply MENU to return to the start." },
    ],
    edges: [
      ["start", "lang"],
      ["lang", "input"],
      ["input", "menu"],
      ["menu", "branch"],
      ["branch", "isps", "1"],
      ["branch", "helplines", "2"],
      ["isps", "end"],
      ["helplines", "end"],
    ],
  });

  // Put the two branch modules on separate rows so both arrows are readable.
  const frontDesk = await prisma.bot.findFirst({ where: { name: "Front Desk" } });
  if (frontDesk) {
    await prisma.block.updateMany({
      where: { botId: frontDesk.id, label: "Helplines" },
      data: { y: 260, x: 1120 },
    });
    await prisma.block.updateMany({
      where: { botId: frontDesk.id, label: "Find ISPs" },
      data: { y: 120, x: 1120 },
    });
    await prisma.block.updateMany({
      where: { botId: frontDesk.id, type: "END" },
      data: { y: 190, x: 1340 },
    });
  }

  // ------------------------------------------------------------ Knowledge Base (§5)
  const kb = [
    {
      question: "How long does blocking a lost phone take?",
      answer:
        "Blocking is usually applied across all networks within 24 hours. You will get a reference number to track it.",
      module: "ceir_block",
    },
    {
      question: "Where do I find my IMEI number?",
      answer: "Dial *#06# on the handset, or check the box and the bill. It is 15 digits long.",
      module: "kym",
    },
    {
      question: "I got my stolen phone back. What do I do?",
      answer:
        "Reply UNBLOCK with your original request ID. The device is released within 24 hours of the request.",
      module: "ceir_unblock",
    },
    {
      question: "How do I report a fraud call or SMS?",
      answer:
        "Report it through Chakshu with the suspicious number and what happened. Never share OTPs or bank details.",
      module: "chakshu",
    },
    {
      question: "How many SIM cards can be issued on my ID?",
      answer:
        "Up to nine connections per person. Use TAFCOP to see what is registered and report anything you do not recognise.",
      module: "tafcop",
    },
    {
      question: "Is my personal data stored by this service?",
      answer:
        "No. Details you share for a government service are forwarded to that service and are not retained here — only a reference number and its status are kept.",
      module: null,
    },
  ];
  for (const entry of kb) {
    const exists = await prisma.kbEntry.findFirst({ where: { question: entry.question } });
    if (!exists) await prisma.kbEntry.create({ data: entry });
  }

  // ------------------------------------------------------------ Templates (§6)
  const templates = [
    {
      name: "grievance_update",
      category: "UTILITY",
      language: "en",
      body: "Namaste {{1}}, your grievance {{2}} is now {{3}}. Reply HELP to talk to us.",
      status: "APPROVED" as const,
    },
    {
      name: "ceir_block_confirmed",
      category: "UTILITY",
      language: "en",
      body: "Your device block request {{1}} is confirmed. The handset is blocked across all networks.",
      status: "APPROVED" as const,
    },
    {
      name: "fraud_awareness_hi",
      category: "UTILITY",
      language: "hi",
      body: "सावधान: किसी को भी OTP या बैंक विवरण साझा न करें। संदिग्ध कॉल की शिकायत {{1}} पर करें।",
      status: "SUBMITTED" as const,
    },
    {
      name: "rating_request",
      category: "UTILITY",
      language: "en",
      body: "Your ticket {{1}} is resolved. How did we do? Reply 1 to 5 stars.",
      status: "DRAFT" as const,
    },
  ];
  for (const template of templates) {
    await prisma.waTemplate.upsert({
      where: { name: template.name },
      update: {},
      create: template,
    });
  }

  // ------------------------------------------------------------ Sample grievances (§4)
  const helpBot = await prisma.bot.findFirst({ where: { name: "Help & Grievance" } });
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);

  const samples = [
    {
      ticket: "GRV-2026-04511",
      phone: "+91 98•••••210",
      category: "Help & Grievance",
      description: "menu: 2 · Complaint about repeated fraud calls from an unknown number.",
      status: "RESOLVED" as const,
      rating: 5,
      createdAt: hoursAgo(72),
      resolvedAt: hoursAgo(66),
    },
    {
      ticket: "GRV-2026-04512",
      phone: "+91 90•••••455",
      category: "Help & Grievance",
      description: "menu: 2 · Device still not blocked two days after filing a CEIR request.",
      status: "ESCALATED" as const,
      rating: null,
      createdAt: hoursAgo(40),
      resolvedAt: null,
    },
    {
      ticket: "GRV-2026-04513",
      phone: "+91 77•••••901",
      category: "Help & Grievance",
      description: "menu: 2 · Wrong connection listed on my ID in TAFCOP.",
      status: "IN_PROGRESS" as const,
      rating: null,
      createdAt: hoursAgo(18),
      resolvedAt: null,
    },
    {
      ticket: "GRV-2026-04514",
      phone: "+91 62•••••037",
      category: "Help & Grievance",
      description: "menu: 2 · No broadband providers listed for my PIN code.",
      status: "OPEN" as const,
      rating: null,
      createdAt: hoursAgo(5),
      resolvedAt: null,
    },
    {
      ticket: "GRV-2026-04515",
      phone: "+91 81•••••662",
      category: "Help & Grievance",
      description: "menu: 2 · Requested an update on an earlier fraud report.",
      status: "RESOLVED" as const,
      rating: 4,
      createdAt: hoursAgo(96),
      resolvedAt: hoursAgo(88),
    },
  ];

  for (const sample of samples) {
    await prisma.grievance.upsert({
      where: { ticket: sample.ticket },
      update: {},
      create: {
        ...sample,
        botId: helpBot?.id ?? null,
        context: { menu: "2", language: "en" },
      },
    });
  }

  // A little module traffic so the "Requests by module" charts are not empty.
  const traffic: [string, string, number][] = [
    ["ceir_block", "CEIR", 9],
    ["chakshu", "CHK", 6],
    ["tafcop", "TAF", 4],
    ["wireline_isp", "ISP", 3],
    ["trusted_contacts", "TC", 3],
    ["kym", "KYM", 2],
    ["intl_call", "INTL", 1],
  ];
  for (const [moduleKey, prefix, count] of traffic) {
    for (let i = 0; i < count; i++) {
      const reference = `${prefix}-SEED${i}${prefix.length}`;
      await prisma.moduleRequest.upsert({
        where: { reference },
        update: {},
        create: {
          module: moduleKey,
          reference,
          createdAt: hoursAgo(Math.floor((i + 1) * 7)),
        },
      });
    }
  }

  const unhandled = [
    "why is my bill so high",
    "how to port my number to another operator",
    "sim not working after recharge",
  ];
  for (const text of unhandled) {
    const exists = await prisma.unhandledQuery.findFirst({ where: { text } });
    if (!exists) await prisma.unhandledQuery.create({ data: { text } });
  }

  console.log("Done. Sign in as admin@sancharsaathi.gov.in / admin123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
