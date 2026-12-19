import type { Prisma, QuestActionType, XPSourceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getLocalDayNumber, getPeriodKey } from "@/lib/utils";

export const XP_REWARDS = {
  LESSON_COMPLETION: 20,
  PRACTICAL_EXERCISE: 40,
  ASSESSMENT_PASS: 75,
  WEEKLY_CHALLENGE: 100,
  MINI_PROJECT: 200,
  MAJOR_PROJECT: 500,
  REVISION_SESSION: 15,
} as const;

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return 100 * (level - 1) * level;
}

export function levelFromXp(totalXp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= totalXp) {
    level++;
    if (level >= 100) break;
  }
  return level;
}

export function rankFromLevel(level: number): string {
  if (level >= 25) return "Grandmaster";
  if (level >= 20) return "Senior AI Architect";
  if (level >= 15) return "AI Specialist";
  if (level >= 11) return "ML Practitioner";
  if (level >= 8) return "Engineer";
  if (level >= 5) return "Builder";
  if (level >= 3) return "Apprentice";
  return "Novice";
}

export function getLevelProgress(totalXp: number) {
  const level = levelFromXp(totalXp);
  const currentThreshold = xpForLevel(level);
  const nextThreshold = xpForLevel(level + 1);
  const xpIntoLevel = Math.max(0, totalXp - currentThreshold);
  const xpNeeded = Math.max(1, nextThreshold - currentThreshold);
  const percent = Math.min(100, Math.round((xpIntoLevel / xpNeeded) * 100));
  return {
    level,
    rank: rankFromLevel(level),
    currentThreshold,
    nextThreshold,
    xpIntoLevel,
    xpNeeded,
    xpToNext: Math.max(0, nextThreshold - totalXp),
    percent,
  };
}

/**
 * Pure timezone-aware streak calculator with optional automatic streak freeze recovery
 * (saves a streak if exactly 1 day was missed and freeze is available).
 */
export function computeNextStreak(params: {
  currentStreak: number;
  lastActiveDate: Date | null;
  now: Date;
  timeZone: string;
  streakFreezeCount: number;
}): { streak: number; usedFreeze: boolean } {
  const { currentStreak, lastActiveDate, now, timeZone, streakFreezeCount } = params;
  if (!lastActiveDate) return { streak: 1, usedFreeze: false };

  const todayNum = getLocalDayNumber(now, timeZone);
  const lastNum = getLocalDayNumber(lastActiveDate, timeZone);
  const diffDays = todayNum - lastNum;

  if (diffDays <= 0) {
    return { streak: Math.max(1, currentStreak), usedFreeze: false };
  }
  if (diffDays === 1) {
    return { streak: currentStreak + 1, usedFreeze: false };
  }
  if (diffDays === 2 && streakFreezeCount > 0 && currentStreak > 0) {
    return { streak: currentStreak + 1, usedFreeze: true };
  }
  return { streak: 1, usedFreeze: false };
}

export interface AwardXpInput {
  userId: string;
  amount: number;
  sourceType: XPSourceType;
  sourceId?: string;
  roadmapId?: string | null;
  description: string;
  idempotencyKey: string;
}

export interface AwardXpResult {
  awarded: boolean;
  amount: number;
  newTotalXp: number;
  newLevel: number;
  leveledUp: boolean;
  newRank: string;
  newStreak: number;
  usedStreakFreeze: boolean;
}

