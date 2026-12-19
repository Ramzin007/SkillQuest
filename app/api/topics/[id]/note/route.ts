import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { noteSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: topicId } = await context.params;

    const topic = await prisma.topic.findUnique({ where: { id: topicId }, select: { id: true } });
    if (!topic) {
      return NextResponse.json({ error: "Topic not found." }, { status: 404 });
    }

    const body = await req.json();
    const data = noteSchema.parse(body);

    const note = await prisma.userNote.upsert({
      where: { userId_topicId: { userId: user.id, topicId } },
      update: {
        content: data.content,
        keyConcepts: data.keyConcepts,
        revisionChecklist: data.revisionChecklist ?? undefined,
        isBookmarked: data.isBookmarked,
        needsRevision: data.needsRevision,
      },
      create: {
        userId: user.id,
        topicId,
        content: data.content,
        keyConcepts: data.keyConcepts,
        revisionChecklist: data.revisionChecklist ?? undefined,
        isBookmarked: data.isBookmarked,
        needsRevision: data.needsRevision,
      },
    });

    if (data.needsRevision) {
      await prisma.revisionSchedule.upsert({
        where: { userId_topicId: { userId: user.id, topicId } },
        update: { nextReviewAt: new Date() },
        create: {
          userId: user.id,
          topicId,
          nextReviewAt: new Date(),
          intervalDays: 1,
          easeFactor: 2.5,
          repetitions: 0,
        },
      });
    }

    return NextResponse.json({ note });
  } catch (err) {
    return handleApiError(err);
  }
}
