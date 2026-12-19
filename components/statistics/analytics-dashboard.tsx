"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Clock, Flame, Plus, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/controls";
import { useToast } from "@/components/gamification/xp-toast";
import { formatMinutes } from "@/lib/utils";

interface RoadmapStat {
  id: string;
  title: string;
  short: string;
  color: string;
  completed: number;
  total: number;
  percent: number;
  estimatedHours: number;
  actualHours: number;
}

export function AnalyticsDashboard({
  streak,
  longestStreak,
  projectsDone,
  roadmaps,
  xpHistory,
  studySessions: initialSessions,
  attempts,
}: {
  streak: number;
  longestStreak: number;
  projectsDone: number;
  roadmaps: RoadmapStat[];
  xpHistory: { amount: number; date: string; sourceType: string; roadmapId?: string | null }[];
  studySessions: { id: string; roadmapId: string | null; durationMinutes: number; date: string; notes: string }[];
  attempts: { id: string; title: string; roadmapId?: string | null; score: number; passed: boolean; date: string }[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [sessions, setSessions] = useState(initialSessions);
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [roadmapFilter, setRoadmapFilter] = useState("ALL");
  const [logMinutes, setLogMinutes] = useState(30);
  const [logRoadmapId, setLogRoadmapId] = useState(roadmaps[0]?.id ?? "");
  const [logNotes, setLogNotes] = useState("");
  const [logging, setLogging] = useState(false);

  const cutoff = useMemo(() => Date.now() - rangeDays * 86400000, [rangeDays]);

  const filteredSessions = useMemo(
    () =>
      sessions.filter((s) => {
        if (new Date(s.date).getTime() < cutoff) return false;
        if (roadmapFilter !== "ALL" && s.roadmapId !== roadmapFilter) return false;
        return true;
      }),
    [sessions, cutoff, roadmapFilter]
  );

  const totalActualMins = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const rangeActualMins = filteredSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const weekMins = sessions
    .filter((s) => new Date(s.date).getTime() >= Date.now() - 7 * 86400000)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const monthMins = sessions
    .filter((s) => new Date(s.date).getTime() >= Date.now() - 30 * 86400000)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalEstHours = roadmaps.reduce((sum, r) => sum + r.estimatedHours, 0);
  const completedTopics = roadmaps.reduce((sum, r) => sum + r.completed, 0);
  const totalTopics = roadmaps.reduce((sum, r) => sum + r.total, 0);

  const filteredAttempts = useMemo(
    () =>
      attempts.filter((a) => {
        if (new Date(a.date).getTime() < cutoff) return false;
        if (roadmapFilter !== "ALL" && a.roadmapId !== roadmapFilter) return false;
        return true;
      }),
    [attempts, cutoff, roadmapFilter]
  );

  const xpSeries = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const x of xpHistory) {
      if (new Date(x.date).getTime() < cutoff) continue;
      if (roadmapFilter !== "ALL" && x.roadmapId !== roadmapFilter) continue;
      const key = x.date.slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + x.amount);
    }
    let running = 0;
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, xp]) => {
        running += xp;
        return { date: date.slice(5), xp, cumulative: running };
      });
  }, [xpHistory, cutoff]);

  const studySeries = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const s of filteredSessions) {
      const key = s.date.slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + s.durationMinutes);
    }
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, minutes]) => ({ date: date.slice(5), minutes }));
  }, [filteredSessions]);

  const logStudySession = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogging(true);
    try {
      const res = await fetch("/api/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadmapId: logRoadmapId || null,
          durationMinutes: logMinutes,
          notes: logNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Failed to log study session" });
        return;
      }
      setSessions((prev) => [
        ...prev,
        {
          id: data.session.id,
          roadmapId: data.session.roadmapId,
          durationMinutes: data.session.durationMinutes,
          date: data.session.startedAt,
          notes: data.session.notes ?? "",
        },
      ]);
      setLogNotes("");
      notify({
        kind: "info",
        title: `Logged ${logMinutes}m actual study time`,
        subtitle: "Quest progress and consistency stats updated.",
      });
      router.refresh();
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">Telemetry & Consistency</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Statistics</h1>
          <p className="mt-1 text-sm text-[#8a94a3]">
            Actual logged study time is tracked separately from estimated roadmap durations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Select
            value={roadmapFilter}
            onChange={(e) => setRoadmapFilter(e.target.value)}
            className="w-44"
          >
            <option value="ALL">All Roadmaps</option>
            {roadmaps.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </Select>
          <Select
            value={String(rangeDays)}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            className="w-32"
          >
            <option value="7">Last 7d</option>
            <option value="30">Last 30d</option>
            <option value="90">Last 90d</option>
            <option value="365">Last 1y</option>
          </Select>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs text-[#7c8796]">
            <span>Actual Study Time</span>
            <Clock className="h-4 w-4 text-lime" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            {formatMinutes(totalActualMins)}
          </p>
          <p className="mt-1 text-[11px] text-[#7c8796]">
            {formatMinutes(weekMins)} 7d · {formatMinutes(monthMins)} 30d · {formatMinutes(rangeActualMins)} filter
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs text-[#7c8796]">
            <span>Estimated Total</span>
            <Target className="h-4 w-4 text-[#91a5ff]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">{totalEstHours}h</p>
          <p className="mt-1 text-[11px] text-[#7c8796]">
            {completedTopics}/{totalTopics} topics completed
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs text-[#7c8796]">
            <span>Streak</span>
            <Flame className="h-4 w-4 text-[#f4aa72]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">{streak}d</p>
          <p className="mt-1 text-[11px] text-[#7c8796]">Longest: {longestStreak}d</p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs text-[#7c8796]">
            <span>Projects Shipped</span>
            <Trophy className="h-4 w-4 text-[#b49aff]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">{projectsDone}</p>
          <p className="mt-1 text-[11px] text-[#7c8796]">
            {attempts.filter((a) => a.passed).length} assessments passed
          </p>
        </div>
      </div>

      {/* Study Session Logger */}
      <form onSubmit={logStudySession} className="card-surface p-5 flex flex-col md:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <label className="mb-1 block text-xs text-[#9aa5b5]">Log Actual Study Session — Roadmap</label>
          <Select value={logRoadmapId} onChange={(e) => setLogRoadmapId(e.target.value)}>
            {roadmaps.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full md:w-28">
          <label className="mb-1 block text-xs text-[#9aa5b5]">Minutes</label>
          <Input
            type="number"
            min={1}
            max={600}
            value={logMinutes}
            onChange={(e) => setLogMinutes(Number(e.target.value))}
          />
        </div>
        <div className="flex-1 w-full">
          <label className="mb-1 block text-xs text-[#9aa5b5]">Focus Note (optional)</label>
          <Input
            placeholder="e.g. Practiced sliding window in C++"
            value={logNotes}
            onChange={(e) => setLogNotes(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={logging} className="w-full md:w-auto shrink-0">
          <Plus className="h-4 w-4" /> Log Time
        </Button>
      </form>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-surface p-5">
          <div className="eyebrow mb-3">XP Earned Over Time</div>
          <div className="h-64">
            {xpSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#7c8796]">
                Complete activities to populate your XP trend chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={xpSeries}>
                  <defs>
                    <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c6f36b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#c6f36b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e2530" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#7c8796" fontSize={11} />
                  <YAxis stroke="#7c8796" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f131b",
                      border: "1px solid #2d3645",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    name="Cumulative XP"
                    stroke="#c6f36b"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#xpFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="eyebrow mb-3">Recorded Study Minutes</div>
          <div className="h-64">
            {studySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#7c8796]">
                Log a study session above to track your daily consistency.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={studySeries}>
                  <CartesianGrid stroke="#1e2530" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#7c8796" fontSize={11} />
                  <YAxis stroke="#7c8796" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f131b",
                      border: "1px solid #2d3645",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="minutes" name="Minutes" fill="#91a5ff" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Roadmap Completion Chart */}
      <div className="card-surface p-5">
        <div className="eyebrow mb-3">Roadmap Completion (%)</div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={roadmaps} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="#1e2530" strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} stroke="#7c8796" fontSize={11} />
              <YAxis type="category" dataKey="short" stroke="#9aa5b5" fontSize={11} width={65} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f131b",
                  border: "1px solid #2d3645",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="percent" name="Completion %" fill="#c6f36b" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {filteredAttempts.length > 0 && (
        <div className="card-surface p-5">
          <div className="eyebrow mb-3">Assessment Score Trend</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredAttempts.map((a, i) => ({ label: `#${i + 1}`, score: a.score, title: a.title }))}>
                <CartesianGrid stroke="#1e2530" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#7c8796" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#7c8796" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f131b",
                    border: "1px solid #2d3645",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="score" name="Score %" fill="#f4aa72" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
