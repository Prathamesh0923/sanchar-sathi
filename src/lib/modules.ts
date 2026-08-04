/**
 * Section 3 · Service Modules — the seven ready-made government services.
 * Admins don't build these; they test them and switch them on inside a flow.
 *
 * DPDP note: the citizen details below are passed to the government API and are
 * NOT retained by the Studio. Only the module, a reference number and a status
 * are written to `ModuleRequest`.
 */

export type ModuleField = {
  key: string;
  label: string;
  placeholder?: string;
  /** Sensitive fields are never persisted, only forwarded. */
  sensitive?: boolean;
};

export type ServiceModule = {
  key: string;
  name: string;
  tagline: string;
  what: string;
  /** "action" modules file a request; "lookup" modules return information. */
  kind: "action" | "lookup";
  refPrefix: string;
  fields: ModuleField[];
  /** Builds the confirmation the citizen sees. */
  respond: (input: Record<string, string>, reference: string) => string;
};

const phone: ModuleField = {
  key: "mobileNumber",
  label: "Mobile number",
  placeholder: "98xxxxxx10",
  sensitive: true,
};

export const MODULES: ServiceModule[] = [
  {
    key: "ceir_block",
    name: "Block Lost/Stolen (CEIR)",
    tagline: "Block a lost or stolen handset across all networks",
    what: "Files a CEIR request so the device's IMEI is blocked on every Indian network.",
    kind: "action",
    refPrefix: "CEIR",
    fields: [
      phone,
      { key: "imei", label: "15-digit IMEI", placeholder: "3556xxxxxxx901", sensitive: true },
    ],
    respond: (_i, ref) =>
      `Your request has been filed. Reference: ${ref}\nThe device will be blocked across networks within 24 hours.`,
  },
  {
    key: "ceir_unblock",
    name: "Unblock Recovered Device (CEIR)",
    tagline: "Release a device that has been found",
    what: "Reverses a CEIR block once the citizen recovers the handset.",
    kind: "action",
    refPrefix: "CEIRU",
    fields: [
      phone,
      { key: "imei", label: "15-digit IMEI", sensitive: true },
      { key: "requestId", label: "Original request ID", placeholder: "CEIR-7F3K9" },
    ],
    respond: (_i, ref) =>
      `Unblock request accepted. Reference: ${ref}\nThe device should work again within 24 hours.`,
  },
  {
    key: "chakshu",
    name: "Report Fraud (Chakshu)",
    tagline: "Report a suspected fraud call or message",
    what: "Sends a suspected fraud communication to the Chakshu reporting facility.",
    kind: "action",
    refPrefix: "CHK",
    fields: [
      { key: "suspectNumber", label: "Suspicious number", sensitive: true },
      { key: "category", label: "Type of fraud", placeholder: "KYC expiry / lottery / job offer" },
      { key: "details", label: "What happened", sensitive: true },
    ],
    respond: (_i, ref) =>
      `Thank you — your fraud report is registered. Reference: ${ref}\nDo not share OTPs or bank details with anyone.`,
  },
  {
    key: "intl_call",
    name: "Report International Call",
    tagline: "Report a call showing an Indian number from abroad",
    what: "Reports incoming international calls that display a false Indian caller ID.",
    kind: "action",
    refPrefix: "INTL",
    fields: [
      { key: "callingNumber", label: "Number that called", sensitive: true },
      { key: "callDate", label: "Date of the call", placeholder: "DD/MM/YYYY" },
    ],
    respond: (_i, ref) =>
      `Report received. Reference: ${ref}\nThe number will be checked against international routing records.`,
  },
  {
    key: "tafcop",
    name: "TAFCOP — connections on my name",
    tagline: "See how many mobile connections are issued on an ID",
    what: "Looks up the SIMs registered against a mobile number so extras can be reported.",
    kind: "lookup",
    refPrefix: "TAF",
    fields: [phone],
    respond: (i, ref) =>
      `3 connections are registered against ${mask(i.mobileNumber ?? "")}.\nReference: ${ref}\nReply with any number you do not recognise to report it.`,
  },
  {
    key: "kym",
    name: "KYM — Know Your Mobile",
    tagline: "Check whether a handset's IMEI is genuine",
    what: "Verifies an IMEI against the device registry before a citizen buys a used phone.",
    kind: "lookup",
    refPrefix: "KYM",
    fields: [{ key: "imei", label: "15-digit IMEI", sensitive: true }],
    respond: (_i, ref) =>
      `This IMEI is valid and not blacklisted.\nReference: ${ref}\nIf the handset is second-hand, keep the bill safe.`,
  },
  {
    key: "wireline_isp",
    name: "Find Wireline ISPs",
    tagline: "Licensed broadband providers in an area",
    what: "Lists the licensed wireline internet providers serving a PIN code.",
    kind: "lookup",
    refPrefix: "ISP",
    fields: [{ key: "pincode", label: "PIN code", placeholder: "411001" }],
    respond: (i, ref) =>
      `Licensed wireline ISPs for ${i.pincode ?? "your area"}: ISP A, ISP B, ISP C.\nReference: ${ref}`,
  },
  {
    key: "trusted_contacts",
    name: "Trusted Contact Details",
    tagline: "Official helpline numbers",
    what: "Returns verified helpline numbers so citizens don't rely on numbers found online.",
    kind: "lookup",
    refPrefix: "TC",
    fields: [{ key: "topic", label: "Topic", placeholder: "cyber fraud / telecom" }],
    respond: (_i, ref) =>
      `Cyber fraud helpline 1930 · Telecom helpline 1800 110 420 · Sanchar Saathi portal sancharsaathi.gov.in\nReference: ${ref}`,
  },
];

export function getModule(key: string | null | undefined) {
  return MODULES.find((m) => m.key === key) ?? null;
}

/** Masks all but the first two and last two digits — used in replies and logs. */
export function mask(value: string) {
  const v = value.replace(/\s+/g, "");
  if (v.length <= 4) return v;
  return `${v.slice(0, 2)}${"•".repeat(Math.max(3, v.length - 4))}${v.slice(-2)}`;
}

/** Deterministic-looking but unique reference, e.g. CEIR-7F3K9. */
export function makeReference(prefix: string) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefix}-${out}`;
}
