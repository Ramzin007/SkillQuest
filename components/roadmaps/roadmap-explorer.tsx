"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Clock,
  ExternalLink,
  GitBranch,
  List,
  Lock,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Unlock,
  X,
} from "lucide-react";
import type { TopicStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar, Textarea } from "@/components/ui/controls";
import { useToast } from "@/components/gamification/xp-toast";
import { formatMinutes } from "@/lib/utils";

interface PrereqItem {
  id: string;
  slug: string;
  title: string;
  roadmapTitle: string;
  roadmapSlug: string;
  completed: boolean;
}

export interface ExplorerTopic {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  estimatedMinutes: number;
  xpReward: number;
  isPractical: boolean;
  requiresAssessment: boolean;
  status: TopicStatus;
  missingPrerequisites: PrereqItem[];
  allPrerequisites: PrereqItem[];
  resources: {
    id: string;
    name: string;
    url: string;
    description: string | null;
    resourceType: string;
    durationMinutes: number;
    completed: boolean;
  }[];
  assessments: {
    id: string;
    title: string;
    passPercent: number;
    timeLimitMinutes: number;
    passed: boolean;
    lastScore: number | null;
  }[];
  note: {
    content: string;
    keyConcepts: string;
    isBookmarked: boolean;
    needsRevision: boolean;
  };
}

export interface ExplorerModule {
  id: string;
  title: string;
  description: string | null;
  order: number;
  topics: ExplorerTopic[];
}

const STATUS_META: Record<
  TopicStatus,
  {
    label: string;
    short: string;
    color: string;
    ring: string;
    bg: string;
    bottomBorder: string;
    badgeVariant: "lime" | "blue" | "amber" | "default" | "emerald";
  }
> = {
  COMPLETED: {
    label: "Completed",
    short: "Done",
    color: "#34d399",
    ring: "border-emerald-300/80",
    bg: "from-[#22c55e] to-[#0f9d58]",
    bottomBorder: "border-b-[#0a6b3c]",
    badgeVariant: "emerald",
  },
  IN_PROGRESS: {
    label: "In Progress",
    short: "Active",
    color: "#29b6f6",
    ring: "border-[#75d4ff]",
    bg: "from-[#38bdf8] to-[#0284c7]",
    bottomBorder: "border-b-[#075985]",
    badgeVariant: "blue",
  },
  ASSESSMENT_PENDING: {
    label: "Assessment Pending",
    short: "Exam",
    color: "#ffc800",
    ring: "border-[#ffe169]",
    bg: "from-[#facc15] to-[#d97706]",
    bottomBorder: "border-b-[#92400e]",
    badgeVariant: "amber",
  },
  AVAILABLE: {
    label: "Available",
    short: "Open",
    color: "#9be931",
    ring: "border-[#c7ff6b]",
    bg: "from-[#a7f143] to-[#58cc02]",
    bottomBorder: "border-b-[#3b8a00]",
    badgeVariant: "lime",
  },
  LOCKED: {
    label: "Locked",
    short: "Locked",
    color: "#6e7aa8",
    ring: "border-[#394270]",
    bg: "from-[#252c52] to-[#1a2040]",
    bottomBorder: "border-b-[#11152c]",
    badgeVariant: "default",
  },
};

type FilterMode = "ALL" | "OPEN" | "COMPLETED" | "LOCKED";

interface LayoutNode {
  topic: ExplorerTopic;
  col: number;
  row: number;
  x: number;
  y: number;
}

interface LayoutEdge {
  from: LayoutNode;
  to: LayoutNode;
  completed: boolean;
}

/**
 * Computes a compact left-to-right branching DAG layout for a chapter's topics.
 * Nodes with the same prerequisite depth stack into parallel vertical lanes,
 * keeping each chapter compact and wide with crisp SVG Bezier connectors.
 */
