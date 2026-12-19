"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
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
    color: string;
    ring: string;
    bg: string;
    bottomBorder: string;
    badgeVariant: "lime" | "blue" | "amber" | "default" | "emerald";
  }
> = {
  COMPLETED: {
    label: "Completed",
    color: "#34d399",
    ring: "border-emerald-300/70",
    bg: "from-[#22c55e] to-[#0f9d58]",
    bottomBorder: "border-b-[#0a6b3c]",
    badgeVariant: "emerald",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "#29b6f6",
    ring: "border-[#75d4ff]",
    bg: "from-[#38bdf8] to-[#0284c7]",
    bottomBorder: "border-b-[#075985]",
    badgeVariant: "blue",
  },
  ASSESSMENT_PENDING: {
    label: "Assessment Pending",
    color: "#ffc800",
    ring: "border-[#ffe169]",
    bg: "from-[#facc15] to-[#d97706]",
    bottomBorder: "border-b-[#92400e]",
    badgeVariant: "amber",
  },
  AVAILABLE: {
    label: "Available",
    color: "#9be931",
    ring: "border-[#c7ff6b]",
    bg: "from-[#a7f143] to-[#58cc02]",
    bottomBorder: "border-b-[#3b8a00]",
    badgeVariant: "lime",
  },
  LOCKED: {
    label: "Locked",
    color: "#6e7aa8",
    ring: "border-[#394270]",
    bg: "from-[#252c52] to-[#1a2040]",
    bottomBorder: "border-b-[#11152c]",
    badgeVariant: "default",
  },
};

