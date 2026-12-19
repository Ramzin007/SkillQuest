import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { RevisionQueue } from "@/components/revision/revision-queue";

export const dynamic = "force-dynamic";

export default async function RevisionPage() {
  const user = await requireUser();
  const [schedules, notes] = await Promise.all([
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
    />
  );
}
