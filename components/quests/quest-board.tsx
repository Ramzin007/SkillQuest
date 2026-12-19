"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Sparkles, Target, Trash2, X } from "lucide-react";
import type { QuestCadence } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, ProgressBar, Select, Textarea } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/gamification/xp-toast";

export interface QuestBoardItem {
  id: string;
  title: string;
  description: string;
  cadence: QuestCadence;
  category: string;
  actionType: string;
  targetCount: number;
  xpReward: number;
  currentCount: number;
  completed: boolean;
  canDelete: boolean;
  isAutoTracked: boolean;
  roadmapTitle: string | null;
  roadmapColor: string;
}

const TABS: { key: QuestCadence; label: string; sub: string }[] = [
  { key: "DAILY", label: "Daily Quests", sub: "Resets at local midnight" },
  { key: "WEEKLY", label: "Weekly Challenges", sub: "Resets every Monday" },
  { key: "LONG_TERM", label: "Long-Term Goals", sub: "Career milestones" },
];

export function QuestBoard({
  initialQuests,
  roadmaps,
}: {
  initialQuests: QuestBoardItem[];
  roadmaps: { id: string; title: string }[];
}) {
  const router = useRouter();
  const { notify, notifyXp } = useToast();
  const [quests, setQuests] = useState(initialQuests);
  const [tab, setTab] = useState<QuestCadence>("DAILY");
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<QuestBoardItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    cadence: "DAILY" as QuestCadence,
    category: "Custom",
    targetCount: 1,
    roadmapId: "",
  });

  const filtered = quests.filter((q) => q.cadence === tab);
  const doneCount = filtered.filter((q) => q.completed).length;

  const incrementQuest = async (quest: QuestBoardItem) => {
    setBusyId(quest.id);
    try {
      const res = await fetch(`/api/quests/${quest.id}/progress`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Failed to update quest" });
        return;
      }
      setQuests((prev) =>
        prev.map((q) =>
          q.id === quest.id
            ? { ...q, currentCount: data.currentCount, completed: data.completed }
            : q
        )
      );
      if (data.completed) {
        notifyXp(data.xp, data.unlockedAchievements);
      } else {
        notify({
          kind: "info",
          title: `Progress updated (${data.currentCount}/${quest.targetCount})`,
        });
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/quests/${pendingDelete.id}/progress`, { method: "DELETE" });
      if (res.ok) {
        setQuests((prev) => prev.filter((q) => q.id !== pendingDelete.id));
        notify({ kind: "info", title: "Custom quest deleted" });
      }
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const createQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/quests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        roadmapId: form.roadmapId || null,
        actionType: "MANUAL",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ kind: "error", title: data.error ?? "Could not create quest" });
      return;
    }
    const rm = roadmaps.find((r) => r.id === form.roadmapId);
    setQuests((prev) => [
      ...prev,
      {
        id: data.quest.id,
        title: data.quest.title,
        description: data.quest.description,
        cadence: data.quest.cadence,
        category: data.quest.category,
        actionType: data.quest.actionType,
        targetCount: data.quest.targetCount,
        xpReward: data.quest.xpReward,
        currentCount: 0,
        completed: false,
        canDelete: true,
        isAutoTracked: false,
        roadmapTitle: rm?.title ?? null,
        roadmapColor: "#9be931",
      },
    ]);
    setTab(data.quest.cadence);
    setCreateOpen(false);
    setForm({ title: "", description: "", cadence: "DAILY", category: "Custom", targetCount: 1, roadmapId: "" });
    notify({ kind: "info", title: "Custom quest added to board!" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1">Active Missions</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Quests</h1>
          <p className="mt-1 text-sm text-[#a6b2db]">
            System quests advance automatically when you complete real lessons, exams, study sessions, and milestones.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Custom Quest
        </Button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {TABS.map((t) => {
          const active = tab === t.key;
          const total = quests.filter((q) => q.cadence === t.key).length;
          const done = quests.filter((q) => q.cadence === t.key && q.completed).length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-2xl border border-b-[3px] p-3.5 sm:p-4 text-left transition-all ${
                active
                  ? "border-[#9be931]/55 border-b-[#3e9400] bg-[#9be931]/15"
                  : "border-line border-b-[#13172b] bg-panel hover:border-lineStrong"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs sm:text-sm font-extrabold ${active ? "text-[#c7ff6b]" : "text-white"}`}>
                  {t.label}
                </span>
                <span className="font-mono text-xs font-bold text-[#a6b2db]">
                  {done}/{total}
                </span>
              </div>
              <p className="mt-1 hidden sm:block text-[11px] text-[#9aa5cb]">{t.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Quest Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((q) => {
          const pct = Math.min(100, Math.round((q.currentCount / Math.max(1, q.targetCount)) * 100));
          return (
            <div
              key={q.id}
              className={`card-tactile p-5 flex flex-col justify-between gap-4 ${
                q.completed ? "border-emerald-400/40 bg-[#122620]" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={q.completed ? "emerald" : "default"}>{q.category}</Badge>
                    {q.roadmapTitle && <Badge variant="blue">{q.roadmapTitle}</Badge>}
                    {q.isAutoTracked && (
                      <Badge variant="violet">
                        <Sparkles className="h-3 w-3" /> Auto-tracked
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-extrabold text-[#c7ff6b]">
                      +{q.xpReward} XP
                    </span>
                    {q.canDelete && (
                      <button
                        onClick={() => setPendingDelete(q)}
                        className="text-[#8d99c7] hover:text-rose-300 transition-colors"
                        aria-label="Delete custom quest"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className={`mt-3 text-base font-extrabold ${q.completed ? "text-emerald-200 line-through" : "text-white"}`}>
                  {q.title}
                </h3>
                <p className="mt-1 text-xs text-[#a6b2db] leading-relaxed">{q.description}</p>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between font-mono text-xs text-[#9aa5cb] mb-1.5">
                    <span>Progress</span>
                    <span>
                      {q.currentCount} / {q.targetCount}
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    color={q.completed ? "#34d399" : q.roadmapColor}
                  />
                </div>

                {q.completed ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Completed & XP claimed
                  </div>
                ) : q.isAutoTracked ? (
                  <div className="rounded-xl border border-[#c084fc]/25 bg-[#201a3a] px-3 py-2 text-[11px] font-medium text-[#d4b8ff]">
                    Progress updates automatically from real server-verified activity.
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busyId === q.id}
                    onClick={() => incrementQuest(q)}
                    className="w-full"
                  >
                    <Target className="h-3.5 w-3.5" />
                    {busyId === q.id
                      ? "Logging..."
                      : q.targetCount === 1
                        ? "Complete Quest"
                        : "Log +1 Progress"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="card-tactile p-10 text-center text-sm text-[#9aa5cb]">
          No quests in this tab yet. Create a custom quest to track your objective.
        </div>
      )}

      {doneCount === filtered.length && filtered.length > 0 && (
        <div className="rounded-2xl border border-[#9be931]/40 bg-[#9be931]/15 p-4 text-center text-sm font-extrabold text-[#c7ff6b]">
          All {tab.toLowerCase().replace("_", " ")} quests cleared! Keep your streak blazing!
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={createQuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-tactile p-6 space-y-4 border-lineStrong"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">Create Custom Quest</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[#9aa5cb] hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Title</label>
              <Input
                required
                minLength={3}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Solve 3 Binary Search problems"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Description</label>
              <Textarea
                required
                minLength={5}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What counts as completing this quest?"
                className="min-h-[70px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Cadence</label>
                <Select
                  value={form.cadence}
                  onChange={(e) => setForm({ ...form, cadence: e.target.value as QuestCadence })}
                >
                  <option value="DAILY">Daily (+30 XP)</option>
                  <option value="WEEKLY">Weekly (+100 XP)</option>
                  <option value="LONG_TERM">Long-Term (+200 XP)</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Target Count</label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={form.targetCount}
                  onChange={(e) => setForm({ ...form, targetCount: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Category</label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Roadmap (optional)</label>
                <Select
                  value={form.roadmapId}
                  onChange={(e) => setForm({ ...form, roadmapId: e.target.value })}
                >
                  <option value="">General</option>
                  {roadmaps.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <Button type="submit" className="w-full">
              Add Quest to Board
            </Button>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete custom quest?"
        description={`This will permanently remove "${pendingDelete?.title ?? ""}" and its progress.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
