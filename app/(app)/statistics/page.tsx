import { prisma } from "@/lib/prisma";
import { ensureUserProfile, requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { AnalyticsDashboard } from "@/components/statistics/analytics-dashboard";

export const dynamic = "force-dynamic";

export default async function StatisticsPage() {
  const user = await requireUser();
  const [profile, roadmaps, topicStates, xpRows, sessions, attempts, projectsDone] =
    await Promise.all([
      ensureUserProfile(user.id, user.name ?? "Adventurer"),
      prisma.roadmap.findMany({
        orderBy: { order: "asc" },
        include: {
          modules: {
            include: { topics: { select: { id: true, estimatedMinutes: true } } },
          },
        },
      }),
      evaluateAllTopicStatesForUser(user.id),
      prisma.xPTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
        select: { amount: true, createdAt: true, sourceType: true, roadmapId: true },
      }),
      prisma.studySession.findMany({
        where: { userId: user.id },
        orderBy: { startedAt: "asc" },
        select: {
          id: true,
          roadmapId: true,
          durationMinutes: true,
          startedAt: true,
          notes: true,
        },
      }),
      prisma.assessmentAttempt.findMany({
        where: { userId: user.id },
        orderBy: { submittedAt: "asc" },
        select: {
          id: true,
          scorePercent: true,
          passed: true,
          submittedAt: true,
          assessment: {
            select: {
              title: true,
              topic: { select: { module: { select: { roadmapId: true } } } },
            },
          },
        },
      }),
      prisma.project.count({ where: { userId: user.id, isTemplate: false, status: "COMPLETED" } }),
    ]);

  const roadmapStats = roadmaps.map((rm) => {
    const topics = rm.modules.flatMap((m) => m.topics);
    const done = topics.filter((t) => topicStates.get(t.id)?.status === "COMPLETED").length;
    const estMinutes = topics.reduce((s, t) => s + t.estimatedMinutes, 0);
    const actualMinutes = sessions
      .filter((s) => s.roadmapId === rm.id)
      .reduce((s, x) => s + x.durationMinutes, 0);
    return {
      id: rm.id,
      title: rm.title,
      short: `Track ${rm.code}`,
      color: rm.accentColor,
      completed: done,
      total: topics.length,
      percent: topics.length > 0 ? Math.round((done / topics.length) * 100) : 0,
      estimatedHours: Math.round(estMinutes / 60),
      actualHours: Number((actualMinutes / 60).toFixed(1)),
    };
  });

  return (
    <AnalyticsDashboard
      streak={profile.streak}
      longestStreak={profile.longestStreak}
      projectsDone={projectsDone}
      roadmaps={roadmapStats}
      xpHistory={xpRows.map((x) => ({
        amount: x.amount,
        date: x.createdAt.toISOString(),
        sourceType: x.sourceType,
        roadmapId: x.roadmapId,
      }))}
      studySessions={sessions.map((s) => ({
        id: s.id,
        roadmapId: s.roadmapId,
        durationMinutes: s.durationMinutes,
        date: s.startedAt.toISOString(),
        notes: s.notes ?? "",
      }))}
      attempts={attempts.map((a) => ({
        id: a.id,
        title: a.assessment.title,
        roadmapId: a.assessment.topic?.module.roadmapId ?? null,
        score: a.scorePercent,
        passed: a.passed,
        date: a.submittedAt?.toISOString() ?? new Date().toISOString(),
      }))}
    />
  );
}
