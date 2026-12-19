import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Flame,
  LockKeyhole,
  Plus,
  RotateCcw,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureUserProfile, ensureUserStarterProjects, requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { getLevelProgress } from "@/lib/engines/gamification";
import { formatRelativeDate, getPeriodKey } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/controls";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const profile = await ensureUserProfile(user.id, user.name ?? "Adventurer");
  await ensureUserStarterProjects(user.id);

  const dailyKey = getPeriodKey("DAILY");

  const [
    roadmaps,
    topicStates,
    dailyQuests,
    dailyProgress,
    completedQuestsCount,
    achievements,
    unlockedAchievements,
    recentXp,
    dueRevisions,
  ] = await Promise.all([
    prisma.roadmap.findMany({
      orderBy: { order: "asc" },
      include: {
        modules: { include: { topics: { select: { id: true } } } },
      },
    }),
    evaluateAllTopicStatesForUser(user.id),
    prisma.quest.findMany({
      where: { cadence: "DAILY", isActive: true, OR: [{ userId: null }, { userId: user.id }] },
      orderBy: { createdAt: "asc" },
      take: 4,
    }),
    prisma.questProgress.findMany({
      where: { userId: user.id, periodKey: dailyKey },
    }),
    prisma.questProgress.count({ where: { userId: user.id, completed: true } }),
    prisma.achievement.findMany({ orderBy: { criteriaValue: "asc" } }),
    prisma.userAchievement.findMany({
      where: { userId: user.id },
      select: { achievementId: true },
    }),
    prisma.xPTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.revisionSchedule.count({
      where: { userId: user.id, nextReviewAt: { lte: new Date() } },
    }),
  ]);

  const lvl = getLevelProgress(profile.totalXp);

  let totalTopics = 0;
  let completedTopics = 0;
  const roadmapCards = roadmaps.map((rm) => {
    const tIds = rm.modules.flatMap((m) => m.topics.map((t) => t.id));
    let done = 0;
    for (const id of tIds) {
      if (topicStates.get(id)?.status === "COMPLETED") done++;
    }
    totalTopics += tIds.length;
    completedTopics += done;
    return {
      ...rm,
      topicCount: tIds.length,
      doneCount: done,
      percent: tIds.length > 0 ? Math.round((done / tIds.length) * 100) : 0,
    };
  });

  const overallPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const unlockedSet = new Set(unlockedAchievements.map((u) => u.achievementId));
  const nextAchievement = achievements.find((a) => !unlockedSet.has(a.id)) ?? achievements[0];
  const dailyMap = new Map(dailyProgress.map((p) => [p.questId, p]));

  return (
    <div className="space-y-8">
      {/* Welcome Hero */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 eyebrow mb-2">
            <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_8px_#c6f36b]" />
            Career Goal · {profile.targetRole}
          </div>
          <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight text-white">
            Ready to level up, <span className="text-lime">{profile.username}</span>?
          </h1>
          <p className="mt-1.5 text-sm text-[#8a94a3] max-w-xl">
            {profile.careerGoal}. {completedTopics} of {totalTopics} campaign nodes mastered.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/roadmaps"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-lime px-4 text-sm font-semibold text-[#0f1308] shadow-glowLime hover:bg-[#d4f986] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Continue Campaign
          </Link>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Player Level</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime/10 text-lime">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-white">
              {String(lvl.level).padStart(2, "0")}
            </span>
            <Badge variant="lime">{lvl.rank}</Badge>
          </div>
          <ProgressBar value={lvl.percent} className="mt-3" height="h-1.5" />
          <p className="mt-2 text-[11px] text-[#7c8796] font-mono">
            {profile.totalXp.toLocaleString()} XP · {lvl.xpToNext.toLocaleString()} to Lv {lvl.level + 1}
          </p>
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Learning Streak</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f4aa72]/10 text-[#f4aa72]">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold text-white">
            {profile.streak}
            <span className="ml-1.5 text-sm font-sans font-normal text-[#7c8796]">days</span>
          </div>
          <p className="mt-4 text-[11px] text-[#7c8796]">
            {profile.streak > 0
              ? `Best streak: ${profile.longestStreak} days`
              : "Complete one topic or quest today to start!"}
          </p>
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Quests Complete</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#b49aff]/10 text-[#b49aff]">
              <Trophy className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold text-white">
            {completedQuestsCount}
          </div>
          <p className="mt-4 text-[11px] text-[#7c8796]">
            {unlockedAchievements.length} / {achievements.length} badges unlocked
          </p>
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Campaign Progress</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#91a5ff]/10 text-[#91a5ff]">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold text-white">
            {overallPercent}%
          </div>
          <ProgressBar value={overallPercent} color="#91a5ff" className="mt-3" height="h-1.5" />
          <p className="mt-2 text-[11px] text-[#7c8796] font-mono">
            {completedTopics} / {totalTopics} nodes completed
          </p>
        </div>
      </section>

      {/* Roadmaps Row */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="eyebrow">Choose Your Path</div>
            <h2 className="mt-1 text-xl font-bold text-white">
              Your roadmaps <span className="text-sm font-normal text-[#7c8796]">· {roadmapCards.length} campaigns</span>
            </h2>
          </div>
          <Link
            href="/roadmaps"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#b5c0cf] hover:text-lime transition-colors"
          >
            View all roadmaps <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {roadmapCards.slice(0, 3).map((rm) => (
            <Link
              key={rm.id}
              href={`/roadmaps/${rm.slug}`}
              className="group card-surface p-4 hover:border-lineStrong hover:bg-panelHover transition-all flex flex-col"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-lg font-semibold"
                  style={{ color: rm.accentColor, backgroundColor: `${rm.accentColor}1a` }}
                >
                  {rm.icon}
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7c8796]">
                  {rm.category}
                </span>
                <span className="ml-auto font-mono text-[10px] text-[#5e6a7a]">
                  {rm.code}
                </span>
              </div>
              <h3 className="mt-3.5 text-[15px] font-semibold text-white group-hover:text-lime transition-colors">
                {rm.title}
              </h3>
              <p className="mt-1 text-xs text-[#7c8796]">
                {rm.topicCount} topics · {rm.difficulty.charAt(0) + rm.difficulty.slice(1).toLowerCase()}
              </p>
              <div className="mt-auto pt-4">
                <ProgressBar value={rm.percent} color={rm.accentColor} />
                <div className="mt-2 flex justify-between font-mono text-[11px] text-[#7c8796]">
                  <span>{rm.percent}% complete</span>
                  <span>
                    {rm.doneCount} / {rm.topicCount}
                  </span>
                </div>
              </div>
            </Link>
          ))}

          <Link
            href="/roadmaps"
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-lineStrong p-6 text-center hover:border-lime/50 hover:bg-[#11161f] transition-all min-h-[172px]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-lineStrong text-[#b7c2d0]">
              <Plus className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-medium text-white">Explore all campaigns</p>
            <p className="mt-1 text-xs text-[#7c8796]">
              {Math.max(0, roadmapCards.length - 3)} more paths to master
            </p>
          </Link>
        </div>
      </section>

      {/* Bottom Split: Daily Quests + Milestone & Revision */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="eyebrow">Today&apos;s Objective</div>
              <h2 className="mt-1 text-lg font-bold text-white">Daily quests</h2>
            </div>
            <Link href="/quests" className="text-xs font-medium text-lime hover:underline">
              Open quest board
            </Link>
          </div>

          <div className="space-y-2.5">
            {dailyQuests.length === 0 ? (
              <div className="rounded-lg border border-line bg-[#0b0e14] p-4 text-sm text-[#8a94a3]">
                No daily quests yet. Head to Quests to create a custom objective.
              </div>
            ) : (
              dailyQuests.map((q) => {
                const prog = dailyMap.get(q.id);
                const cur = prog?.currentCount ?? 0;
                const done = prog?.completed ?? false;
                return (
                  <Link
                    key={q.id}
                    href="/quests"
                    className="flex items-center justify-between gap-3 rounded-lg border border-line bg-[#0b0e14] px-3.5 py-3 hover:border-lineStrong transition-colors"
                  >
                    <div className="min-w-0">
                      <p className={`text-sm font-medium truncate ${done ? "text-lime line-through opacity-80" : "text-white"}`}>
                        {q.title}
                      </p>
                      <p className="text-xs text-[#7c8796] mt-0.5">
                        {cur} / {q.targetCount} · {q.category}
                      </p>
                    </div>
                    <Badge variant={done ? "lime" : "default"}>
                      {done ? "Done" : `+${q.xpReward} XP`}
                    </Badge>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
          {nextAchievement && (
            <div className="card-surface p-5">
              <div className="eyebrow">Your Next Milestone</div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime/10 text-lime">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">
                    {nextAchievement.title}
                  </h3>
                  <p className="text-xs text-[#7c8796] truncate">{nextAchievement.description}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-[#8a94a3]">
                <span className="inline-flex items-center gap-1.5">
                  <LockKeyhole className="h-3.5 w-3.5" /> {nextAchievement.rarity}
                </span>
                <span className="font-mono font-semibold text-lime">
                  +{nextAchievement.xpReward} XP
                </span>
              </div>
            </div>
          )}

          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="eyebrow">Recent XP Ledger</span>
              <Link href="/achievements" className="text-[11px] text-[#9aa5b5] hover:text-lime inline-flex items-center gap-1">
                History <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {recentXp.length === 0 ? (
              <p className="text-xs text-[#7c8796]">
                Complete a topic, quest, or assessment to record your first XP transaction.
              </p>
            ) : (
              <ul className="space-y-2">
                {recentXp.map((tx) => (
                  <li key={tx.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-[#c6d0dd]">{tx.description}</span>
                    <span className="shrink-0 font-mono text-lime">+{tx.amount} XP</span>
                    <span className="shrink-0 text-[10px] text-[#667282]">
                      {formatRelativeDate(tx.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {dueRevisions > 0 && (
              <Link
                href="/revision"
                className="mt-3 flex items-center justify-between rounded-lg border border-[#91a5ff]/30 bg-[#91a5ff]/10 px-3 py-2 text-xs text-[#b7c4ff] hover:bg-[#91a5ff]/15"
              >
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" /> {dueRevisions} topic{dueRevisions > 1 ? "s" : ""} due for review
                </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
