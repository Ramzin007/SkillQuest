import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { RevisionQueue } from "@/components/revision/revision-queue";

export const dynamic = "force-dynamic";

export default async function RevisionPage() {
  const user = await requireUser();
  const [schedules, notes, completedLessons] = await Promise.all([
    prisma.revisionSchedule.findMany({
      where: { userId: user.id },
      include: {
        topic: {
          select: {
            id: true,
            slug: true,
            title: true,
            module: { select: { roadmap: { select: { title: true, slug: true } } } },
          },
        },
      },
      orderBy: { nextReviewAt: "asc" },
    }),
    prisma.userNote.findMany({
      where: { userId: user.id, OR: [{ isBookmarked: true }, { needsRevision: true }] },
      include: {
        topic: {
          select: {
            id: true,
            slug: true,
            title: true,
            module: { select: { roadmap: { select: { title: true, slug: true } } } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.topicProgress.findMany({
      where: { userId: user.id, status: "COMPLETED" },
      include: {
        topic: {
          select: {
            slug: true,
            title: true,
            xpReward: true,
            module: { select: { roadmap: { select: { title: true, slug: true } } } },
          },
        },
      },
      orderBy: { completedAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <RevisionQueue
      schedules={schedules.map((s) => ({
        topicId: s.topicId,
        topicSlug: s.topic.slug,
        topicTitle: s.topic.title,
        roadmapTitle: s.topic.module.roadmap.title,
        roadmapSlug: s.topic.module.roadmap.slug,
        nextReviewAt: s.nextReviewAt.toISOString(),
        intervalDays: s.intervalDays,
        repetitions: s.repetitions,
        isDue: s.nextReviewAt <= new Date(),
      }))}
      notes={notes.map((n) => ({
        topicId: n.topicId,
        topicSlug: n.topic.slug,
        topicTitle: n.topic.title,
        roadmapTitle: n.topic.module.roadmap.title,
        roadmapSlug: n.topic.module.roadmap.slug,
        keyConcepts: n.keyConcepts,
        isBookmarked: n.isBookmarked,
        needsRevision: n.needsRevision,
      }))}
      completedLessons={completedLessons.map((c) => ({
        id: c.id,
        topicTitle: c.topic.title,
        topicSlug: c.topic.slug,
        roadmapTitle: c.topic.module.roadmap.title,
        roadmapSlug: c.topic.module.roadmap.slug,
        xpReward: c.topic.xpReward,
        completedAt: (c.completedAt ?? c.updatedAt).toISOString(),
      }))}
    />
  );
}
