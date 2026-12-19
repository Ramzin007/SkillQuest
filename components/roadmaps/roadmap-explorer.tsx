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
  { label: string; color: string; badgeVariant: "lime" | "blue" | "amber" | "default" | "emerald" }
> = {
  COMPLETED: { label: "Completed", color: "#34d399", badgeVariant: "emerald" },
  IN_PROGRESS: { label: "In Progress", color: "#91a5ff", badgeVariant: "blue" },
  ASSESSMENT_PENDING: { label: "Assessment Pending", color: "#fbbf24", badgeVariant: "amber" },
  AVAILABLE: { label: "Available", color: "#c6f36b", badgeVariant: "lime" },
  LOCKED: { label: "Locked", color: "#5d6878", badgeVariant: "default" },
};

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
        notify({ kind: "info", title: `Started: ${topic.title}` });
      }
      router.refresh();
      // Optimistically reflect status locally and unlock direct dependents whose only missing prereq was this topic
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
      subtitle: "Topic completion still requires finishing the node directly.",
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
      notify({ kind: "info", title: "Notes saved", subtitle: noteDraft.needsRevision ? "Added to your revision queue." : undefined });
    } finally {
      setNoteSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-1.5 text-xs text-[#8a94a3] hover:text-white mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all roadmaps
        </Link>

        <div className="card-surface p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl font-bold"
                style={{ color: roadmap.accentColor, backgroundColor: `${roadmap.accentColor}1a` }}
              >
                {roadmap.icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-[#7c8796]">
                    ROADMAP {roadmap.code}
                  </span>
                  <Badge>{roadmap.category}</Badge>
                  <Badge variant="default">~{roadmap.estimatedHours}h est.</Badge>
                </div>
                <h1 className="mt-1 text-2xl font-bold text-white">{roadmap.title}</h1>
                <p className="mt-1 text-sm text-[#8a94a3] max-w-2xl">{roadmap.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start md:self-center">
              <button
                onClick={() => setViewMode("tree")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === "tree"
                    ? "border-lime/40 bg-lime/10 text-lime"
                    : "border-line text-[#8a94a3] hover:text-white"
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" /> Skill Tree
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === "list"
                    ? "border-lime/40 bg-lime/10 text-lime"
                    : "border-line text-[#8a94a3] hover:text-white"
                }`}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line text-xs">
            <div>
              <span className="text-[#7c8796]">Progress</span>
              <p className="font-mono text-base font-bold text-white mt-0.5">{stats.percent}%</p>
            </div>
            <div>
              <span className="text-[#7c8796]">Completed</span>
              <p className="font-mono text-base font-bold text-emerald-300 mt-0.5">
                {stats.done} / {stats.total}
              </p>
            </div>
            <div>
              <span className="text-[#7c8796]">Open</span>
              <p className="font-mono text-base font-bold text-lime mt-0.5">{stats.available}</p>
            </div>
            <div>
              <span className="text-[#7c8796]">Locked</span>
              <p className="font-mono text-base font-bold text-[#7c8796] mt-0.5">{stats.locked}</p>
            </div>
          </div>
          <ProgressBar value={stats.percent} color={roadmap.accentColor} className="mt-3" height="h-2" />
        </div>
      </div>

      {/* Modules */}
      <div className="space-y-6">
        {modules.map((mod) => (
          <section key={mod.id} className="space-y-3">
            <div className="flex items-baseline justify-between px-1">
              <div>
                <h2 className="text-base font-semibold text-white">
                  <span className="font-mono text-xs text-[#6f7b8d] mr-2">
                    M{String(mod.order).padStart(2, "0")}
                  </span>
                  {mod.title}
                </h2>
                {mod.description && (
                  <p className="text-xs text-[#7c8796] mt-0.5">{mod.description}</p>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#7c8796]">
                {mod.topics.filter((t) => t.status === "COMPLETED").length}/{mod.topics.length}
              </span>
            </div>

            {viewMode === "tree" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 relative">
                {mod.topics.map((topic) => {
                  const meta = STATUS_META[topic.status];
                  const isLocked = topic.status === "LOCKED";
                  return (
                    <button
                      key={topic.id}
                      onClick={() => openTopic(topic)}
                      className={`text-left rounded-xl border p-4 transition-all flex flex-col gap-2 ${
                        isLocked
                          ? "border-line/70 bg-[#0b0e14]/70 opacity-75 hover:opacity-100 hover:border-lineStrong"
                          : topic.status === "COMPLETED"
                            ? "border-emerald-500/30 bg-[#0f1714] hover:border-emerald-400/50"
                            : topic.status === "ASSESSMENT_PENDING"
                              ? "border-amber-500/35 bg-[#17140d] hover:border-amber-400/60"
                              : "border-line bg-panel hover:border-lime/45 hover:bg-panelHover"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={meta.badgeVariant}>
                          {isLocked ? (
                            <Lock className="h-3 w-3" />
                          ) : topic.status === "COMPLETED" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : topic.status === "ASSESSMENT_PENDING" ? (
                            <CircleHelp className="h-3 w-3" />
                          ) : (
                            <Unlock className="h-3 w-3" />
                          )}
                          {meta.label}
                        </Badge>
                        <span className="font-mono text-[11px] text-lime">+{topic.xpReward} XP</span>
                      </div>
                      <h3 className="text-sm font-semibold text-white">{topic.title}</h3>
                      <p className="text-xs text-[#7c8796] line-clamp-2">{topic.description}</p>
                      <div className="mt-auto pt-2 flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#7c8796]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {formatMinutes(topic.estimatedMinutes)}
                        </span>
                        {topic.isPractical && <Badge variant="orange">Practical</Badge>}
                        {topic.requiresAssessment && <Badge variant="amber">Exam</Badge>}
                        {isLocked && topic.missingPrerequisites.length > 0 && (
                          <span className="ml-auto text-rose-300/90">
                            Needs {topic.missingPrerequisites.length} prereq
                            {topic.missingPrerequisites.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="card-surface divide-y divide-line overflow-hidden">
                {mod.topics.map((topic) => {
                  const meta = STATUS_META[topic.status];
                  return (
                    <button
                      key={topic.id}
                      onClick={() => openTopic(topic)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#141a24] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {topic.status === "LOCKED" ? (
                          <Lock className="h-4 w-4 text-[#5d6878] shrink-0" />
                        ) : topic.status === "COMPLETED" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <div
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{topic.title}</p>
                          <p className="text-xs text-[#7c8796] truncate">
                            {formatMinutes(topic.estimatedMinutes)} · {topic.difficulty}
                            {topic.resources.length > 0 && ` · ${topic.resources.length} resource(s)`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                        <span className="font-mono text-xs text-lime">+{topic.xpReward} XP</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Locked Topic Prerequisites Modal */}
      {lockedModalTopic && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLockedModalTopic(null)}
        >
          <div
            className="w-full max-w-md card-surface p-6 space-y-4 border-lineStrong"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <p className="eyebrow">Node Locked</p>
                  <h3 className="text-base font-bold text-white">{lockedModalTopic.title}</h3>
                </div>
              </div>
              <button
                onClick={() => setLockedModalTopic(null)}
                className="text-[#7c8796] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#9aa5b5]">
              Complete every prerequisite below to unlock this topic (cross-roadmap dependencies are enforced server-side):
            </p>

            <ul className="space-y-2">
              {lockedModalTopic.allPrerequisites.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/roadmaps/${p.roadmapSlug}?topic=${p.slug}`}
                    onClick={() => setLockedModalTopic(null)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                      p.completed
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-500/25 bg-[#191216] text-white hover:border-rose-400/50"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{p.title}</p>
                      <p className="text-[11px] opacity-75">{p.roadmapTitle}</p>
                    </div>
                    {p.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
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

      {/* Unlocked Topic Slide-over Drawer */}
      {selectedTopic && (
        <div
          className="fixed inset-0 z-[75] flex justify-end bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="h-full w-full max-w-xl overflow-y-auto border-l border-lineStrong bg-[#0c1017] p-6 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={STATUS_META[selectedTopic.status].badgeVariant}>
                    {STATUS_META[selectedTopic.status].label}
                  </Badge>
                  <span className="font-mono text-xs text-lime">+{selectedTopic.xpReward} XP</span>
                  <span className="font-mono text-xs text-[#7c8796]">
                    {formatMinutes(selectedTopic.estimatedMinutes)}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-white">{selectedTopic.title}</h2>
                <p className="mt-1 text-sm text-[#8a94a3]">{selectedTopic.description}</p>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="rounded-lg p-1.5 text-[#7c8796] hover:bg-[#1a2230] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2.5">
              {selectedTopic.status === "AVAILABLE" && (
                <Button
                  variant="secondary"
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
                    : `Mark Completed (+${selectedTopic.xpReward} XP)`}
                </Button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Completed & XP awarded
                </div>
              )}
            </div>

            {/* Linked Assessments */}
            {selectedTopic.assessments.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="eyebrow">
                  {selectedTopic.requiresAssessment ? "Required Assessment Gate" : "Knowledge Check"}
                </h3>
                {selectedTopic.assessments.map((a) => (
                  <Link
                    key={a.id}
                    href={`/assessments/${a.id}`}
                    className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-[#15130d] p-3.5 hover:border-amber-400/60 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{a.title}</p>
                      <p className="text-xs text-[#9aa5b5] mt-0.5">
                        {a.timeLimitMinutes} min · Pass {a.passPercent}%
                        {a.lastScore !== null && ` · Best: ${a.lastScore}%`}
                      </p>
                    </div>
                    <Badge variant={a.passed ? "emerald" : "amber"}>
                      {a.passed ? "Passed" : "Take Quiz"}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}

            {/* Resources */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="eyebrow">Curated Resources ({selectedTopic.resources.length})</h3>
                <Link href="/resources" className="text-[11px] text-lime hover:underline">
                  Manage library
                </Link>
              </div>
              {selectedTopic.resources.length === 0 ? (
                <div className="rounded-lg border border-line bg-[#090c11] p-3.5 text-xs text-[#7c8796]">
                  No resources attached yet. Add custom docs or videos from the Resource Library.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedTopic.resources.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-line bg-[#0a0d13] p-3"
                    >
                      <button
                        onClick={() => toggleResource(selectedTopic.id, r.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          r.completed
                            ? "border-lime bg-lime text-[#0f1308]"
                            : "border-lineStrong hover:border-lime/60"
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
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-lime"
                        >
                          <span className="truncate">{r.name}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
                        </a>
                        {r.description && (
                          <p className="mt-0.5 text-xs text-[#7c8796]">{r.description}</p>
                        )}
                        <p className="mt-1 font-mono text-[10px] text-[#667282]">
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
                <h3 className="eyebrow">Personal Notes & Revision</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setNoteDraft((d) => ({ ...d, isBookmarked: !d.isBookmarked }))}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                      noteDraft.isBookmarked
                        ? "border-lime/40 bg-lime/10 text-lime"
                        : "border-line text-[#8a94a3] hover:text-white"
                    }`}
                  >
                    <Bookmark className="h-3 w-3" /> Bookmark
                  </button>
                  <button
                    onClick={() => setNoteDraft((d) => ({ ...d, needsRevision: !d.needsRevision }))}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                      noteDraft.needsRevision
                        ? "border-[#91a5ff]/40 bg-[#91a5ff]/10 text-[#b7c4ff]"
                        : "border-line text-[#8a94a3] hover:text-white"
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" /> Flag Review
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Important concepts</label>
                <Textarea
                  value={noteDraft.keyConcepts}
                  onChange={(e) => setNoteDraft((d) => ({ ...d, keyConcepts: e.target.value }))}
                  placeholder="Key formulas, edge cases, interview takeaways..."
                  className="min-h-[64px]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Study notes</label>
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
