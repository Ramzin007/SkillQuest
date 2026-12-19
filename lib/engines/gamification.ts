import type { Prisma, QuestActionType, XPSourceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPeriodKey } from "@/lib/utils";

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

function isSameUtcDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

function isYesterdayUtc(candidate: Date, today: Date): boolean {
  const prev = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 1)
  );
  return isSameUtcDay(candidate, prev);
}

export interface AwardXpInput {
  userId: string;
  amount: number;
  sourceType: XPSourceType;
  sourceId?: string;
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
}

/**
 * Atomically awards XP strictly once per (userId, idempotencyKey) inside a Prisma transaction.
 * Never trusts client-provided XP amounts.
 */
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
    };
  }

  await tx.xPTransaction.create({
    data: {
      userId: input.userId,
      amount: input.amount,
      sourceType: input.sourceType,
      sourceId: input.sourceId ?? null,
      description: input.description,
      idempotencyKey: input.idempotencyKey,
    },
  });

  const now = new Date();
  let nextStreak = profile.streak;
  if (!profile.lastActiveDate) {
    nextStreak = 1;
  } else if (isSameUtcDay(profile.lastActiveDate, now)) {
    nextStreak = Math.max(1, profile.streak);
  } else if (isYesterdayUtc(profile.lastActiveDate, now)) {
    nextStreak = profile.streak + 1;
  } else {
    nextStreak = 1;
  }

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
  };
}

export async function awardXpOnce(input: AwardXpInput): Promise<AwardXpResult> {
  return prisma.$transaction((tx) => awardXpInTx(tx, input));
}

/**
 * Evaluates and unlocks any newly satisfied achievements, awarding bonus XP once.
 */
export async function evaluateAndUnlockAchievements(userId: string) {
  const [achievements, unlockedRows, profile, topicsDone, assessmentsPassed, resourcesDone, projectsDone, studyAgg] =
    await Promise.all([
      prisma.achievement.findMany(),
      prisma.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
      prisma.profile.findUnique({ where: { userId } }),
      prisma.topicProgress.count({ where: { userId, status: "COMPLETED" } }),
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
    ]);

  const unlockedSet = new Set(unlockedRows.map((u) => u.achievementId));
  const totalStudyMinutes = studyAgg._sum.durationMinutes ?? 0;
  const totalXp = profile?.totalXp ?? 0;
  const streak = profile?.longestStreak ?? profile?.streak ?? 0;

  const metricMap: Record<string, number> = {
    TOPICS_COMPLETED: topicsDone,
    ASSESSMENTS_PASSED: assessmentsPassed.length,
    RESOURCES_COMPLETED: resourcesDone,
    PROJECTS_COMPLETED: projectsDone,
    STUDY_MINUTES: totalStudyMinutes,
    TOTAL_XP: totalXp,
    STREAK_DAYS: streak,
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

/**
 * Increments matching active quests for the user's current period window.
 * Awards quest XP automatically once targetCount is reached.
 */
export async function bumpQuestProgress(
  userId: string,
  actionType: QuestActionType,
  increment = 1,
  context?: { roadmapId?: string | null; topicId?: string | null }
) {
  const quests = await prisma.quest.findMany({
    where: {
      isActive: true,
      actionType,
      OR: [{ userId: null }, { userId }],
    },
  });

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

    const periodKey = getPeriodKey(quest.cadence);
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

      if (completed && !(existing?.xpAwarded)) {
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
          description: `Quest completed: ${quest.title}`,
          idempotencyKey: `quest:${quest.id}:${periodKey}`,
        });
      }
    });
  }
}
