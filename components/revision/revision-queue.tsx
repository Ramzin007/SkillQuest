"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, CheckCircle2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/gamification/xp-toast";

interface ScheduleItem {
  topicId: string;
  topicSlug: string;
  topicTitle: string;
  roadmapTitle: string;
  roadmapSlug: string;
  nextReviewAt: string;
  intervalDays: number;
  repetitions: number;
  isDue: boolean;
}

interface NoteItem {
  topicId: string;
  topicSlug: string;
  topicTitle: string;
  roadmapTitle: string;
  roadmapSlug: string;
  keyConcepts: string;
  isBookmarked: boolean;
  needsRevision: boolean;
}

export function RevisionQueue({
  schedules: initialSchedules,
  notes,
  completedLessons,
}: {
  schedules: ScheduleItem[];
  notes: NoteItem[];
  completedLessons: {
    id: string;
    topicTitle: string;
    topicSlug: string;
    roadmapTitle: string;
    roadmapSlug: string;
    xpReward: number;
    completedAt: string;
  }[];
}) {
  const { notify, notifyXp } = useToast();
  const [schedules, setSchedules] = useState(initialSchedules);
  const [busy, setBusy] = useState<string | null>(null);

  const review = async (topicId: string, quality: number) => {
    setBusy(topicId);
    try {
      const res = await fetch(`/api/revision/${topicId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Review failed" });
        return;
      }
      setSchedules((prev) =>
        prev.map((s) =>
          s.topicId === topicId
            ? {
                ...s,
                nextReviewAt: data.schedule.nextReviewAt,
                intervalDays: data.schedule.intervalDays,
                repetitions: data.schedule.repetitions,
                isDue: false,
              }
            : s
        )
      );
      if (data.xp?.awarded) {
        notifyXp(data.xp);
      } else {
        notify({
          kind: "info",
          title: `Next review scheduled in ${data.schedule.intervalDays} day(s)`,
        });
      }
    } finally {
      setBusy(null);
    }
  };

  const due = schedules.filter((s) => s.isDue);
  const upcoming = schedules.filter((s) => !s.isDue);

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow mb-1.5">Spaced Repetition (SM-2)</div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Revision Queue
        </h1>
        <p className="mt-1 text-sm text-[#8a94a3]">
          Rate recall confidence to automatically schedule your next review interval and retain concepts for interviews.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="eyebrow">Due Today ({due.length})</h2>
        {due.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-[#7c8796]">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400 mb-2" />
            All caught up! Completed topics and flagged notes appear here automatically.
          </div>
        ) : (
          <div className="space-y-3">
            {due.map((s) => (
              <div key={s.topicId} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="amber">
                      <RotateCcw className="h-3 w-3" /> Due
                    </Badge>
                    <span className="text-xs text-[#7c8796]">{s.roadmapTitle}</span>
                  </div>
                  <Link
                    href={`/roadmaps/${s.roadmapSlug}?topic=${s.topicSlug}`}
                    className="mt-1.5 block text-base font-semibold text-white hover:text-lime"
                  >
                    {s.topicTitle}
                  </Link>
                  <p className="text-xs font-mono text-[#7c8796] mt-0.5">
                    Interval: {s.intervalDays}d · Reps: {s.repetitions}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="danger" disabled={busy === s.topicId} onClick={() => review(s.topicId, 1)}>
                    Again
                  </Button>
                  <Button size="sm" variant="secondary" disabled={busy === s.topicId} onClick={() => review(s.topicId, 3)}>
                    Hard
                  </Button>
                  <Button size="sm" variant="secondary" disabled={busy === s.topicId} onClick={() => review(s.topicId, 4)}>
                    Good
                  </Button>
                  <Button size="sm" disabled={busy === s.topicId} onClick={() => review(s.topicId, 5)}>
                    Easy
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="eyebrow">Upcoming Reviews ({upcoming.length})</h2>
          <div className="card-surface divide-y divide-line">
            {upcoming.map((s) => (
              <div key={s.topicId} className="flex items-center justify-between px-4 py-3 text-xs">
                <Link href={`/roadmaps/${s.roadmapSlug}?topic=${s.topicSlug}`} className="font-medium text-white hover:text-lime">
                  {s.topicTitle} <span className="text-[#7c8796]">· {s.roadmapTitle}</span>
                </Link>
                <span className="font-mono text-[#8a94a3]">
                  in {s.intervalDays}d ({new Date(s.nextReviewAt).toLocaleDateString()})
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {notes.length > 0 && (
        <section className="space-y-3">
          <h2 className="eyebrow">Bookmarked & Flagged Notes ({notes.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {notes.map((n) => (
              <Link
                key={n.topicId}
                href={`/roadmaps/${n.roadmapSlug}?topic=${n.topicSlug}`}
                className="card-surface p-4 hover:border-lineStrong transition-colors"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  {n.isBookmarked && (
                    <Badge variant="lime">
                      <Bookmark className="h-3 w-3" /> Bookmarked
                    </Badge>
                  )}
                  {n.needsRevision && <Badge variant="blue">Needs Review</Badge>}
                </div>
                <h3 className="text-sm font-semibold text-white">{n.topicTitle}</h3>
                <p className="text-xs text-[#7c8796] mt-0.5">{n.roadmapTitle}</p>
                {n.keyConcepts && (
                  <p className="mt-2 text-xs text-[#b5c0cf] line-clamp-2">{n.keyConcepts}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
      {completedLessons.length > 0 && (
        <section className="space-y-3">
          <h2 className="eyebrow">Completed Lesson History ({completedLessons.length})</h2>
          <div className="card-tactile divide-y divide-line overflow-hidden">
            {completedLessons.map((c) => (
              <Link
                key={c.id}
                href={`/roadmaps/${c.roadmapSlug}?topic=${c.topicSlug}`}
                className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-panelHover transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{c.topicTitle}</p>
                  <p className="text-[#9aa5cb]">{c.roadmapTitle}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-[#c7ff6b] font-bold">+{c.xpReward} XP</span>
                  <span className="text-[#8d99c7]">
                    {new Date(c.completedAt).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
