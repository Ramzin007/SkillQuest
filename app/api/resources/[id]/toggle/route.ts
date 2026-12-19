import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { bumpQuestProgress, evaluateAndUnlockAchievements } from "@/lib/engines/gamification";
import { handleApiError } from "@/lib/api-utils";

/**
 * Toggles resource completion. Intentionally does NOT mark the parent topic complete,
 * matching SkillQuest's rule that topics require explicit completion / assessment checks.
 */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: resourceId } = await context.params;

    const resource = await prisma.resource.findFirst({
      where: { id: resourceId, OR: [{ userId: null }, { userId: user.id }] },
      select: { id: true, topicId: true },
    });
    if (!resource) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const existing = await prisma.resourceProgress.findUnique({
      where: { userId_resourceId: { userId: user.id, resourceId } },
    });
    const nextCompleted = !(existing?.completed ?? false);

    const updated = await prisma.resourceProgress.upsert({
      where: { userId_resourceId: { userId: user.id, resourceId } },
      update: {
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      },
      create: {
        userId: user.id,
        resourceId,
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      },
    });

    if (nextCompleted) {
      await bumpQuestProgress(user.id, "COMPLETE_RESOURCE", 1, { topicId: resource.topicId });
      await evaluateAndUnlockAchievements(user.id);
    }

    return NextResponse.json({ completed: updated.completed });
  } catch (err) {
    return handleApiError(err);
  }
}