function computeHorizontalTreeLayout(topics: ExplorerTopic[]) {
  const idSet = new Set(topics.map((t) => t.id));
  const depthMap = new Map<string, number>();

  // Calculate intra-chapter topological depth
  const calcDepth = (t: ExplorerTopic, visiting = new Set<string>()): number => {
    if (depthMap.has(t.id)) return depthMap.get(t.id)!;
    if (visiting.has(t.id)) return 0;
    visiting.add(t.id);

    const localPrereqs = t.allPrerequisites.filter((p) => idSet.has(p.id));
    if (localPrereqs.length === 0) {
      depthMap.set(t.id, 0);
      return 0;
    }
    let maxParent = 0;
    for (const lp of localPrereqs) {
      const parentTopic = topics.find((x) => x.id === lp.id);
      if (parentTopic) {
        maxParent = Math.max(maxParent, calcDepth(parentTopic, visiting) + 1);
      }
    }
    depthMap.set(t.id, maxParent);
    return maxParent;
  };

  for (const t of topics) calcDepth(t);

  // Group into columns by depth; wrap long linear chains cleanly onto a second compact tier
  const colBuckets = new Map<number, ExplorerTopic[]>();
  for (const t of topics) {
    const col = depthMap.get(t.id) ?? 0;
    const list = colBuckets.get(col) ?? [];
    list.push(t);
    colBuckets.set(col, list);
  }

  const maxDepth = Math.max(0, ...Array.from(colBuckets.keys()));
  const MAX_COLS_PER_BAND = 6;
  const COL_GAP = 166;
  const ROW_GAP = 128;
  const BAND_GAP = 152;
  const PAD_X = 84;
  const PAD_Y = 58;

  // Determine how many horizontal bands we need so wide desktop screens rarely scroll horizontally
  const nodes: LayoutNode[] = [];
  const nodeById = new Map<string, LayoutNode>();

  let maxColsUsed = 1;
  let totalHeight = 0;

  // Compute max rows in each band
  const numBands = Math.floor(maxDepth / MAX_COLS_PER_BAND) + 1;
  const bandRows: number[] = Array(numBands).fill(1);
  for (const [d, list] of colBuckets.entries()) {
    const band = Math.floor(d / MAX_COLS_PER_BAND);
    bandRows[band] = Math.max(bandRows[band], list.length);
  }

  const bandTopY: number[] = [];
  let cursorY = PAD_Y;
  for (let b = 0; b < numBands; b++) {
    bandTopY.push(cursorY);
    cursorY += bandRows[b] * ROW_GAP + (b < numBands - 1 ? BAND_GAP - ROW_GAP : 0);
  }
  totalHeight = cursorY + 26;

  for (const [d, list] of colBuckets.entries()) {
    const band = Math.floor(d / MAX_COLS_PER_BAND);
    const localCol = d % MAX_COLS_PER_BAND;
    // Serpentine alternating direction for multi-band linear chains (L->R, then R->L)
    const bandCount = Math.min(MAX_COLS_PER_BAND, maxDepth + 1 - band * MAX_COLS_PER_BAND);
    const displayCol = band % 2 === 1 ? Math.max(0, bandCount - 1 - localCol) : localCol;
    maxColsUsed = Math.max(maxColsUsed, localCol + 1);

    const rowsInBand = bandRows[band];
    const verticalCenterOffset = ((rowsInBand - list.length) * ROW_GAP) / 2;

    list.forEach((t, rowIdx) => {
      const node: LayoutNode = {
        topic: t,
        col: d,
        row: rowIdx,
        x: PAD_X + displayCol * COL_GAP,
        y: bandTopY[band] + verticalCenterOffset + rowIdx * ROW_GAP,
      };
      nodes.push(node);
      nodeById.set(t.id, node);
    });
  }

  const edges: LayoutEdge[] = [];
  for (const t of topics) {
    const toNode = nodeById.get(t.id);
    if (!toNode) continue;
    for (const p of t.allPrerequisites) {
      const fromNode = nodeById.get(p.id);
      if (fromNode) {
        edges.push({ from: fromNode, to: toNode, completed: p.completed });
      }
    }
  }

  // Fallback: if no explicit intra-chapter edges exist (e.g. filtered view), connect sequentially
  if (edges.length === 0 && nodes.length > 1) {
    for (let i = 0; i < nodes.length - 1; i++) {
      edges.push({
        from: nodes[i],
        to: nodes[i + 1],
        completed: nodes[i].topic.status === "COMPLETED",
      });
    }
  }

  const width = Math.max(360, PAD_X * 2 + (maxColsUsed - 1) * COL_GAP);
  return { nodes, edges, width, height: Math.max(176, totalHeight) };
}

