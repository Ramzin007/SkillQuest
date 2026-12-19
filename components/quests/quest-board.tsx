"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Target, Trash2, X } from "lucide-react";
import type { QuestCadence } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, ProgressBar, Select, Textarea } from "@/components/ui/controls";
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
  roadmapTitle: string | null;
  roadmapColor: string;
}

const TABS: { key: QuestCadence; label: string; sub: string }[] = [
  { key: "DAILY", label: "Daily Quests", sub: "Resets every day (UTC)" },
  { key: "WEEKLY", label: "Weekly Challenges", sub: "Resets Mondays (UTC)" },
  { key: "LONG_TERM", label: "Long-Term Goals", sub: "Campaign milestones" },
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

  const deleteQuest = async (questId: string) => {
    const res = await fetch(`/api/quests/${questId}/progress`, { method: "DELETE" });
    if (res.ok) {
      setQuests((prev) => prev.filter((q) => q.id !== questId));
      notify({ kind: "info", title: "Custom quest deleted" });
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
        roadmapTitle: rm?.title ?? null,
        roadmapColor: "#c6f36b",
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
          <div className="eyebrow mb-1.5">Active Objectives</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Quests</h1>
          <p className="mt-1 text-sm text-[#8a94a3]">
            Quest targets automatically respect your unlocked prerequisites and reward XP once per window.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Custom Quest
        </Button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {TABS.map((t) => {
          const active = tab === t.key;
          const total = quests.filter((q) => q.cadence === t.key).length;
          const done = quests.filter((q) => q.cadence === t.key && q.completed).length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-xl border p-3 sm:p-4 text-left transition-all ${
                active
                  ? "border-lime/45 bg-lime/10"
                  : "border-line bg-panel hover:border-lineStrong"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs sm:text-sm font-semibold ${active ? "text-lime" : "text-white"}`}>
                  {t.label}
                </span>
                <span className="font-mono text-[11px] text-[#8a94a3]">
                  {done}/{total}
                </span>
              </div>
              <p className="mt-1 hidden sm:block text-[11px] text-[#7c8796]">{t.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Quest List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((q) => {
          const pct = Math.min(100, Math.round((q.currentCount / Math.max(1, q.targetCount)) * 100));
          return (
            <div
              key={q.id}
              className={`card-surface p-5 flex flex-col justify-between gap-4 ${
                q.completed ? "border-emerald-500/30 bg-[#0d1512]" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={q.completed ? "emerald" : "default"}>{q.category}</Badge>
                    {q.roadmapTitle && (
                      <Badge variant="blue">{q.roadmapTitle}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-lime">
                      +{q.xpReward} XP
                    </span>
                    {q.canDelete && (
                      <button
                        onClick={() => deleteQuest(q.id)}
                        className="text-[#697586] hover:text-rose-300 transition-colors"
                        aria-label="Delete custom quest"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className={`mt-3 text-base font-semibold ${q.completed ? "text-emerald-200 line-through" : "text-white"}`}>
                  {q.title}
                </h3>
                <p className="mt-1 text-xs text-[#8a94a3]">{q.description}</p>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between font-mono text-[11px] text-[#7c8796] mb-1.5">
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
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Completed & XP claimed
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
        <div className="card-surface p-10 text-center text-sm text-[#7c8796]">
          No quests in this tab yet. Create a custom quest to track your objective.
        </div>
      )}

      {doneCount === filtered.length && filtered.length > 0 && (
        <div className="rounded-xl border border-lime/30 bg-lime/10 p-4 text-center text-sm font-medium text-lime">
          All {tab.toLowerCase().replace("_", " ")} quests cleared! Keep that streak burning.
        </div>
      )}

      {/* Custom Quest Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={createQuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-surface p-6 space-y-4 border-lineStrong"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create Custom Quest</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[#7c8796] hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Title</label>
              <Input
                required
                minLength={3}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Solve 3 Binary Search problems"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Description</label>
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
                <label className="mb-1 block text-xs text-[#9aa5b5]">Cadence</label>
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
                <label className="mb-1 block text-xs text-[#9aa5b5]">Target Count</label>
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
                <label className="mb-1 block text-xs text-[#9aa5b5]">Category</label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Roadmap (optional)</label>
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
    </div>
  );
}
