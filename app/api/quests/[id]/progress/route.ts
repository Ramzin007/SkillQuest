import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { awardXpInTx, evaluateAndUnlockAchievements } from "@/lib/engines/gamification";
import { getPeriodKey } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";
import type { XPSourceType } from "@prisma/client";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: questId } = await context.params;

    const [quest, profile] = await Promise.all([
      prisma.quest.findFirst({
        where: { id: questId, isActive: true, OR: [{ userId: null }, { userId: user.id }] },
      }),
      prisma.profile.findUnique({ where: { userId: user.id }, select: { timezone: true } }),
    ]);

    if (!quest) {
      return NextResponse.json({ error: "Quest not found." }, { status: 404 });
    }

    // ANTI-CHEAT: Prevent manually farming XP on auto-tracked system quests.
    // Users must perform the real activity (complete topic, pass assessment, log study time, etc.).
    if (quest.userId === null && quest.actionType !== "MANUAL") {
      return NextResponse.json(
        {
          error:
            "This quest is tracked automatically! Complete the matching learning activity to earn progress and XP.",
        },
        { status: 403 }
      );
    }

    const periodKey = getPeriodKey(
      quest.cadence,
      new Date(),
      profile?.timezone || "Asia/Kolkata"
    );

    const out = await prisma.$transaction(async (tx) => {
      const existing = await tx.questProgress.findUnique({
        where: { userId_questId_periodKey: { userId: user.id, questId: quest.id, periodKey } },
      });

      if (existing?.completed && existing.xpAwarded) {
        return { completed: true, currentCount: existing.currentCount, xp: null };
      }

      const currentCount = Math.min(quest.targetCount, (existing?.currentCount ?? 0) + 1);
      const completed = currentCount >= quest.targetCount;

      await tx.questProgress.upsert({
        where: { userId_questId_periodKey: { userId: user.id, questId: quest.id, periodKey } },
        update: {
          currentCount,
          completed,
          xpAwarded: completed,
          completedAt: completed ? new Date() : null,
        },
        create: {
          userId: user.id,
          questId: quest.id,
          periodKey,
          currentCount,
          completed,
          xpAwarded: completed,
          completedAt: completed ? new Date() : null,
        },
      });

      let xp = null;
      if (completed) {
        const sourceType: XPSourceType =
          quest.cadence === "WEEKLY"
            ? "WEEKLY_CHALLENGE"
            : quest.cadence === "LONG_TERM"
              ? "LONG_TERM_QUEST"
              : "DAILY_QUEST";

        xp = await awardXpInTx(tx, {
          userId: user.id,
          amount: quest.xpReward,
          sourceType,
          sourceId: quest.id,
          roadmapId: quest.roadmapId,
          description: `Quest completed: ${quest.title}`,
          idempotencyKey: `quest:${quest.id}:${periodKey}`,
        });
      }

      return { completed, currentCount, xp };
    });

    const unlockedAchievements = await evaluateAndUnlockAchievements(user.id);

    return NextResponse.json({ ...out, unlockedAchievements });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const quest = await prisma.quest.findFirst({ where: { id, userId: user.id } });
    if (!quest) {
      return NextResponse.json({ error: "Custom quest not found." }, { status: 404 });
    }
    await prisma.quest.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
