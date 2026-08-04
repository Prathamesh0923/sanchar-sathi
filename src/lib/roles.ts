/**
 * Section 1 · "What you can see depends on your role".
 * Kept free of server-only imports so the sidebar can use it in the browser.
 *
 * Admin — everything, incl. Users & Access.
 * Builder — bots and content. Operator — grievances. Viewer — dashboards only.
 */
import type { Role } from "@/generated/prisma/enums";

export const SCREEN_ACCESS: Record<string, Role[]> = {
  overview: ["ADMIN", "BUILDER", "OPERATOR", "VIEWER"],
  "bot-builder": ["ADMIN", "BUILDER"],
  whatsapp: ["ADMIN", "BUILDER"],
  modules: ["ADMIN", "BUILDER", "OPERATOR", "VIEWER"],
  grievances: ["ADMIN", "BUILDER", "OPERATOR"],
  "knowledge-base": ["ADMIN", "BUILDER"],
  templates: ["ADMIN", "BUILDER"],
  analytics: ["ADMIN", "BUILDER", "OPERATOR", "VIEWER"],
  users: ["ADMIN"],
};

export function canSee(role: Role, screen: string) {
  return (SCREEN_ACCESS[screen] ?? ["ADMIN"]).includes(role);
}

/** Write access: Viewers never write; Operators only touch grievances. */
export function canEdit(role: Role, screen: string) {
  if (role === "VIEWER") return false;
  if (role === "OPERATOR") return screen === "grievances";
  if (role === "BUILDER") return screen !== "users";
  return true;
}
