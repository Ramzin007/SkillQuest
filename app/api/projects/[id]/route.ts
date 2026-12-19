import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { evaluateProjectPrerequisites } from "@/lib/engines/dependency";
import {
  awardXpInTx,
  bumpQuestProgress,
  evaluateAndUnlockAchievements,
  XP_REWARDS,
} from "@/lib/engines/gamification";
import { projectUpdateSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

const extendedUpdateSchema = projectUpdateSchema.extend({
  checklistItemId: z.string().optional(),
  checklistChecked: z.boolean().optional(),
  attemptFinalize: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;

    const project = await prisma.project.findFirst({
      where: { id, userId: user.id, isTemplate: false },
      include: { milestones: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const body = await req.json();
    const data = extendedUpdateSchema.parse(body);

    if (data.checklistItemId !== undefined) {
      await prisma.projectChecklistItem.updateMany({
        where: { id: data.checklistItemId, projectId: project.id },
        data: { checked: Boolean(data.checklistChecked) },
      });
    }

    let nextStatus = project.status;
    let xpResult = null;
    let unlockedAchievements: { id: string; title: string; xpReward: number; rarity: string }[] = [];

    if (data.attemptFinalize) {
      const prereqs = await evaluateProjectPrerequisites(user.id, project.id);
      if (!prereqs.unlocked) {
        return NextResponse.json(
          { error: "Complete all prerequisite topics before finalizing this project.", missingPrerequisites: prereqs.missing },
          { status: 403 }
        );
      }
      const mandatoryIncomplete = project.milestones.filter((m) => m.isMandatory && !m.completed);
      if (mandatoryIncomplete.length > 0) {
        return NextResponse.json(
          { error: `Complete all ${project.milestones.filter((m) => m.isMandatory).length} mandatory milestones first.` },
          { status: 400 }
        );
      }
      const approved = data.manualApproved ?? project.manualApproved;
      if (!approved) {
        return NextResponse.json(
          { error: "Check final self-evaluation approval before completing this project." },
          { status: 400 }
        );
      }

      nextStatus = "COMPLETED";
      const canonicalXp =
        project.tier === "MINI" ? XP_REWARDS.MINI_PROJECT : XP_REWARDS.MAJOR_PROJECT;

      xpResult = await prisma.$transaction(async (tx) => {
        await tx.project.update({
          where: { id: project.id },
          data: {
            githubUrl: data.githubUrl !== undefined ? data.githubUrl || null : project.githubUrl,
            deploymentUrl:
              data.deploymentUrl !== undefined ? data.deploymentUrl || null : project.deploymentUrl,
            notes: data.notes !== undefined ? data.notes : project.notes,
            manualApproved: true,
            status: "COMPLETED",
            completedAt: project.completedAt ?? new Date(),
          },
        });
        return awardXpInTx(tx, {
          userId: user.id,
          amount: canonicalXp,
          sourceType: project.tier === "MINI" ? "MINI_PROJECT" : "MAJOR_PROJECT",
          sourceId: project.id,
          description: `Completed project: ${project.title}`,
          idempotencyKey: `project:${project.id}:complete`,
        });
      });

      if (xpResult.awarded) {
        await bumpQuestProgress(user.id, "COMPLETE_PROJECT", 1);
      }
      unlockedAchievements = await evaluateAndUnlockAchievements(user.id);
    } else {
      await prisma.project.update({
        where: { id: project.id },
        data: {
          githubUrl: data.githubUrl !== undefined ? data.githubUrl || null : project.githubUrl,
          deploymentUrl:
            data.deploymentUrl !== undefined ? data.deploymentUrl || null : project.deploymentUrl,
          notes: data.notes !== undefined ? data.notes : project.notes,
          manualApproved:
            data.manualApproved !== undefined ? data.manualApproved : project.manualApproved,
        },
      });
    }

    return NextResponse.json({
      status: nextStatus,
      xp: xpResult,
      unlockedAchievements,
    });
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
    const project = await prisma.project.findFirst({
      where: { id, userId: user.id, isTemplate: false },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    if (project.slug) {
      return NextResponse.json(
        { error: "Starter career projects cannot be deleted." },
        { status: 400 }
      );
    }
    await prisma.project.delete({ where: { id: project.id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
