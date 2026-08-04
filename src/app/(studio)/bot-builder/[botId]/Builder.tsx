"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BLOCKS, TONE_STYLE, blockMeta } from "@/lib/blocks";
import { LANGUAGES, type Option } from "@/lib/shared";
import { Pill, STATUS_TONE, statusLabel } from "@/components/ui";
import Simulator from "@/components/Simulator";
import type { BlockType } from "@/generated/prisma/enums";

export type CanvasBlock = {
  id: string;
  type: BlockType;
  label: string;
  message: string;
  module: string | null;
  options: Option[];
  x: number;
  y: number;
};
export type CanvasEdge = { id: string; fromId: string; toId: string; branch: string | null };

type BotInfo = {
  id: string;
  name: string;
  description: string;
  status: string;
  keyword: string | null;
  languages: string[];
};

const W = 172;
const H = 62;

const newId = (prefix: string) =>
  `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;

export default function Builder({
  bot: initialBot,
  blocks: initialBlocks,
  edges: initialEdges,
  modules,
  canEdit,
  waNumber,
}: {
  bot: BotInfo;
  blocks: CanvasBlock[];
  edges: CanvasEdge[];
  modules: { key: string; name: string }[];
  canEdit: boolean;
  waNumber: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"flow" | "settings">("flow");
  const [bot, setBot] = useState(initialBot);
  const [blocks, setBlocks] = useState<CanvasBlock[]>(initialBlocks);
  const [edges, setEdges] = useState<CanvasEdge[]>(initialEdges);
  const [selected, setSelected] = useState<string | null>(null);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const flash = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2200);
  }, []);

  // ------------------------------------------------------------ canvas edits

  function addBlock(type: BlockType) {
    if (!canEdit) return;
    const meta = blockMeta(type);
    const count = blocks.length;
    const block: CanvasBlock = {
      id: newId("blk"),
      type,
      label: meta.defaults.label,
      message: meta.defaults.message,
      module: type === "MODULE" ? modules[0].key : null,
      options:
        type === "MENU"
          ? [
              { key: "1", text: "Common questions" },
              { key: "2", text: "Raise a complaint" },
            ]
          : type === "CONDITION"
            ? [
                { key: "1", text: "First choice" },
                { key: "2", text: "Second choice" },
              ]
            : [],
      x: 60 + (count % 5) * (W + 44),
      y: 110 + Math.floor(count / 5) * (H + 60),
    };
    setBlocks((b) => [...b, block]);
    setSelected(block.id);
    setDirty(true);
  }

  function updateBlock(id: string, patch: Partial<CanvasBlock>) {
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    setDirty(true);
  }

  function deleteBlock(id: string) {
    setBlocks((bs) => bs.filter((b) => b.id !== id));
    setEdges((es) => es.filter((e) => e.fromId !== id && e.toId !== id));
    if (selected === id) setSelected(null);
    if (linkFrom === id) setLinkFrom(null);
    setDirty(true);
  }

  function connect(toId: string) {
    if (!linkFrom || linkFrom === toId) return setLinkFrom(null);
    const exists = edges.some((e) => e.fromId === linkFrom && e.toId === toId);
    if (!exists) {
      setEdges((es) => [...es, { id: newId("edg"), fromId: linkFrom, toId, branch: null }]);
      setDirty(true);
    }
    setLinkFrom(null);
  }

  // Drag to reposition
  useEffect(() => {
    function move(event: MouseEvent) {
      const state = drag.current;
      const canvas = canvasRef.current;
      if (!state || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, event.clientX - rect.left + canvas.scrollLeft - state.dx);
      const y = Math.max(0, event.clientY - rect.top + canvas.scrollTop - state.dy);
      setBlocks((bs) =>
        bs.map((b) => (b.id === state.id ? { ...b, x: Math.round(x), y: Math.round(y) } : b)),
      );
    }
    function up() {
      if (drag.current) {
        drag.current = null;
        setDirty(true);
      }
    }
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, []);

  function startDrag(event: React.MouseEvent, block: CanvasBlock) {
    if (!canEdit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    drag.current = {
      id: block.id,
      dx: event.clientX - rect.left + canvas.scrollLeft - block.x,
      dy: event.clientY - rect.top + canvas.scrollTop - block.y,
    };
  }

  // ------------------------------------------------------------ persistence

  const saveFlow = useCallback(
    async (quiet = false) => {
      const res = await fetch(`/api/bots/${bot.id}/flow`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocks, edges }),
      });
      if (res.ok) {
        setDirty(false);
        if (!quiet) flash("Flow saved");
        return true;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save the flow.");
      return false;
    },
    [bot.id, blocks, edges, flash],
  );

  async function publish(next: boolean) {
    setError(null);
    if (dirty) await saveFlow(true);
    const res = await fetch(`/api/bots/${bot.id}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publish: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      setTab("settings");
      return;
    }
    setBot({ ...bot, status: data.bot.status });
    flash(next ? "Published — the bot has joined the shared number" : "Moved back to draft");
    router.refresh();
  }

  async function saveSettings(patch: Partial<BotInfo>) {
    setError(null);
    const res = await fetch(`/api/bots/${bot.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not save.");
      return false;
    }
    setBot({ ...bot, ...data.bot });
    flash("Settings saved");
    router.refresh();
    return true;
  }

  async function openPreview() {
    if (dirty) await saveFlow(true);
    setPreviewOpen(true);
  }

  const selectedBlock = blocks.find((b) => b.id === selected) ?? null;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* header ------------------------------------------------------------ */}
      <div className="px-6 pt-2 pb-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-navy-900">{bot.name}</h1>
        <Pill tone={STATUS_TONE[bot.status]}>{statusLabel(bot.status)}</Pill>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={openPreview}
            className="rounded-lg border border-navy-800 text-navy-800 px-3.5 py-2 text-[13px] font-semibold hover:bg-navy-800 hover:text-white transition"
          >
            Preview
          </button>
          {canEdit &&
            (bot.status === "PUBLISHED" ? (
              <button
                onClick={() => publish(false)}
                className="rounded-lg bg-[#1f8a5b] text-white px-3.5 py-2 text-[13px] font-semibold hover:bg-[#186f49]"
              >
                Published
              </button>
            ) : (
              <button
                onClick={() => publish(true)}
                className="rounded-lg bg-teal-600 text-white px-3.5 py-2 text-[13px] font-semibold hover:bg-teal-700"
              >
                Publish
              </button>
            ))}
        </div>
      </div>

      <div className="px-6 flex gap-1.5 border-b border-line">
        {(["flow", "settings"] as const).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 text-[13px] font-medium rounded-t-lg border-b-2 -mb-px transition ${
              tab === key
                ? "border-teal-600 text-teal-700 bg-white"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {key === "flow" ? "Flow Builder" : "Languages & Settings"}
          </button>
        ))}
      </div>

      {error && (
        <div className="mx-6 mt-3 rounded-lg bg-[#d1495b]/10 text-[#a52f40] px-3 py-2 text-[13px]">
          {error}
        </div>
      )}

      {tab === "flow" ? (
        <div className="flex-1 min-h-0 grid grid-cols-[190px_1fr_290px] gap-4 p-6 pt-4">
          {/* palette ------------------------------------------------------- */}
          <div className="bg-white border border-line rounded-xl p-3 overflow-y-auto">
            <p className="text-[11px] font-semibold tracking-wider text-muted mb-2">BLOCKS</p>
            <div className="space-y-1.5">
              {BLOCKS.map((meta) => {
                const tone = TONE_STYLE[meta.tone];
                return (
                  <button
                    key={meta.type}
                    onClick={() => addBlock(meta.type)}
                    disabled={!canEdit}
                    title={meta.useItTo}
                    className="w-full flex items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[13px] text-left hover:border-teal-500 hover:bg-paper disabled:opacity-50 transition"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: tone.dot }}
                    />
                    {meta.name}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted mt-3 leading-relaxed">
              Click a block to add it, drag to arrange, then click the round dot on a block&apos;s
              right edge and click the next block to link them.
            </p>
          </div>

          {/* canvas -------------------------------------------------------- */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <p className="text-[13px] text-muted">
                {linkFrom
                  ? "Now click the block to connect to (click empty space to cancel)."
                  : "Drag blocks to arrange · click a block to edit it"}
              </p>
              {canEdit && (
                <button
                  onClick={() => saveFlow()}
                  className={`ml-auto rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition ${
                    dirty
                      ? "bg-teal-600 text-white hover:bg-teal-700"
                      : "bg-white border border-line text-muted"
                  }`}
                >
                  {dirty ? "Save flow" : "Saved"}
                </button>
              )}
            </div>

            <div
              ref={canvasRef}
              onClick={() => {
                setLinkFrom(null);
                setSelected(null);
              }}
              className="canvas-grid flex-1 min-h-[420px] border border-line rounded-xl relative overflow-auto"
            >
              <div className="relative" style={{ width: 1600, height: 900 }}>
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <defs>
                    <marker
                      id="arrow"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M0,0 L10,5 L0,10 z" fill="#8fa3b8" />
                    </marker>
                  </defs>
                  {edges.map((edge) => {
                    const a = blocks.find((b) => b.id === edge.fromId);
                    const b = blocks.find((x) => x.id === edge.toId);
                    if (!a || !b) return null;
                    const x1 = a.x + W;
                    const y1 = a.y + H / 2;
                    const x2 = b.x;
                    const y2 = b.y + H / 2;
                    const mid = Math.max(24, Math.abs(x2 - x1) / 2);
                    return (
                      <g key={edge.id}>
                        <path
                          d={`M${x1},${y1} C${x1 + mid},${y1} ${x2 - mid},${y2} ${x2},${y2}`}
                          fill="none"
                          stroke="#8fa3b8"
                          strokeWidth="1.6"
                          markerEnd="url(#arrow)"
                        />
                        {edge.branch && (
                          <text
                            x={(x1 + x2) / 2}
                            y={(y1 + y2) / 2 - 6}
                            textAnchor="middle"
                            className="fill-[#9a5c11] text-[10px] font-semibold"
                          >
                            {edge.branch}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {blocks.map((block) => {
                  const meta = blockMeta(block.type);
                  const tone = TONE_STYLE[meta.tone];
                  const isSelected = selected === block.id;
                  const isLinkSource = linkFrom === block.id;
                  return (
                    <div
                      key={block.id}
                      onMouseDown={(e) => startDrag(e, block)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (linkFrom) connect(block.id);
                        else setSelected(block.id);
                      }}
                      style={{
                        left: block.x,
                        top: block.y,
                        width: W,
                        height: H,
                        background: tone.bg,
                        borderColor: isSelected ? "#0e7c86" : tone.border,
                        color: tone.text,
                        boxShadow: isSelected ? "0 0 0 3px rgba(14,124,134,0.18)" : undefined,
                      }}
                      className="absolute rounded-xl border-2 px-3 py-2 cursor-grab active:cursor-grabbing select-none group"
                    >
                      <p className="text-[10px] uppercase tracking-wider opacity-70 truncate">
                        {meta.name}
                      </p>
                      <p className="text-[12px] font-semibold truncate">
                        {block.type === "MODULE"
                          ? (modules.find((m) => m.key === block.module)?.name ?? "Choose a service")
                          : block.label || block.message || meta.name}
                      </p>

                      {canEdit && (
                        <>
                          <button
                            title="Delete block"
                            aria-label="Delete block"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteBlock(block.id);
                            }}
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white border border-line text-muted text-[11px] leading-none opacity-0 group-hover:opacity-100 hover:text-[#a52f40] hover:border-[#d1495b] transition"
                          >
                            ×
                          </button>
                          {block.type !== "END" && (
                            <button
                              title="Connect to another block"
                              aria-label="Connect to another block"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                setLinkFrom(isLinkSource ? null : block.id);
                              }}
                              style={{ background: isLinkSource ? "#0e7c86" : tone.dot }}
                              className="absolute top-1/2 -right-[7px] -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm hover:scale-125 transition"
                            />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* block settings ------------------------------------------------ */}
          <div className="bg-white border border-line rounded-xl p-3 overflow-y-auto">
            <p className="text-[11px] font-semibold tracking-wider text-muted mb-2">
              BLOCK SETTINGS
            </p>
            {!selectedBlock ? (
              <p className="text-[13px] text-muted leading-relaxed">
                Select a block on the canvas to edit its label, message and module.
              </p>
            ) : (
              <BlockSettings
                key={selectedBlock.id}
                block={selectedBlock}
                edges={edges.filter((e) => e.fromId === selectedBlock.id)}
                blocks={blocks}
                modules={modules}
                canEdit={canEdit}
                onChange={(patch) => updateBlock(selectedBlock.id, patch)}
                onDelete={() => deleteBlock(selectedBlock.id)}
                onEdgeBranch={(edgeId, branch) => {
                  setEdges((es) => es.map((e) => (e.id === edgeId ? { ...e, branch } : e)));
                  setDirty(true);
                }}
                onEdgeDelete={(edgeId) => {
                  setEdges((es) => es.filter((e) => e.id !== edgeId));
                  setDirty(true);
                }}
              />
            )}
          </div>
        </div>
      ) : (
        <SettingsTab
          bot={bot}
          canEdit={canEdit}
          waNumber={waNumber}
          onSave={saveSettings}
          onChange={(patch) => setBot({ ...bot, ...patch })}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-navy-900 text-white px-4 py-2 text-[13px] shadow-lg pop-in">
          {toast}
        </div>
      )}

      {previewOpen && (
        <Simulator botId={bot.id} botName={bot.name} onClose={() => setPreviewOpen(false)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- settings panel

function BlockSettings({
  block,
  edges,
  blocks,
  modules,
  canEdit,
  onChange,
  onDelete,
  onEdgeBranch,
  onEdgeDelete,
}: {
  block: CanvasBlock;
  edges: CanvasEdge[];
  blocks: CanvasBlock[];
  modules: { key: string; name: string }[];
  canEdit: boolean;
  onChange: (patch: Partial<CanvasBlock>) => void;
  onDelete: () => void;
  onEdgeBranch: (edgeId: string, branch: string | null) => void;
  onEdgeDelete: (edgeId: string) => void;
}) {
  const meta = blockMeta(block.type);
  const hasOptions = block.type === "MENU" || block.type === "CONDITION";
  const showMessage = !["START", "CONDITION"].includes(block.type);

  return (
    <div className="space-y-3 text-[13px]">
      <div>
        <p className="font-semibold text-navy-900">{meta.name}</p>
        <p className="text-[12px] text-muted mt-0.5 leading-relaxed">{meta.useItTo}</p>
      </div>

      {block.type !== "MESSAGE" && block.type !== "END" && (
        <label className="block">
          <span className="text-[12px] font-medium">
            Label
            {block.type === "QUESTION" && (
              <span className="text-muted font-normal"> · the variable name</span>
            )}
          </span>
          <input
            disabled={!canEdit}
            value={block.label}
            onChange={(e) => onChange({ label: e.target.value })}
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-1.5 outline-none focus:border-teal-600 disabled:bg-paper"
          />
        </label>
      )}

      {block.type === "MODULE" && (
        <label className="block">
          <span className="text-[12px] font-medium">Service</span>
          <select
            disabled={!canEdit}
            value={block.module ?? ""}
            onChange={(e) => onChange({ module: e.target.value })}
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-1.5 outline-none focus:border-teal-600 disabled:bg-paper"
          >
            {modules.map((m) => (
              <option key={m.key} value={m.key}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {showMessage && (
        <label className="block">
          <span className="text-[12px] font-medium">
            {block.type === "QUESTION" ? "Prompt" : "Message"}
            {block.type === "ASK_LANGUAGE" && (
              <span className="text-muted font-normal"> · leave blank for the default</span>
            )}
          </span>
          <textarea
            disabled={!canEdit}
            rows={4}
            value={block.message}
            onChange={(e) => onChange({ message: e.target.value })}
            placeholder={
              block.type === "MODULE"
                ? "The module writes its own reply — this is optional."
                : "What the citizen will see"
            }
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-1.5 outline-none focus:border-teal-600 resize-y disabled:bg-paper"
          />
          <span className="text-[11px] text-muted">
            Use {"{{label}}"} to repeat an answer the citizen gave earlier.
          </span>
        </label>
      )}

      {hasOptions && (
        <div>
          <p className="text-[12px] font-medium mb-1">
            {block.type === "MENU" ? "Choices" : "Branches"}
          </p>
          <div className="space-y-1.5">
            {block.options.map((option, index) => (
              <div key={index} className="flex gap-1.5">
                <input
                  disabled={!canEdit}
                  value={option.key}
                  onChange={(e) => {
                    const next = [...block.options];
                    next[index] = { ...option, key: e.target.value };
                    onChange({ options: next });
                  }}
                  className="w-10 rounded-lg border border-line px-1.5 py-1 text-center outline-none focus:border-teal-600 disabled:bg-paper"
                />
                <input
                  disabled={!canEdit}
                  value={option.text}
                  onChange={(e) => {
                    const next = [...block.options];
                    next[index] = { ...option, text: e.target.value };
                    onChange({ options: next });
                  }}
                  className="flex-1 min-w-0 rounded-lg border border-line px-2 py-1 outline-none focus:border-teal-600 disabled:bg-paper"
                />
                {canEdit && (
                  <button
                    onClick={() => onChange({ options: block.options.filter((_, i) => i !== index) })}
                    className="px-1.5 text-muted hover:text-[#a52f40]"
                    aria-label="Remove choice"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          {canEdit && (
            <button
              onClick={() =>
                onChange({
                  options: [
                    ...block.options,
                    { key: String(block.options.length + 1), text: "New choice" },
                  ],
                })
              }
              className="mt-1.5 text-[12px] font-semibold text-teal-700 hover:underline"
            >
              + Add {block.type === "MENU" ? "choice" : "branch"}
            </button>
          )}
        </div>
      )}

      <div>
        <p className="text-[12px] font-medium mb-1">Connections</p>
        {edges.length === 0 ? (
          <p className="text-[12px] text-muted">
            None yet — click the dot on this block&apos;s right edge, then click the next block.
          </p>
        ) : (
          <div className="space-y-1.5">
            {edges.map((edge) => {
              const target = blocks.find((b) => b.id === edge.toId);
              return (
                <div key={edge.id} className="flex items-center gap-1.5">
                  <span className="text-[12px] truncate flex-1 min-w-0">
                    → {target?.label || blockMeta(target!.type).name}
                  </span>
                  {hasOptions && (
                    <select
                      disabled={!canEdit}
                      value={edge.branch ?? ""}
                      onChange={(e) => onEdgeBranch(edge.id, e.target.value || null)}
                      className="rounded-lg border border-line px-1.5 py-1 text-[12px] disabled:bg-paper"
                    >
                      <option value="">any</option>
                      {block.options.map((o) => (
                        <option key={o.key} value={o.key}>
                          on {o.key}
                        </option>
                      ))}
                    </select>
                  )}
                  {canEdit && (
                    <button
                      onClick={() => onEdgeDelete(edge.id)}
                      className="px-1 text-muted hover:text-[#a52f40]"
                      aria-label="Remove connection"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {canEdit && (
        <button
          onClick={onDelete}
          className="w-full rounded-lg border border-[#d1495b] text-[#a52f40] py-1.5 font-semibold hover:bg-[#d1495b] hover:text-white transition"
        >
          Delete block
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- 10.5 settings tab

function SettingsTab({
  bot,
  canEdit,
  waNumber,
  onSave,
  onChange,
}: {
  bot: BotInfo;
  canEdit: boolean;
  waNumber: string;
  onSave: (patch: Partial<BotInfo>) => Promise<boolean>;
  onChange: (patch: Partial<BotInfo>) => void;
}) {
  const [saving, setSaving] = useState(false);
  const waLink = bot.keyword
    ? `https://wa.me/${waNumber.replace(/\D/g, "")}?text=${encodeURIComponent(bot.keyword)}`
    : null;

  function toggleLanguage(code: string) {
    const next = bot.languages.includes(code)
      ? bot.languages.filter((c) => c !== code)
      : [...bot.languages, code];
    onChange({ languages: next });
  }

  return (
    <div className="p-6 grid gap-5 lg:grid-cols-2 max-w-5xl">
      <div className="bg-white border border-line rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-navy-900">Bot details</h2>
        <label className="block text-[13px]">
          <span className="text-[12px] font-medium">Name</span>
          <input
            disabled={!canEdit}
            value={bot.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600 disabled:bg-paper"
          />
        </label>
        <label className="block text-[13px]">
          <span className="text-[12px] font-medium">Short description</span>
          <input
            disabled={!canEdit}
            value={bot.description}
            onChange={(e) => onChange({ description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600 disabled:bg-paper"
          />
        </label>

        <div>
          <p className="text-[12px] font-medium">Languages this bot offers</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {Object.entries(LANGUAGES).map(([code, name]) => {
              const on = bot.languages.includes(code);
              return (
                <button
                  key={code}
                  disabled={!canEdit}
                  onClick={() => toggleLanguage(code)}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium border transition ${
                    on
                      ? "bg-teal-600 text-white border-teal-600"
                      : "bg-white text-muted border-line hover:border-teal-500"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted mt-1.5">
            The order here is the order the citizen sees: reply 1 for the first, 2 for the second.
          </p>
        </div>

        <label className="block text-[13px]">
          <span className="text-[12px] font-medium">Trigger keyword</span>
          <input
            disabled={!canEdit}
            value={bot.keyword ?? ""}
            onChange={(e) => onChange({ keyword: e.target.value })}
            placeholder="report fraud"
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 font-mono outline-none focus:border-teal-600 disabled:bg-paper"
          />
          <span className="text-[11px] text-muted">
            When several bots share one number, a citizen&apos;s message containing this keyword is
            routed to this bot.
          </span>
        </label>

        {canEdit && (
          <button
            onClick={async () => {
              setSaving(true);
              await onSave({
                name: bot.name,
                description: bot.description,
                languages: bot.languages,
                keyword: bot.keyword,
              });
              setSaving(false);
            }}
            className="rounded-lg bg-teal-600 text-white px-4 py-2 text-[13px] font-semibold hover:bg-teal-700 disabled:opacity-60"
            disabled={saving}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        )}
      </div>

      <div className="bg-white border border-line rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-navy-900">Share this bot</h2>
        {bot.status !== "PUBLISHED" ? (
          <p className="text-[13px] text-muted">
            Publish the bot to get its link and QR code. Until then, use Preview to test everything.
          </p>
        ) : waLink ? (
          <>
            <p className="text-[13px] text-muted">
              Put this link on a website button and the QR on posters and pamphlets. Citizens who
              tap it land straight in this bot.
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 truncate rounded-lg bg-paper border border-line px-2.5 py-2 text-[12px]">
                {waLink}
              </code>
              <button
                onClick={() => navigator.clipboard.writeText(waLink)}
                className="rounded-lg border border-line px-3 py-2 text-[12px] font-semibold hover:border-teal-500"
              >
                Copy
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/qr?text=${encodeURIComponent(waLink)}`}
              alt={`QR code linking to the ${bot.name} bot`}
              className="w-40 h-40 border border-line rounded-lg bg-white p-1.5"
            />
          </>
        ) : (
          <p className="text-[13px] text-muted">Set a trigger keyword to generate the link.</p>
        )}
      </div>
    </div>
  );
}
