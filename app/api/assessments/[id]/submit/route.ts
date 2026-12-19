import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { checkTopicAccessForUser } from "@/lib/engines/dependency";
import { gradeQuestion } from "@/lib/engines/assessment";
import {
  awardXpInTx,
  bumpQuestProgress,
  evaluateAndUnlockAchievements,
  XP_REWARDS,
} from "@/lib/engines/gamification";
import { handleApiError } from "@/lib/api-utils";

const submitSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
  submissionUrl: z.string().trim().optional(),
  submissionNotes: z.string().trim().max(2000).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: assessmentId } = await context.params;
    const body = await req.json();
    const parsed = submitSchema.parse(body);

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        questions: { orderBy: { order: "asc" } },
      },
    });
    if (!assessment || !assessment.isPublished) {
      return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
    }

    // Re-validate prerequisites on the server before accepting attempt
    if (assessment.topicId) {
      const access = await checkTopicAccessForUser(user.id, assessment.topicId);
      if (access.status === "LOCKED" && access.missingPrerequisites.length > 0) {
        return NextResponse.json(
          {
            error: "Prerequisites incomplete for this assessment.",
            missingPrerequisites: access.missingPrerequisites,
          },
          { status: 403 }
        );
      }
    }

    let earnedTotal = 0;
    let maxTotal = 0;
    let correctCount = 0;

    const graded = assessment.questions.map((q) => {
      const g = gradeQuestion(q, parsed.answers[q.id]);
      earnedTotal += g.earnedPoints;
      maxTotal += g.maxPoints;
      if (g.isCorrect) correctCount++;
      return g;
    });

    const scorePercent = maxTotal > 0 ? Math.round((earnedTotal / maxTotal) * 1000) / 10 : 0;
    const passed = scorePercent >= assessment.passPercent;

    const result = await prisma.$transaction(async (tx) => {
      const attempt = await tx.assessmentAttempt.create({
        data: {
          userId: user.id,
          assessmentId: assessment.id,
          status: passed ? "PASSED" : "FAILED",
          scorePercent,
          correctCount,
          totalCount: assessment.questions.length,
          passed,
          submissionUrl: parsed.submissionUrl || null,
          submissionNotes: parsed.submissionNotes || null,
          submittedAt: new Date(),
          answers: {
            create: graded.map((g) => ({
              questionId: g.questionId,
              selectedAnswer: (g.selectedAnswer ?? null) as never,
              isCorrect: g.isCorrect,
              earnedPoints: g.earnedPoints,
            })),
          },
        },
      });

      let xpResult = null;
      if (passed) {
        xpResult = await awardXpInTx(tx, {
          userId: user.id,
          amount: Math.max(assessment.xpReward, XP_REWARDS.ASSESSMENT_PASS),
          sourceType: "ASSESSMENT_PASS",
          sourceId: assessment.id,
          description: `Passed assessment: ${assessment.title} (${scorePercent}%)`,
          idempotencyKey: `assessment:${assessment.id}:pass`,
        });

        // Update topic status out of ASSESSMENT_PENDING so user can finish or auto-complete
        if (assessment.topicId) {
          const tp = await tx.topicProgress.findUnique({
            where: { userId_topicId: { userId: user.id, topicId: assessment.topicId } },
          });
          if (tp?.status === "ASSESSMENT_PENDING") {
            await tx.topicProgress.update({
              where: { id: tp.id },
              data: { status: "IN_PROGRESS" },
            });
          }
        }
      }

      return { attempt, xpResult };
    });

    if (passed) {
      await bumpQuestProgress(user.id, "PASS_ASSESSMENT", 1, {
        topicId: assessment.topicId,
      });
    }
    const unlockedAchievements = await evaluateAndUnlockAchievements(user.id);

    return NextResponse.json({
      attemptId: result.attempt.id,
      passed,
      scorePercent,
      passPercent: assessment.passPercent,
      correctCount,
      totalCount: assessment.questions.length,
      xp: result.xpResult,
      unlockedAchievements,
      review: assessment.questions.map((q, i) => ({
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        selectedAnswer: graded[i].selectedAnswer,
        correctAnswer: graded[i].correctAnswer,
        isCorrect: graded[i].isCorrect,
        explanation: graded[i].explanation,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
