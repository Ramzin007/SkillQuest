import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { evaluateProjectPrerequisites } from "@/lib/engines/dependency";
import { bumpQuestProgress } from "@/lib/engines/gamification";
import { handleApiError } from "@/lib/api-utils";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string; milestoneId: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: projectId, milestoneId } = await context.params;

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId: user.id, isTemplate: false },
      include: { milestones: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const prereqs = await evaluateProjectPrerequisites(user.id, project.id);
    if (!prereqs.unlocked) {
      return NextResponse.json(
        { error: "Project is locked. Complete prerequisites first.", missingPrerequisites: prereqs.missing },
        { status: 403 }
      );
    }

    const milestone = project.milestones.find((m) => m.id === milestoneId);
    if (!milestone) {
      return NextResponse.json({ error: "Milestone not found." }, { status: 404 });
    }

    const nextCompleted = !milestone.completed;
    await prisma.projectMilestone.update({
      where: { id: milestone.id },
      data: {
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      },
    });

    if (project.status !== "COMPLETED") {
      const updatedMilestones = project.milestones.map((m) =>
        m.id === milestone.id ? { ...m, completed: nextCompleted } : m
      );
      const anyDone = updatedMilestones.some((m) => m.completed);
      const allMandatoryDone = updatedMilestones
        .filter((m) => m.isMandatory)
        .every((m) => m.completed);

      const nextStatus = allMandatoryDone
        ? "REVIEW_PENDING"
        : anyDone
          ? "IN_PROGRESS"
          : "NOT_STARTED";

      await prisma.project.update({
        where: { id: project.id },
        data: { status: nextStatus },
      });
    }

    if (nextCompleted) {
      await bumpQuestProgress(user.id, "COMPLETE_MILESTONE", 1);
    }

    return NextResponse.json({ completed: nextCompleted });
  } catch (err) {
    return handleApiError(err);
  }
}
