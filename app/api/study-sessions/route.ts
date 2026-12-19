import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { bumpQuestProgress, evaluateAndUnlockAchievements } from "@/lib/engines/gamification";
import { studySessionSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireApiUser();
    const sessions = await prisma.studySession.findMany({
      where: { userId: user.id },
      include: {
        roadmap: { select: { title: true, accentColor: true } },
        topic: { select: { title: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ sessions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const data = studySessionSchema.parse(body);

    const startedAt = new Date();
    const session = await prisma.studySession.create({
      data: {
        userId: user.id,
        roadmapId: data.roadmapId || null,
        topicId: data.topicId || null,
        durationMinutes: data.durationMinutes,
        notes: data.notes || null,
        startedAt,
        endedAt: new Date(startedAt.getTime() + data.durationMinutes * 60000),
      },
    });

    await bumpQuestProgress(user.id, "STUDY_MINUTES", data.durationMinutes, {
      roadmapId: data.roadmapId,
      topicId: data.topicId,
    });
    const unlockedAchievements = await evaluateAndUnlockAchievements(user.id);

    return NextResponse.json({ session, unlockedAchievements }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
