import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { checkTopicAccessForUser } from "@/lib/engines/dependency";
import {
  awardXpInTx,
  bumpQuestProgress,
  evaluateAndUnlockAchievements,
  XP_REWARDS,
} from "@/lib/engines/gamification";
import { handleApiError } from "@/lib/api-utils";

const actionSchema = z.object({
  action: z.enum(["START", "COMPLETE"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: topicId } = await context.params;
    const body = await req.json();
    const { action } = actionSchema.parse(body);

    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      include: {
        module: { select: { roadmapId: true } },
        assessments: { where: { isPublished: true }, select: { id: true, title: true } },
      },
    });
    if (!topic) {
      return NextResponse.json({ error: "Topic not found." }, { status: 404 });
    }

    const access = await checkTopicAccessForUser(user.id, topic.id);

    // Strictly enforce prerequisite graph server-side
    if (access.status === "LOCKED" && access.missingPrerequisites.length > 0) {
      return NextResponse.json(
        {
          error: "Topic is locked. Complete all prerequisite topics first.",
          missingPrerequisites: access.missingPrerequisites,
        },
        { status: 403 }
      );
    }

    if (action === "START") {
      if (access.status === "COMPLETED") {
        return NextResponse.json({ status: "COMPLETED", awardedXp: 0 });
      }
      const nextStatus =
        topic.requiresAssessment && topic.assessments.length > 0 && !access.hasPassedAssessment
          ? "ASSESSMENT_PENDING"
          : "IN_PROGRESS";

      await prisma.topicProgress.upsert({
        where: { userId_topicId: { userId: user.id, topicId: topic.id } },
        update: { status: nextStatus },
        create: { userId: user.id, topicId: topic.id, status: nextStatus },
      });

      return NextResponse.json({ status: nextStatus, awardedXp: 0 });
    }

    // action === "COMPLETE"
    if (topic.requiresAssessment && topic.assessments.length > 0 && !access.hasPassedAssessment) {
      await prisma.topicProgress.upsert({
        where: { userId_topicId: { userId: user.id, topicId: topic.id } },
        update: { status: "ASSESSMENT_PENDING" },
        create: { userId: user.id, topicId: topic.id, status: "ASSESSMENT_PENDING" },
      });
      return NextResponse.json(
        {
          error: "Pass the required assessment before completing this topic.",
          status: "ASSESSMENT_PENDING",
          assessments: topic.assessments,
        },
        { status: 409 }
      );
    }

    const canonicalXp = topic.isPractical
      ? Math.max(topic.xpReward, XP_REWARDS.PRACTICAL_EXERCISE)
      : Math.max(topic.xpReward, XP_REWARDS.LESSON_COMPLETION);

    const xpResult = await prisma.$transaction(async (tx) => {
      await tx.topicProgress.upsert({
        where: { userId_topicId: { userId: user.id, topicId: topic.id } },
        update: { status: "COMPLETED", completedAt: new Date() },
        create: {
          userId: user.id,
          topicId: topic.id,
          status: "COMPLETED",
          completedAt: new Date(),
        },
      });

      return awardXpInTx(tx, {
        userId: user.id,
        amount: canonicalXp,
        sourceType: topic.isPractical ? "PRACTICAL_EXERCISE" : "LESSON_COMPLETION",
        sourceId: topic.id,
        roadmapId: topic.module.roadmapId,
        description: `Completed topic: ${topic.title}`,
        idempotencyKey: `topic:${topic.id}:complete`,
      });
    });

    // Seed initial revision schedule if newly completed
    if (xpResult.awarded) {
      const nextReview = new Date();
      nextReview.setUTCDate(nextReview.getUTCDate() + 3);
      await prisma.revisionSchedule.upsert({
        where: { userId_topicId: { userId: user.id, topicId: topic.id } },
        update: {},
        create: {
          userId: user.id,
          topicId: topic.id,
          nextReviewAt: nextReview,
          intervalDays: 3,
          easeFactor: 2.5,
          repetitions: 0,
        },
      });

      await bumpQuestProgress(user.id, "COMPLETE_TOPIC", 1, {
        roadmapId: topic.module.roadmapId,
        topicId: topic.id,
      });
    }

    const unlockedAchievements = await evaluateAndUnlockAchievements(user.id);

    return NextResponse.json({
      status: "COMPLETED",
      xp: xpResult,
      unlockedAchievements,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