// Horizontal offsets creating a playful winding Duolingo/Pokémon trail
const TRAIL_OFFSETS = [0, -72, -110, -72, 0, 72, 110, 72];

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
          notify({ kind: "info", title: "Topic already completed", subtitle: "XP is awarded once per topic." });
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
    notify({
      kind: "info",
      title: data.completed ? "Resource marked complete" : "Resource unchecked",
      subtitle: "Topic completion still requires finishing the skill node directly.",
    });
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

  let globalIndex = 0;

  return (
    <div className="space-y-6">
      {/* Header World Banner */}
      <div>
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9aa5cb] hover:text-white mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All roadmaps
        </Link>

        <div className="relative overflow-hidden card-tactile p-5 sm:p-6">
          <div
            className="pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full blur-3xl opacity-25"
            style={{ backgroundColor: roadmap.accentColor }}
          />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-extrabold border-b-4 border-black/30"
                style={{ color: roadmap.accentColor, backgroundColor: `${roadmap.accentColor}26` }}
              >
                {roadmap.icon}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#9aa5cb]">
                    WORLD {roadmap.code}
                  </span>
                  <Badge variant="blue">{roadmap.category}</Badge>
                  <Badge>~{roadmap.estimatedHours}h est.</Badge>
                </div>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                  {roadmap.title}
                </h1>
                <p className="mt-1 text-sm text-[#a6b2db] max-w-2xl">{roadmap.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start md:self-center">
              <button
                onClick={() => setViewMode("tree")}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                  viewMode === "tree"
                    ? "border-[#9be931]/50 bg-[#9be931]/15 text-[#c7ff6b]"
                    : "border-line text-[#a6b2db] hover:text-white"
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" /> Skill Tree
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                  viewMode === "list"
                    ? "border-[#9be931]/50 bg-[#9be931]/15 text-[#c7ff6b]"
                    : "border-line text-[#a6b2db] hover:text-white"
                }`}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line text-xs">
            <div>
              <span className="text-[#9aa5cb] font-medium">Progress</span>
              <p className="font-mono text-lg font-extrabold text-white">{stats.percent}%</p>
            </div>
            <div>
              <span className="text-[#9aa5cb] font-medium">Completed</span>
              <p className="font-mono text-lg font-extrabold text-emerald-300">
                {stats.done} / {stats.total}
              </p>
            </div>
            <div>
              <span className="text-[#9aa5cb] font-medium">Unlocked</span>
              <p className="font-mono text-lg font-extrabold text-[#c7ff6b]">{stats.available}</p>
            </div>
            <div>
              <span className="text-[#9aa5cb] font-medium">Locked</span>
              <p className="font-mono text-lg font-extrabold text-[#7f8dbe]">{stats.locked}</p>
            </div>
          </div>
          <ProgressBar value={stats.percent} color={roadmap.accentColor} className="mt-3" height="h-2.5" />
        </div>
      </div>

      {/* State Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
        {(["COMPLETED", "AVAILABLE", "IN_PROGRESS", "ASSESSMENT_PENDING", "LOCKED"] as TopicStatus[]).map((st) => (
          <div key={st} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META[st].color }} />
            <span className="text-[#dce3fa]">{STATUS_META[st].label}</span>
          </div>
        ))}
      </div>

      {/* Modules */}
      <div className="space-y-8">
        {modules.map((mod) => {
          const modDone = mod.topics.filter((t) => t.status === "COMPLETED").length;
          return (
            <section key={mod.id} className="space-y-4">
              {/* Chapter Banner */}
              <div
                className="rounded-2xl border border-lineStrong px-5 py-4 flex items-center justify-between gap-4"
                style={{
                  background: `linear-gradient(120deg, ${roadmap.accentColor}22 0%, #191e3a 65%)`,
                }}
              >
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#c4cff5]">
                    Chapter {mod.order}
                  </span>
                  <h2 className="text-lg font-extrabold text-white">{mod.title}</h2>
                  {mod.description && (
                    <p className="text-xs text-[#a9b4da] mt-0.5">{mod.description}</p>
                  )}
                </div>
                <div className="shrink-0 rounded-xl bg-[#12162b]/80 border border-line px-3 py-1.5 font-mono text-xs font-extrabold text-white">
                  {modDone} / {mod.topics.length}
                </div>
              </div>

              {viewMode === "tree" ? (
                /* Connected Winding Adventure Skill Tree */
                <div className="relative py-4">
                  <div className="flex flex-col items-center">
                    {mod.topics.map((topic, idx) => {
                      const meta = STATUS_META[topic.status];
                      const isLocked = topic.status === "LOCKED";
                      const offset = TRAIL_OFFSETS[globalIndex % TRAIL_OFFSETS.length];
                      const nextOffset =
                        TRAIL_OFFSETS[(globalIndex + 1) % TRAIL_OFFSETS.length];
                      globalIndex++;
                      const crossRoadmapPrereqs = topic.allPrerequisites.filter(
                        (p) => p.roadmapSlug !== roadmap.slug
                      );

                      const hasNext = idx < mod.topics.length - 1;
                      const lineColor =
                        topic.status === "COMPLETED" ? "#34d399" : "#323c70";

                      return (
                        <div key={topic.id} className="relative flex flex-col items-center w-full max-w-2xl">
                          <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.25) }}
                            className="relative z-10 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full justify-center"
                            style={{ transform: undefined }}
                          >
                            {/* Winding offset wrapper on desktop only */}
                            <div
                              className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 transition-transform"
                              style={{
                                transform: `translateX(${Math.round(offset * 0.6)}px)`,
                              }}
                            >
                              <button
                                onClick={() => openTopic(topic)}
                                className={`group relative flex h-20 w-20 sm:h-22 sm:w-22 shrink-0 items-center justify-center rounded-full border-[3px] border-b-[6px] bg-gradient-to-b ${meta.bg} ${meta.ring} ${meta.bottomBorder} shadow-xl transition-transform hover:scale-105 active:translate-y-1 active:border-b-[3px]`}
                                aria-label={`${topic.title} (${meta.label})`}
                              >
                                {topic.status === "AVAILABLE" && (
                                  <span className="absolute -inset-2 rounded-full border-2 border-[#9be931]/50 animate-pulse pointer-events-none" />
                                )}
                                {topic.status === "ASSESSMENT_PENDING" && (
                                  <span className="absolute -inset-2 rounded-full border-2 border-[#ffc800]/55 animate-pulse pointer-events-none" />
                                )}
                                {isLocked ? (
                                  <Lock className="h-7 w-7 text-[#8d99c7]" />
                                ) : topic.status === "COMPLETED" ? (
                                  <Star className="h-8 w-8 text-[#fff3a1] fill-[#ffe169]" />
                                ) : topic.status === "ASSESSMENT_PENDING" ? (
                                  <CircleHelp className="h-8 w-8 text-[#2b1f00]" />
                                ) : (
                                  <Play className="h-7 w-7 text-[#0c2000] fill-current ml-0.5" />
                                )}
                                <span className="absolute -bottom-2 rounded-full border border-lineStrong bg-[#12162b] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#c7ff6b]">
                                  +{topic.xpReward}
                                </span>
                              </button>

                              {/* Label card attached beside node */}
                              <button
                                onClick={() => openTopic(topic)}
                                className={`w-64 sm:w-72 text-left rounded-2xl border p-3.5 transition-all ${
                                  isLocked
                                    ? "border-line bg-[#141830]/80 opacity-80 hover:opacity-100"
                                    : topic.status === "COMPLETED"
                                      ? "border-emerald-400/35 bg-[#122620] hover:border-emerald-300/60"
                                      : "border-lineStrong bg-panel hover:border-[#9be931]/60 hover:bg-panelHover"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                                  <span className="font-mono text-[11px] text-[#9aa5cb]">
                                    {formatMinutes(topic.estimatedMinutes)}
                                  </span>
                                </div>
                                <h3 className="mt-1.5 text-sm font-extrabold text-white leading-snug">
                                  {topic.title}
                                </h3>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  {topic.isPractical && <Badge variant="orange">Lab</Badge>}
                                  {topic.requiresAssessment && <Badge variant="amber">Exam</Badge>}
                                  {topic.resources.length > 0 && (
                                    <Badge variant="blue">{topic.resources.length} res</Badge>
                                  )}
                                  {crossRoadmapPrereqs.length > 0 && (
                                    <Badge variant="violet">
                                      +{crossRoadmapPrereqs.length} cross-track
                                    </Badge>
                                  )}
                                </div>
                                {isLocked && topic.missingPrerequisites.length > 0 && (
                                  <p className="mt-1.5 text-[11px] font-semibold text-rose-300">
                                    Needs {topic.missingPrerequisites.length} prerequisite
                                    {topic.missingPrerequisites.length > 1 ? "s" : ""}
                                  </p>
                                )}
                              </button>
                            </div>
                          </motion.div>

                          {/* SVG Winding Connector Path to Next Node */}
                          {hasNext && (
                            <svg
                              width="320"
                              height="52"
                              viewBox="-160 0 320 52"
                              className="overflow-visible pointer-events-none hidden sm:block -my-1"
                              aria-hidden="true"
                            >
                              <path
                                d={`M ${Math.round(offset * 0.6) - 140} 0 C ${Math.round(offset * 0.6) - 140} 26, ${Math.round(nextOffset * 0.6) - 140} 26, ${Math.round(nextOffset * 0.6) - 140} 52`}
                                stroke={lineColor}
                                strokeWidth="6"
                                strokeLinecap="round"
                                strokeDasharray={topic.status === "COMPLETED" ? undefined : "8 8"}
                                fill="none"
                              />
                            </svg>
                          )}
                          {hasNext && (
                            <div
                              className="h-8 w-1.5 rounded-full sm:hidden my-1"
                              style={{ backgroundColor: lineColor }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Clean Accessible List View */
                <div className="card-tactile divide-y divide-line overflow-hidden">
                  {mod.topics.map((topic) => {
                    const meta = STATUS_META[topic.status];
                    return (
                      <button
                        key={topic.id}
                        onClick={() => openTopic(topic)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-panelHover transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {topic.status === "LOCKED" ? (
                            <Lock className="h-4 w-4 text-[#7f8dbe] shrink-0" />
                          ) : topic.status === "COMPLETED" ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                          ) : (
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{topic.title}</p>
                            <p className="text-xs text-[#9aa5cb] truncate">
                              {formatMinutes(topic.estimatedMinutes)} · {topic.difficulty}
                              {topic.resources.length > 0 && ` · ${topic.resources.length} resource(s)`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                          <span className="font-mono text-xs font-bold text-[#c7ff6b]">
                            +{topic.xpReward} XP
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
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

            {/* Actions */}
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

            {/* Linked Assessments */}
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

            {/* Resources */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="eyebrow">Learning Resources ({selectedTopic.resources.length})</h3>
                <Link href="/resources" className="text-xs font-bold text-[#75d4ff] hover:underline">
                  Manage library
                </Link>
              </div>
              {selectedTopic.resources.length === 0 ? (
                <div className="rounded-xl border border-line bg-[#161b35] p-4 text-xs text-[#9aa5cb]">
                  No resources attached yet.
                </div>
              ) : (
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
              )}
            </div>

            {/* Notes & Revision */}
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
