import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  Compass,
  Flame,
  Gamepad2,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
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
  const weeklyKey = getPeriodKey("WEEKLY");

  const [
    roadmaps,
    topicStates,
    quests,
    questProgressRows,
    assessments,
    passedAttempts,
    recentUnlocked,
    totalAchievements,
    completedProjects,
    dueRevisions,
  ] = await Promise.all([
    prisma.roadmap.findMany({
      orderBy: { order: "asc" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: {
            topics: {
              orderBy: { order: "asc" },
              select: { id: true, slug: true, title: true, estimatedMinutes: true, xpReward: true },
            },
          },
        },
      },
    }),
    evaluateAllTopicStatesForUser(user.id),
    prisma.quest.findMany({
      where: {
        cadence: { in: ["DAILY", "WEEKLY"] },
        isActive: true,
        OR: [{ userId: null }, { userId: user.id }],
      },
      orderBy: [{ cadence: "asc" }, { createdAt: "asc" }],
    }),
    prisma.questProgress.findMany({
      where: { userId: user.id, periodKey: { in: [dailyKey, weeklyKey] } },
    }),
    prisma.assessment.findMany({
      where: { isPublished: true },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            module: { select: { roadmap: { select: { title: true, accentColor: true } } } },
          },
        },
        _count: { select: { questions: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId: user.id, passed: true },
      distinct: ["assessmentId"],
      select: { assessmentId: true },
    }),
    prisma.userAchievement.findMany({
      where: { userId: user.id },
      include: { achievement: true },
      orderBy: { unlockedAt: "desc" },
      take: 4,
    }),
    prisma.achievement.count(),
    prisma.project.count({ where: { userId: user.id, isTemplate: false, status: "COMPLETED" } }),
    prisma.revisionSchedule.count({
      where: { userId: user.id, nextReviewAt: { lte: new Date() } },
    }),
  ]);

  const lvl = getLevelProgress(profile.totalXp);

  // Pick the smart next learning node for "Continue Learning"
  let totalTopics = 0;
  let completedTopics = 0;
  let continueTarget: {
    title: string;
    roadmapTitle: string;
    href: string;
    status: string;
    xpReward: number;
    accentColor: string;
  } | null = null;

  const roadmapCards = roadmaps.map((rm) => {
    const topics = rm.modules.flatMap((m) => m.topics);
    let done = 0;
    for (const t of topics) {
      const st = topicStates.get(t.id)?.status ?? "AVAILABLE";
      if (st === "COMPLETED") {
        done++;
      } else if (!continueTarget && (st === "IN_PROGRESS" || st === "ASSESSMENT_PENDING")) {
        continueTarget = {
          title: t.title,
          roadmapTitle: rm.title,
          href: `/roadmaps/${rm.slug}?topic=${t.slug}`,
          status: st,
          xpReward: t.xpReward,
          accentColor: rm.accentColor,
        };
      }
    }
    totalTopics += topics.length;
    completedTopics += done;
    return {
      ...rm,
      topicCount: topics.length,
      doneCount: done,
      percent: topics.length > 0 ? Math.round((done / topics.length) * 100) : 0,
    };
  });

  if (!continueTarget) {
    for (const rm of roadmaps) {
      const topics = rm.modules.flatMap((m) => m.topics);
      const next = topics.find((t) => topicStates.get(t.id)?.status === "AVAILABLE");
      if (next) {
        continueTarget = {
          title: next.title,
          roadmapTitle: rm.title,
          href: `/roadmaps/${rm.slug}?topic=${next.slug}`,
          status: "AVAILABLE",
          xpReward: next.xpReward,
          accentColor: rm.accentColor,
        };
        break;
      }
    }
  }

  const overallPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const qpMap = new Map(questProgressRows.map((p) => [`${p.questId}::${p.periodKey}`, p]));
  const dailyQuests = quests.filter((q) => q.cadence === "DAILY").slice(0, 4);
  const weeklyQuests = quests.filter((q) => q.cadence === "WEEKLY").slice(0, 4);

  const passedSet = new Set(passedAttempts.map((a) => a.assessmentId));
  const upcomingAssessments = assessments
    .filter((a) => !passedSet.has(a.id) && (!a.topicId || topicStates.get(a.topicId)?.status !== "LOCKED"))
    .slice(0, 3);

  const initial = (profile.username?.[0] ?? "A").toUpperCase();

  return (
    <div className="space-y-7">
      {/* Character Profile Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#3d4c91] bg-gradient-to-br from-[#1d2552] via-[#172042] to-[#132b3b] p-6 sm:p-8 shadow-xl">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#29b6f6]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#9be931]/15 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative shrink-0">
              <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl border-[3px] border-[#9be931] bg-gradient-to-br from-[#2d4f1e] to-[#162912] text-3xl sm:text-4xl font-extrabold text-[#c7ff6b] shadow-lg overflow-hidden">
                {profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatarUrl} alt={profile.username} className="h-full w-full object-cover" />
                ) : (
                  initial
                )}
              </div>
              <div className="absolute -bottom-2 -right-2 flex items-center gap-1 rounded-full border-2 border-[#172042] bg-[#ffc800] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#2b1f00]">
                Lv {lvl.level}
              </div>
            </div>

            <div className="space-y-2 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="lime">
                  <Sparkles className="h-3 w-3" /> {lvl.rank}
                </Badge>
                <Badge variant="orange">
                  <Flame className="h-3 w-3" /> {profile.streak} day streak
                </Badge>
                <Badge variant="blue">{profile.targetRole}</Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Welcome back, <span className="text-[#c7ff6b]">{profile.username}</span>!
              </h1>
              <p className="text-sm text-[#c4cff5]">
                {completedTopics} of {totalTopics} skills conquered ({overallPercent}% campaign complete)
              </p>
              <div className="pt-1 max-w-md">
                <ProgressBar value={lvl.percent} color="#9be931" height="h-3" />
                <div className="mt-1.5 flex justify-between font-mono text-[11px] font-bold text-[#a9b6e6]">
                  <span>{profile.totalXp.toLocaleString()} XP total</span>
                  <span>{lvl.xpToNext.toLocaleString()} XP to Level {lvl.level + 1}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <Link
              href={continueTarget?.href ?? "/roadmaps"}
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-[#b4f64c] to-[#63d40b] px-6 text-sm font-extrabold text-[#102100] border-b-4 border-b-[#3c8d00] shadow-[0_12px_28px_-10px_rgba(99,212,11,0.75)] hover:brightness-105 active:border-b-0 active:translate-y-0.5 transition-all"
            >
              <Play className="h-4 w-4 fill-current" />
              Continue Learning
            </Link>
            {continueTarget && (
              <p className="text-xs font-medium text-[#b8c4f0] text-center lg:text-right">
                Next: <strong className="text-white">{continueTarget.title}</strong> (+{continueTarget.xpReward} XP)
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Playful Adventure Stats Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-tactile p-4 sm:p-5 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#9be931]/15 text-[#9be931]">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <p className="eyebrow">Level & XP</p>
            <p className="font-mono text-2xl font-extrabold text-white">Lv {lvl.level}</p>
            <p className="text-xs text-[#9aa5cb]">{profile.totalXp.toLocaleString()} XP</p>
          </div>
        </div>

        <div className="card-tactile p-4 sm:p-5 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ff9600]/15 text-[#ff9600]">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <p className="eyebrow">Daily Streak</p>
            <p className="font-mono text-2xl font-extrabold text-white">{profile.streak}d</p>
            <p className="text-xs text-[#9aa5cb]">Best: {profile.longestStreak} days</p>
          </div>
        </div>

        <div className="card-tactile p-4 sm:p-5 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#29b6f6]/15 text-[#29b6f6]">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <p className="eyebrow">Skills Done</p>
            <p className="font-mono text-2xl font-extrabold text-white">
              {completedTopics}
              <span className="text-sm font-medium text-[#7f8dbe]">/{totalTopics}</span>
            </p>
            <p className="text-xs text-[#9aa5cb]">{overallPercent}% complete</p>
          </div>
        </div>

        <div className="card-tactile p-4 sm:p-5 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#c084fc]/15 text-[#c084fc]">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div>
            <p className="eyebrow">Projects</p>
            <p className="font-mono text-2xl font-extrabold text-white">{completedProjects}</p>
            <p className="text-xs text-[#9aa5cb]">{recentUnlocked.length}/{totalAchievements} badges</p>
          </div>
        </div>
      </section>

      {/* Active Learning Roadmaps */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="eyebrow">Explore Worlds</div>
            <h2 className="mt-0.5 text-xl font-extrabold text-white flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#29b6f6]" /> Active Learning Roadmaps
            </h2>
          </div>
          <Link
            href="/roadmaps"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#75d4ff] hover:text-white transition-colors"
          >
            All {roadmapCards.length} worlds <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {roadmapCards.slice(0, 4).map((rm) => (
            <Link
              key={rm.id}
              href={`/roadmaps/${rm.slug}`}
              className="group card-tactile p-5 hover:border-[#4b5ca8] hover:bg-panelHover transition-all flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl text-xl font-extrabold transition-transform group-hover:scale-110"
                  style={{ color: rm.accentColor, backgroundColor: `${rm.accentColor}22` }}
                >
                  {rm.icon}
                </div>
                <Badge>{rm.category}</Badge>
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white group-hover:text-[#c7ff6b] transition-colors">
                  {rm.title}
                </h3>
                <p className="text-xs text-[#9aa5cb] mt-0.5">
                  {rm.doneCount} / {rm.topicCount} skills mastered
                </p>
              </div>
              <div className="mt-auto">
                <ProgressBar value={rm.percent} color={rm.accentColor} height="h-2" />
                <div className="mt-2 flex items-center justify-between text-xs font-bold">
                  <span className="font-mono" style={{ color: rm.accentColor }}>
                    {rm.percent}%
                  </span>
                  <span className="text-[#c4cff5] group-hover:text-white">Enter →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Daily Quests + Weekly Challenges */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-tactile p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-[#ffc166]">Daily Missions</div>
              <h2 className="mt-0.5 text-lg font-extrabold text-white flex items-center gap-2">
                <Swords className="h-5 w-5 text-[#ff9600]" /> Daily Quests
              </h2>
            </div>
            <Link href="/quests" className="text-xs font-bold text-[#ffc166] hover:underline">
              Quest Board →
            </Link>
          </div>
          <div className="space-y-2.5">
            {dailyQuests.map((q) => {
              const prog = qpMap.get(`${q.id}::${dailyKey}`);
              const cur = prog?.currentCount ?? 0;
              const done = prog?.completed ?? false;
              const pct = Math.min(100, Math.round((cur / Math.max(1, q.targetCount)) * 100));
              return (
                <Link
                  key={q.id}
                  href="/quests"
                  className="block rounded-xl border border-line bg-[#12162b] p-3.5 hover:border-[#ff9600]/45 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-sm font-bold truncate ${done ? "text-emerald-300 line-through" : "text-white"}`}>
                      {q.title}
                    </span>
                    <Badge variant={done ? "emerald" : "orange"}>
                      {done ? "Cleared" : `+${q.xpReward} XP`}
                    </Badge>
                  </div>
                  <ProgressBar value={pct} color={done ? "#34d399" : "#ff9600"} height="h-1.5" />
                  <p className="mt-1.5 text-[11px] font-mono text-[#9aa5cb]">
                    {cur} / {q.targetCount} complete
                  </p>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="card-tactile p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-[#75d4ff]">Boss Objectives</div>
              <h2 className="mt-0.5 text-lg font-extrabold text-white flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#29b6f6]" /> Weekly Challenges
              </h2>
            </div>
            <Link href="/quests" className="text-xs font-bold text-[#75d4ff] hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-2.5">
            {weeklyQuests.map((q) => {
              const prog = qpMap.get(`${q.id}::${weeklyKey}`);
              const cur = prog?.currentCount ?? 0;
              const done = prog?.completed ?? false;
              const pct = Math.min(100, Math.round((cur / Math.max(1, q.targetCount)) * 100));
              return (
                <Link
                  key={q.id}
                  href="/quests"
                  className="block rounded-xl border border-line bg-[#12162b] p-3.5 hover:border-[#29b6f6]/45 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-sm font-bold truncate ${done ? "text-emerald-300 line-through" : "text-white"}`}>
                      {q.title}
                    </span>
                    <Badge variant={done ? "emerald" : "blue"}>
                      {done ? "Cleared" : `+${q.xpReward} XP`}
                    </Badge>
                  </div>
                  <ProgressBar value={pct} color={done ? "#34d399" : "#29b6f6"} height="h-1.5" />
                  <p className="mt-1.5 text-[11px] font-mono text-[#9aa5cb]">
                    {cur} / {q.targetCount} complete
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Upcoming Assessments + Recent Achievements */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-tactile p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-[#ffe169]">Ready to Conquer</div>
              <h2 className="mt-0.5 text-lg font-extrabold text-white flex items-center gap-2">
                <CircleHelp className="h-5 w-5 text-[#ffc800]" /> Upcoming Assessments
              </h2>
            </div>
            <Link href="/assessments" className="text-xs font-bold text-[#ffe169] hover:underline">
              All Trials →
            </Link>
          </div>
          {upcomingAssessments.length === 0 ? (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              All unlocked assessments conquered! Unlock more roadmap nodes for new trials.
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingAssessments.map((a) => (
                <Link
                  key={a.id}
                  href={`/assessments/${a.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-[#12162b] p-3.5 hover:border-[#ffc800]/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{a.title}</p>
                    <p className="text-xs text-[#9aa5cb] mt-0.5">
                      {a._count.questions} Qs · {a.timeLimitMinutes}m · Pass {a.passPercent}%
                    </p>
                  </div>
                  <Badge variant="amber">+{a.xpReward} XP</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card-tactile p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-[#dcb8ff]">Trophy Feed</div>
              <h2 className="mt-0.5 text-lg font-extrabold text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#c084fc]" /> Recent Achievements
              </h2>
            </div>
            <Link href="/achievements" className="text-xs font-bold text-[#dcb8ff] hover:underline">
              Cabinet →
            </Link>
          </div>
          {recentUnlocked.length === 0 ? (
            <div className="rounded-xl border border-line bg-[#12162b] p-4 text-sm text-[#a6b2db]">
              Complete your first skill node to unlock <strong className="text-white">First Steps (+50 XP)</strong>!
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentUnlocked.map((ua) => (
                <div
                  key={ua.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#c084fc]/30 bg-[#1f1938] p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#c084fc]/20 text-[#dcb8ff]">
                      <Trophy className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{ua.achievement.title}</p>
                      <p className="text-xs text-[#a9b4da]">{formatRelativeDate(ua.unlockedAt)}</p>
                    </div>
                  </div>
                  <Badge variant="violet">+{ua.achievement.xpReward} XP</Badge>
                </div>
              ))}
            </div>
          )}

          <Link
            href="/revision"
            className="flex items-center justify-between rounded-xl border border-[#29b6f6]/35 bg-[#122238] px-4 py-3 text-xs font-bold text-[#8fdcff] hover:border-[#29b6f6]/60 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw className="h-4 w-4" />
              {dueRevisions > 0
                ? `${dueRevisions} topic${dueRevisions > 1 ? "s" : ""} ready for spaced-repetition review`
                : "Open Notes & Revision Queue"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