export async function awardXpInTx(
  tx: Prisma.TransactionClient,
  input: AwardXpInput
): Promise<AwardXpResult> {
  if (input.amount <= 0) {
    throw new Error("XP amount must be positive");
  }

  let profile = await tx.profile.findUnique({ where: { userId: input.userId } });
  if (!profile) {
    profile = await tx.profile.create({
      data: { userId: input.userId },
    });
  }

  const existing = await tx.xPTransaction.findUnique({
    where: {
      userId_idempotencyKey: {
        userId: input.userId,
        idempotencyKey: input.idempotencyKey,
      },
    },
  });

  if (existing) {
    return {
      awarded: false,
      amount: 0,
      newTotalXp: profile.totalXp,
      newLevel: profile.level,
      leveledUp: false,
      newRank: profile.rank,
      newStreak: profile.streak,
      usedStreakFreeze: false,
    };
  }

  await tx.xPTransaction.create({
    data: {
      userId: input.userId,
      amount: input.amount,
      sourceType: input.sourceType,
      sourceId: input.sourceId ?? null,
      roadmapId: input.roadmapId ?? null,
      description: input.description,
      idempotencyKey: input.idempotencyKey,
    },
  });

  const now = new Date();
  const { streak: nextStreak, usedFreeze } = computeNextStreak({
    currentStreak: profile.streak,
    lastActiveDate: profile.lastActiveDate,
    now,
    timeZone: profile.timezone || "Asia/Kolkata",
    streakFreezeCount: profile.streakFreezeCount,
  });

  const newTotalXp = profile.totalXp + input.amount;
  const newLevel = levelFromXp(newTotalXp);
  const newRank = rankFromLevel(newLevel);
  const leveledUp = newLevel > profile.level;

  await tx.profile.update({
    where: { userId: input.userId },
    data: {
      totalXp: newTotalXp,
      level: newLevel,
      rank: newRank,
      streak: nextStreak,
      longestStreak: Math.max(profile.longestStreak, nextStreak),
      streakFreezeCount: usedFreeze
        ? Math.max(0, profile.streakFreezeCount - 1)
        : profile.streakFreezeCount,
      lastStreakFreezeAt: usedFreeze ? now : profile.lastStreakFreezeAt,
      lastActiveDate: now,
    },
  });

  return {
    awarded: true,
    amount: input.amount,
    newTotalXp,
    newLevel,
    leveledUp,
    newRank,
    newStreak: nextStreak,
    usedStreakFreeze: usedFreeze,
  };
}

export async function awardXpOnce(input: AwardXpInput): Promise<AwardXpResult> {
  return prisma.$transaction((tx) => awardXpInTx(tx, input));
}

export async function evaluateAndUnlockAchievements(userId: string) {
  const [
    achievements,
    unlockedRows,
    profile,
    completedProgress,
    assessmentsPassed,
    resourcesDone,
    projectsDone,
    studyAgg,
    pythonTotal,
  ] = await Promise.all([
    prisma.achievement.findMany(),
    prisma.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
    prisma.profile.findUnique({ where: { userId } }),
    prisma.topicProgress.findMany({
      where: { userId, status: "COMPLETED" },
      select: {
        topic: {
          select: { module: { select: { roadmap: { select: { slug: true } } } } },
        },
      },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId, passed: true },
      distinct: ["assessmentId"],
      select: { assessmentId: true },
    }),
    prisma.resourceProgress.count({ where: { userId, completed: true } }),
    prisma.project.count({ where: { userId, isTemplate: false, status: "COMPLETED" } }),
    prisma.studySession.aggregate({
      where: { userId },
      _sum: { durationMinutes: true },
    }),
    prisma.topic.count({
      where: { module: { roadmap: { slug: "python-programming" } } },
    }),
  ]);

  const countBySlug = new Map<string, number>();
  for (const row of completedProgress) {
    const slug = row.topic.module.roadmap.slug;
    countBySlug.set(slug, (countBySlug.get(slug) ?? 0) + 1);
  }

  const aiSlugs = ["machine-learning", "deep-learning", "generative-ai", "ai-agents"];
  const aiCompleted = aiSlugs.reduce((s, k) => s + (countBySlug.get(k) ?? 0), 0);
  const fullstackSlugs = ["production-ai-engineering", "flutter-development", "cloud-and-devops"];
  const fullstackCompleted = fullstackSlugs.reduce((s, k) => s + (countBySlug.get(k) ?? 0), 0);

  const unlockedSet = new Set(unlockedRows.map((u) => u.achievementId));
  const totalStudyMinutes = studyAgg._sum.durationMinutes ?? 0;
  const totalXp = profile?.totalXp ?? 0;
  const streak = profile?.longestStreak ?? profile?.streak ?? 0;

  const metricMap: Record<string, number> = {
    TOPICS_COMPLETED: completedProgress.length,
    ASSESSMENTS_PASSED: assessmentsPassed.length,
    RESOURCES_COMPLETED: resourcesDone,
    PROJECTS_COMPLETED: projectsDone,
    STUDY_MINUTES: totalStudyMinutes,
    TOTAL_XP: totalXp,
    STREAK_DAYS: streak,
    PYTHON_TOPICS: countBySlug.get("python-programming") ?? 0,
    PYTHON_ROADMAP_COMPLETE:
      pythonTotal > 0 && (countBySlug.get("python-programming") ?? 0) >= pythonTotal ? 1 : 0,
    DSA_TOPICS: countBySlug.get("data-structures-algorithms") ?? 0,
    AI_TOPICS: aiCompleted,
    FULLSTACK_TOPICS: fullstackCompleted,
  };

  const newlyUnlocked: { id: string; title: string; xpReward: number; rarity: string }[] = [];

  for (const ach of achievements) {
    if (unlockedSet.has(ach.id)) continue;
    const currentVal = metricMap[ach.criteriaType] ?? 0;
    if (currentVal >= ach.criteriaValue) {
      await prisma.$transaction(async (tx) => {
        const exists = await tx.userAchievement.findUnique({
          where: { userId_achievementId: { userId, achievementId: ach.id } },
        });
        if (exists) return;
        await tx.userAchievement.create({
          data: { userId, achievementId: ach.id },
        });
        if (ach.xpReward > 0) {
          await awardXpInTx(tx, {
            userId,
            amount: ach.xpReward,
            sourceType: "ACHIEVEMENT",
            sourceId: ach.id,
            description: `Achievement unlocked: ${ach.title}`,
            idempotencyKey: `achievement:${ach.id}:unlock`,
          });
        }
      });
      newlyUnlocked.push({
        id: ach.id,
        title: ach.title,
        xpReward: ach.xpReward,
        rarity: ach.rarity,
      });
    }
  }

  return newlyUnlocked;
}

