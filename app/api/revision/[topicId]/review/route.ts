import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { computeNextReview } from "@/lib/engines/revision";
import { awardXpInTx, bumpQuestProgress, XP_REWARDS } from "@/lib/engines/gamification";
import { getPeriodKey } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

const reviewSchema = z.object({
  quality: z.coerce.number().int().min(1).max(5),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  try {
    const user = await requireApiUser();
    const { topicId } = await context.params;
    const body = await req.json();
    const { quality } = reviewSchema.parse(body);

    const existing = await prisma.revisionSchedule.findUnique({
      where: { userId_topicId: { userId: user.id, topicId } },
    });

    const next = computeNextReview({
      quality,
      repetitions: existing?.repetitions ?? 0,
      intervalDays: existing?.intervalDays ?? 1,
      easeFactor: existing?.easeFactor ?? 2.5,
    });

    const periodKey = getPeriodKey("DAILY");
    const result = await prisma.$transaction(async (tx) => {
      const schedule = await tx.revisionSchedule.upsert({
        where: { userId_topicId: { userId: user.id, topicId } },
        update: { ...next, lastReviewedAt: new Date() },
        create: {
          userId: user.id,
          topicId,
          ...next,
          lastReviewedAt: new Date(),
        },
      });

      if (quality >= 4) {
        await tx.userNote.updateMany({
          where: { userId: user.id, topicId },
          data: { needsRevision: false },
        });
      }

      const xp = await awardXpInTx(tx, {
        userId: user.id,
        amount: XP_REWARDS.REVISION_SESSION,
        sourceType: "REVISION_SESSION",
        sourceId: topicId,
        description: `Spaced-repetition review completed`,
        idempotencyKey: `revision:${topicId}:${periodKey}`,
      });

      return { schedule, xp };
    });

    await bumpQuestProgress(user.id, "REVIEW_NOTES", 1, { topicId });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
