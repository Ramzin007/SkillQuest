import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { checkTopicAccessForUser } from "@/lib/engines/dependency";
import { handleApiError } from "@/lib/api-utils";

/**
 * Starts a server-tracked assessment attempt so timer deadlines are enforced
 * authoritatively on submit rather than trusting the client countdown.
 */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: assessmentId } = await context.params;

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      select: {
        id: true,
        topicId: true,
        timeLimitMinutes: true,
        isPublished: true,
        _count: { select: { questions: true } },
      },
    });
    if (!assessment || !assessment.isPublished) {
      return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
    }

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

    const startedAt = new Date();
    const attempt = await prisma.assessmentAttempt.create({
      data: {
        userId: user.id,
        assessmentId: assessment.id,
        status: "IN_PROGRESS",
        totalCount: assessment._count.questions,
        startedAt,
      },
      select: { id: true, startedAt: true },
    });

    const expiresAt = new Date(
      startedAt.getTime() + assessment.timeLimitMinutes * 60_000
    );

    return NextResponse.json(
      { attemptId: attempt.id, startedAt: attempt.startedAt, expiresAt },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