export async function bumpQuestProgress(
  userId: string,
  actionType: QuestActionType,
  increment = 1,
  context?: { roadmapId?: string | null; topicId?: string | null }
) {
  const [quests, profile] = await Promise.all([
    prisma.quest.findMany({
      where: {
        isActive: true,
        actionType,
        OR: [{ userId: null }, { userId }],
      },
    }),
    prisma.profile.findUnique({ where: { userId }, select: { timezone: true } }),
  ]);

  const timeZone = profile?.timezone || "Asia/Kolkata";

  for (const quest of quests) {
    if (quest.roadmapId && context?.roadmapId && quest.roadmapId !== context.roadmapId) {
      continue;
    }
    if (quest.roadmapId && actionType === "STUDY_MINUTES" && !context?.roadmapId) {
      continue;
    }
    if (quest.topicId && context?.topicId && quest.topicId !== context.topicId) {
      continue;
    }

    const periodKey = getPeriodKey(quest.cadence, new Date(), timeZone);
    await prisma.$transaction(async (tx) => {
      const existing = await tx.questProgress.findUnique({
        where: { userId_questId_periodKey: { userId, questId: quest.id, periodKey } },
      });

      const currentCount = Math.min(quest.targetCount, (existing?.currentCount ?? 0) + increment);
      const completed = currentCount >= quest.targetCount;

      if (existing) {
        if (existing.completed && existing.xpAwarded) return;
        await tx.questProgress.update({
          where: { id: existing.id },
          data: {
            currentCount,
            completed,
            completedAt: completed ? new Date() : existing.completedAt,
            xpAwarded: completed ? true : existing.xpAwarded,
          },
        });
      } else {
        await tx.questProgress.create({
          data: {
            userId,
            questId: quest.id,
            periodKey,
            currentCount,
            completed,
            xpAwarded: completed,
            completedAt: completed ? new Date() : null,
          },
        });
      }

      if (completed && !existing?.xpAwarded) {
        const sourceType: XPSourceType =
          quest.cadence === "WEEKLY"
            ? "WEEKLY_CHALLENGE"
            : quest.cadence === "LONG_TERM"
              ? "LONG_TERM_QUEST"
              : "DAILY_QUEST";

        await awardXpInTx(tx, {
          userId,
          amount: quest.xpReward,
          sourceType,
          sourceId: quest.id,
          roadmapId: quest.roadmapId,
          description: `Quest completed: ${quest.title}`,
          idempotencyKey: `quest:${quest.id}:${periodKey}`,
        });
      }
    });
  }
}