function buildEdgePath(from: LayoutNode, to: LayoutNode): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // Same vertical band (horizontal flow, either L->R or R->L)
  if (Math.abs(dy) < 120) {
    const cpx = from.x + dx * 0.5;
    return `M ${from.x} ${from.y} C ${cpx} ${from.y}, ${cpx} ${to.y}, ${to.x} ${to.y}`;
  }
  // Band turn-around connector (smooth downward S-curve)
  const midY = from.y + dy * 0.5;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
}

export function RoadmapExplorer({
  roadmap,
  modules: initialModules,
  initialTopicSlug,
}: {
  roadmap: {
    id: string;
    slug: string;
    code: string;
    title: string;
    category: string;
    description: string | null;
    accentColor: string;
    icon: string;
    estimatedHours: number;
  };
  modules: ExplorerModule[];
  initialTopicSlug?: string;
}) {
  const router = useRouter();
  const { notify, notifyXp } = useToast();
  const [modules, setModules] = useState<ExplorerModule[]>(initialModules);
  const [viewMode, setViewMode] = useState<"tree" | "list">("tree");
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (!initialTopicSlug) return null;
    for (const m of initialModules) {
      const hit = m.topics.find((t) => t.slug === initialTopicSlug);
      if (hit) return hit.id;
    }
    return null;
  });
  const [lockedModalTopic, setLockedModalTopic] = useState<ExplorerTopic | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteSaving, setNoteSaving] = useState(false);

  const selectedTopic = useMemo(() => {
    if (!selectedId) return null;
    for (const m of modules) {
      const hit = m.topics.find((t) => t.id === selectedId);
      if (hit) return hit;
    }
    return null;
  }, [modules, selectedId]);

  const [noteDraft, setNoteDraft] = useState({
    content: selectedTopic?.note.content ?? "",
    keyConcepts: selectedTopic?.note.keyConcepts ?? "",
    isBookmarked: selectedTopic?.note.isBookmarked ?? false,
    needsRevision: selectedTopic?.note.needsRevision ?? false,
  });

  const openTopic = (topic: ExplorerTopic) => {
    if (topic.status === "LOCKED") {
      setLockedModalTopic(topic);
      return;
    }
    setSelectedId(topic.id);
    setNoteDraft({ ...topic.note });
  };

  const toggleModule = (id: string) => {
    setCollapsedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allCollapsed = modules.every((m) => collapsedModules[m.id]);
  const toggleAllModules = () => {
    const next: Record<string, boolean> = {};
    for (const m of modules) next[m.id] = !allCollapsed;
    setCollapsedModules(next);
  };

  const stats = useMemo(() => {
    const all = modules.flatMap((m) => m.topics);
    const done = all.filter((t) => t.status === "COMPLETED").length;
    const locked = all.filter((t) => t.status === "LOCKED").length;
    const available = all.length - done - locked;
    return {
      total: all.length,
      done,
      locked,
      available,
      percent: all.length > 0 ? Math.round((done / all.length) * 100) : 0,
    };
  }, [modules]);

  const matchesFilter = (status: TopicStatus) => {
    if (filter === "ALL") return true;
    if (filter === "COMPLETED") return status === "COMPLETED";
    if (filter === "LOCKED") return status === "LOCKED";
    return status === "AVAILABLE" || status === "IN_PROGRESS" || status === "ASSESSMENT_PENDING";
  };

  const updateTopicProgress = async (topic: ExplorerTopic, action: "START" | "COMPLETE") => {
    setBusyId(topic.id);
    try {
      const res = await fetch(`/api/topics/${topic.id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Could not update topic" });
        if (data.status === "ASSESSMENT_PENDING") {
          setModules((prev) =>
            prev.map((m) => ({
              ...m,
              topics: m.topics.map((t) =>
                t.id === topic.id ? { ...t, status: "ASSESSMENT_PENDING" } : t
              ),
            }))
          );
        }
        return;
      }

      if (action === "COMPLETE") {
        notifyXp(data.xp, data.unlockedAchievements);
        if (!data.xp?.awarded) {
          notify({
            kind: "info",
            title: "Topic already completed",
            subtitle: "XP is awarded once per topic.",
          });
        }
      } else {
        notify({ kind: "info", title: `Quest started: ${topic.title}` });
      }
      router.refresh();
      setModules((prev) =>
        prev.map((m) => ({
          ...m,
          topics: m.topics.map((t) => {
            if (t.id === topic.id) return { ...t, status: data.status };
            if (data.status === "COMPLETED" && t.status === "LOCKED") {
              const remaining = t.missingPrerequisites.filter((p) => p.id !== topic.id);
              if (remaining.length !== t.missingPrerequisites.length) {
                return {
                  ...t,
                  missingPrerequisites: remaining,
                  allPrerequisites: t.allPrerequisites.map((p) =>
                    p.id === topic.id ? { ...p, completed: true } : p
                  ),
                  status: remaining.length === 0 ? "AVAILABLE" : "LOCKED",
                };
              }
            }
            return t;
          }),
        }))
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleResource = async (topicId: string, resourceId: string) => {
    const res = await fetch(`/api/resources/${resourceId}/toggle`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setModules((prev) =>
      prev.map((m) => ({
        ...m,
        topics: m.topics.map((t) =>
          t.id !== topicId
            ? t
            : {
                ...t,
                resources: t.resources.map((r) =>
                  r.id === resourceId ? { ...r, completed: data.completed } : r
                ),
              }
        ),
      }))
    );
  };

  const saveNote = async () => {
    if (!selectedTopic) return;
    setNoteSaving(true);
    try {
      const res = await fetch(`/api/topics/${selectedTopic.id}/note`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noteDraft),
      });
      if (!res.ok) {
        notify({ kind: "error", title: "Could not save note" });
        return;
      }
      setModules((prev) =>
        prev.map((m) => ({
          ...m,
          topics: m.topics.map((t) =>
            t.id === selectedTopic.id ? { ...t, note: { ...noteDraft } } : t
          ),
        }))
      );
      notify({
        kind: "info",
        title: "Notes saved",
        subtitle: noteDraft.needsRevision ? "Added to your revision queue." : undefined,
      });
    } finally {
      setNoteSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Header World Banner */}
      <div>
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9aa5cb] hover:text-white mb-2.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All roadmaps
        </Link>

        <div className="relative overflow-hidden card-tactile p-4 sm:p-5">
          <div
            className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full blur-3xl opacity-20"
            style={{ backgroundColor: roadmap.accentColor }}
          />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold border-b-[3px] border-black/30"
                style={{ color: roadmap.accentColor, backgroundColor: `${roadmap.accentColor}26` }}
              >
                {roadmap.icon}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#9aa5cb]">
                    WORLD {roadmap.code}
                  </span>
                  <Badge variant="blue">{roadmap.category}</Badge>
                  <span className="font-mono text-[11px] text-[#9aa5cb]">
                    {stats.done}/{stats.total} done · ~{roadmap.estimatedHours}h
                  </span>
                </div>
                <h1 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-white">
                  {roadmap.title}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleAllModules}
                className="inline-flex items-center gap-1 rounded-xl border border-line bg-[#141830] px-3 py-1.5 text-xs font-bold text-[#a6b2db] hover:text-white transition-colors"
              >
                {allCollapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
                {allCollapsed ? "Expand" : "Collapse"}
              </button>
              <button
                onClick={() => setViewMode("tree")}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                  viewMode === "tree"
                    ? "border-[#9be931]/50 bg-[#9be931]/15 text-[#c7ff6b]"
                    : "border-line text-[#a6b2db] hover:text-white"
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" /> Skill Tree
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                  viewMode === "list"
                    ? "border-[#9be931]/50 bg-[#9be931]/15 text-[#c7ff6b]"
                    : "border-line text-[#a6b2db] hover:text-white"
                }`}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
          </div>

          <ProgressBar value={stats.percent} color={roadmap.accentColor} className="mt-3.5" height="h-2" />
        </div>
      </div>

      {/* Filter Pills + Chapter Jump Pills + State Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: `All (${stats.total})` },
              { key: "OPEN", label: `Unlocked (${stats.available})` },
              { key: "COMPLETED", label: `Done (${stats.done})` },
              { key: "LOCKED", label: `Locked (${stats.locked})` },
            ] as { key: FilterMode; label: string }[]
          ).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                filter === f.key
                  ? "border-[#9be931]/50 bg-[#9be931]/15 text-[#c7ff6b]"
                  : "border-line bg-panel text-[#a6b2db] hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {modules.map((m) => (
            <a
              key={m.id}
              href={`#chapter-${m.order}`}
              onClick={() => setCollapsedModules((p) => ({ ...p, [m.id]: false }))}
              className="rounded-lg border border-line bg-[#141830] px-2.5 py-1 font-mono text-[11px] font-bold text-[#a6b2db] hover:border-[#29b6f6]/50 hover:text-white"
            >
              Ch {m.order}
            </a>
          ))}
        </div>
      </div>

      {/* Wide Horizontal Branching Skill Tree Chapters */}
      <div className="space-y-4">
        {modules.map((mod) => {
          const visibleTopics = mod.topics.filter((t) => matchesFilter(t.status));
          const modDone = mod.topics.filter((t) => t.status === "COMPLETED").length;
          const modPct =
            mod.topics.length > 0 ? Math.round((modDone / mod.topics.length) * 100) : 0;
          const isCollapsed = Boolean(collapsedModules[mod.id]);

          if (filter !== "ALL" && visibleTopics.length === 0) return null;

          const layout = computeHorizontalTreeLayout(visibleTopics);

          return (
            <section
              key={mod.id}
              id={`chapter-${mod.order}`}
              className="card-tactile overflow-hidden scroll-mt-20"
            >
              <button
                onClick={() => toggleModule(mod.id)}
                className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-panelHover/60 transition-colors"
                style={{
                  background: `linear-gradient(110deg, ${roadmap.accentColor}1c 0%, transparent 60%)`,
                }}
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-extrabold border border-white/10"
                    style={{ color: roadmap.accentColor, backgroundColor: `${roadmap.accentColor}20` }}
                  >
                    {mod.order}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                      {mod.title}
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="hidden sm:block w-20">
                    <ProgressBar value={modPct} color={roadmap.accentColor} height="h-1.5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-[#dce3fa]">
                    {modDone}/{mod.topics.length}
                  </span>
                  {isCollapsed ? (
                    <ChevronDown className="h-4 w-4 text-[#9aa5cb]" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-[#9aa5cb]" />
                  )}
                </div>
              </button>

              {!isCollapsed && (
                <div className="border-t border-line">
                  {viewMode === "tree" ? (
                    /* Wide Compact Horizontal Branching SVG Tree */
                    <div className="overflow-x-auto bg-[#12162b]/60 px-3 py-2">
                      <div
                        className="relative mx-auto"
                        style={{
                          width: `${layout.width}px`,
                          height: `${layout.height}px`,
                          minWidth: "100%",
                        }}
                      >
                        <svg
                          width={layout.width}
                          height={layout.height}
                          className="absolute inset-0 pointer-events-none"
                          aria-hidden="true"
                        >
                          {layout.edges.map((e, i) => (
                            <path
                              key={`${e.from.topic.id}-${e.to.topic.id}-${i}`}
                              d={buildEdgePath(e.from, e.to)}
                              fill="none"
                              stroke={e.completed ? "#34d399" : "#3a457c"}
                              strokeWidth={e.completed ? 4.5 : 3.5}
                              strokeLinecap="round"
                              strokeDasharray={e.completed ? undefined : "7 7"}
                            />
                          ))}
                        </svg>

                        {layout.nodes.map((node) => {
                          const topic = node.topic;
                          const meta = STATUS_META[topic.status];
                          const isLocked = topic.status === "LOCKED";
                          const crossCount = topic.allPrerequisites.filter(
                            (p) => p.roadmapSlug !== roadmap.slug
                          ).length;

                          return (
                            <button
                              key={topic.id}
                              onClick={() => openTopic(topic)}
                              style={{ left: `${node.x}px`, top: `${node.y}px` }}
                              className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center w-[148px] focus:outline-none"
                              aria-label={`${topic.title} (${meta.label})`}
                            >
                              <div
                                className={`relative flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-b-[5px] bg-gradient-to-b ${meta.bg} ${meta.ring} ${meta.bottomBorder} shadow-lg transition-transform group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-questBlue`}
                              >
                                {topic.status === "AVAILABLE" && (
                                  <span className="absolute -inset-1.5 rounded-full border-2 border-[#9be931]/55 animate-pulse pointer-events-none" />
                                )}
                                {topic.status === "ASSESSMENT_PENDING" && (
                                  <span className="absolute -inset-1.5 rounded-full border-2 border-[#ffc800]/60 animate-pulse pointer-events-none" />
                                )}
                                {isLocked ? (
                                  <Lock className="h-5 w-5 text-[#9aa5cb]" />
                                ) : topic.status === "COMPLETED" ? (
                                  <Star className="h-6 w-6 text-[#fff3a1] fill-[#ffe169]" />
                                ) : topic.status === "ASSESSMENT_PENDING" ? (
                                  <CircleHelp className="h-6 w-6 text-[#2b1f00]" />
                                ) : (
                                  <Play className="h-5 w-5 text-[#0c2000] fill-current ml-0.5" />
                                )}

                                {/* +XP pill */}
                                <span className="absolute -bottom-2 rounded-full border border-lineStrong bg-[#0f1224] px-1.5 py-[1px] font-mono text-[9px] font-extrabold text-[#c7ff6b] leading-tight">
                                  +{topic.xpReward}
                                </span>

                                {/* Tiny top-right tag dot for Exam / Lab / Cross-track */}
                                {(topic.requiresAssessment || topic.isPractical || crossCount > 0) && (
                                  <span
                                    className="absolute -top-1 -right-1 rounded-full border border-[#0f1224] px-1 py-[1px] font-mono text-[8px] font-extrabold leading-none"
                                    style={{
                                      backgroundColor: topic.requiresAssessment
                                        ? "#ffc800"
                                        : crossCount > 0
                                          ? "#c084fc"
                                          : "#ff9600",
                                      color: "#12162b",
                                    }}
                                  >
                                    {topic.requiresAssessment ? "★" : crossCount > 0 ? `+${crossCount}` : "L"}
                                  </span>
                                )}
                              </div>

                              <span
                                className={`mt-2.5 text-center text-[11px] font-bold leading-tight line-clamp-2 px-1 transition-colors ${
                                  isLocked
                                    ? "text-[#8d99c7]"
                                    : topic.status === "COMPLETED"
                                      ? "text-emerald-200 group-hover:text-white"
                                      : "text-white group-hover:text-[#c7ff6b]"
                                }`}
                              >
                                {topic.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Compact List View */
                    <div className="divide-y divide-line">
                      {visibleTopics.map((topic) => {
                        const meta = STATUS_META[topic.status];
                        return (
                          <button
                            key={topic.id}
                            onClick={() => openTopic(topic)}
                            className="flex w-full items-center justify-between gap-3 px-5 py-2.5 text-left hover:bg-panelHover transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {topic.status === "LOCKED" ? (
                                <Lock className="h-3.5 w-3.5 text-[#7f8dbe] shrink-0" />
                              ) : topic.status === "COMPLETED" ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                              ) : (
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.color }}
                                />
                              )}
                              <span className="text-sm font-bold text-white truncate">
                                {topic.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="hidden sm:inline font-mono text-[11px] text-[#8d99c7]">
                                {formatMinutes(topic.estimatedMinutes)}
                              </span>
                              <Badge variant={meta.badgeVariant}>{meta.short}</Badge>
                              <span className="font-mono text-xs font-bold text-[#c7ff6b] w-11 text-right">
                                +{topic.xpReward}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Tiny Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#9aa5cb] pt-1">
        {(["COMPLETED", "AVAILABLE", "IN_PROGRESS", "ASSESSMENT_PENDING", "LOCKED"] as TopicStatus[]).map((st) => (
          <span key={st} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META[st].color }} />
            {STATUS_META[st].label}
          </span>
        ))}
        <span className="ml-auto inline-flex items-center gap-2 font-mono text-[10px]">
          <span className="rounded bg-[#ffc800] px-1 text-[#12162b] font-bold">★</span> Exam
          <span className="rounded bg-[#ff9600] px-1 text-[#12162b] font-bold">L</span> Lab
          <span className="rounded bg-[#c084fc] px-1 text-[#12162b] font-bold">+N</span> Cross-track
        </span>
      </div>

      {/* Locked Topic Prerequisites Modal */}
      {lockedModalTopic && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLockedModalTopic(null)}
        >
          <div
            className="w-full max-w-md card-tactile p-6 space-y-4 border-lineStrong"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <p className="eyebrow">Node Locked</p>
                  <h3 className="text-base font-extrabold text-white">{lockedModalTopic.title}</h3>
                </div>
              </div>
              <button
                onClick={() => setLockedModalTopic(null)}
                className="text-[#9aa5cb] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#c4cff5]">
              Complete all prerequisites below to unlock this level (enforced server-side):
            </p>

            <ul className="space-y-2">
              {lockedModalTopic.allPrerequisites.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/roadmaps/${p.roadmapSlug}?topic=${p.slug}`}
                    onClick={() => setLockedModalTopic(null)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                      p.completed
                        ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                        : "border-rose-400/35 bg-rose-500/10 text-white hover:border-rose-300"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{p.title}</p>
                      <p className="text-[11px] font-medium opacity-80">{p.roadmapTitle}</p>
                    </div>
                    {p.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            <Button variant="secondary" onClick={() => setLockedModalTopic(null)} className="w-full">
              Got it
            </Button>
          </div>
        </div>
      )}

      {/* Unlocked Topic Learning Drawer */}
      {selectedTopic && (
        <div
          className="fixed inset-0 z-[75] flex justify-end bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="h-full w-full max-w-xl overflow-y-auto border-l border-lineStrong bg-[#12162b] p-6 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={STATUS_META[selectedTopic.status].badgeVariant}>
                    {STATUS_META[selectedTopic.status].label}
                  </Badge>
                  <span className="font-mono text-xs font-bold text-[#c7ff6b]">
                    +{selectedTopic.xpReward} XP
                  </span>
                  <span className="font-mono text-xs text-[#9aa5cb]">
                    <Clock className="inline h-3 w-3 mr-0.5" />
                    {formatMinutes(selectedTopic.estimatedMinutes)}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-white">{selectedTopic.title}</h2>
                <p className="mt-1 text-sm text-[#a6b2db] leading-relaxed">{selectedTopic.description}</p>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="rounded-xl p-1.5 text-[#9aa5cb] hover:bg-[#22284a] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {selectedTopic.status === "AVAILABLE" && (
                <Button
                  variant="blue"
                  disabled={busyId === selectedTopic.id}
                  onClick={() => updateTopicProgress(selectedTopic, "START")}
                >
                  <Play className="h-4 w-4" /> Start Topic
                </Button>
              )}
              {selectedTopic.status !== "COMPLETED" ? (
                <Button
                  disabled={busyId === selectedTopic.id}
                  onClick={() => updateTopicProgress(selectedTopic, "COMPLETE")}
                >
                  <Sparkles className="h-4 w-4" />
                  {busyId === selectedTopic.id
                    ? "Validating..."
                    : `Complete (+${selectedTopic.xpReward} XP)`}
                </Button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200">
                  <Unlock className="h-4 w-4" /> Completed & XP awarded
                </div>
              )}
            </div>

            {selectedTopic.assessments.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="eyebrow text-[#ffe169]">
                  {selectedTopic.requiresAssessment ? "Required Assessment Gate" : "Challenge Quiz"}
                </h3>
                {selectedTopic.assessments.map((a) => (
                  <Link
                    key={a.id}
                    href={`/assessments/${a.id}`}
                    className="flex items-center justify-between rounded-2xl border border-[#ffc800]/35 bg-[#231f14] p-4 hover:border-[#ffc800]/70 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-white">{a.title}</p>
                      <p className="text-xs text-[#c7b98b] mt-0.5">
                        {a.timeLimitMinutes} min · Pass {a.passPercent}%
                        {a.lastScore !== null && ` · Best: ${a.lastScore}%`}
                      </p>
                    </div>
                    <Badge variant={a.passed ? "emerald" : "amber"}>
                      {a.passed ? "Passed" : "Take Quiz →"}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="eyebrow">Learning Resources ({selectedTopic.resources.length})</h3>
                <Link href="/resources" className="text-xs font-bold text-[#75d4ff] hover:underline">
                  Manage library
                </Link>
              </div>
              <div className="space-y-2">
                {selectedTopic.resources.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start gap-3 rounded-xl border border-line bg-[#161b35] p-3.5"
                  >
                    <button
                      onClick={() => toggleResource(selectedTopic.id, r.id)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        r.completed
                          ? "border-[#9be931] bg-[#9be931] text-[#102100]"
                          : "border-lineStrong hover:border-[#9be931]"
                      }`}
                      aria-label="Toggle resource completed"
                    >
                      {r.completed && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-white hover:text-[#c7ff6b]"
                      >
                        <span className="truncate">{r.name}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      </a>
                      {r.description && (
                        <p className="mt-0.5 text-xs text-[#a6b2db]">{r.description}</p>
                      )}
                      <p className="mt-1 font-mono text-[11px] text-[#8d99c7]">
                        {r.resourceType} · {formatMinutes(r.durationMinutes)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t border-line pt-5">
              <div className="flex items-center justify-between">
                <h3 className="eyebrow">Notes & Revision</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setNoteDraft((d) => ({ ...d, isBookmarked: !d.isBookmarked }))}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      noteDraft.isBookmarked
                        ? "border-[#9be931]/50 bg-[#9be931]/15 text-[#c7ff6b]"
                        : "border-line text-[#a6b2db] hover:text-white"
                    }`}
                  >
                    <Bookmark className="h-3 w-3" /> Bookmark
                  </button>
                  <button
                    onClick={() => setNoteDraft((d) => ({ ...d, needsRevision: !d.needsRevision }))}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      noteDraft.needsRevision
                        ? "border-[#29b6f6]/50 bg-[#29b6f6]/15 text-[#75d4ff]"
                        : "border-line text-[#a6b2db] hover:text-white"
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" /> Review
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Important concepts</label>
                <Textarea
                  value={noteDraft.keyConcepts}
                  onChange={(e) => setNoteDraft((d) => ({ ...d, keyConcepts: e.target.value }))}
                  placeholder="Key formulas, edge cases, interview takeaways..."
                  className="min-h-[68px]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Study notes</label>
                <Textarea
                  value={noteDraft.content}
                  onChange={(e) => setNoteDraft((d) => ({ ...d, content: e.target.value }))}
                  placeholder="Write your notes, summaries, and code snippets..."
                  className="min-h-[120px]"
                />
              </div>

              <Button variant="secondary" onClick={saveNote} disabled={noteSaving} className="w-full">
                <Save className="h-4 w-4" />
                {noteSaving ? "Saving..." : "Save Notes"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
