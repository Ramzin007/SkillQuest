import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { RoadmapExplorer, type ExplorerModule } from "@/components/roadmaps/roadmap-explorer";

export const dynamic = "force-dynamic";

export default async function RoadmapDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ topic?: string }>;
}) {
  const user = await requireUser();
  const { slug } = await params;
  const { topic: initialTopicSlug } = await searchParams;

  const roadmap = await prisma.roadmap.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          topics: {
            orderBy: { order: "asc" },
            include: {
              resources: {
                where: { OR: [{ userId: null }, { userId: user.id }] },
                include: {
                  progress: { where: { userId: user.id }, select: { completed: true } },
                },
                orderBy: { isOfficial: "desc" },
              },
              assessments: {
                where: { isPublished: true },
                select: {
                  id: true,
                  title: true,
                  passPercent: true,
                  timeLimitMinutes: true,
                  attempts: {
                    where: { userId: user.id },
                    orderBy: { submittedAt: "desc" },
                    take: 1,
                    select: { passed: true, scorePercent: true },
                  },
                },
              },
              notes: {
                where: { userId: user.id },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!roadmap) notFound();

  const stateMap = await evaluateAllTopicStatesForUser(user.id);

  const modules: ExplorerModule[] = roadmap.modules.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    order: m.order,
    topics: m.topics.map((t) => {
      const evaluated = stateMap.get(t.id);
      const note = t.notes[0];
      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        description: t.description,
        difficulty: t.difficulty,
        estimatedMinutes: t.estimatedMinutes,
        xpReward: t.xpReward,
        isPractical: t.isPractical,
        requiresAssessment: t.requiresAssessment,
        status: evaluated?.status ?? "AVAILABLE",
        missingPrerequisites: evaluated?.missingPrerequisites ?? [],
        allPrerequisites: evaluated?.allPrerequisites ?? [],
        resources: t.resources.map((r) => ({
          id: r.id,
          name: r.name,
          url: r.url,
          description: r.description,
          resourceType: r.resourceType,
          durationMinutes: r.durationMinutes,
          completed: r.progress[0]?.completed ?? false,
        })),
        assessments: t.assessments.map((a) => ({
          id: a.id,
          title: a.title,
          passPercent: a.passPercent,
          timeLimitMinutes: a.timeLimitMinutes,
          passed: a.attempts[0]?.passed ?? false,
          lastScore: a.attempts[0]?.scorePercent ?? null,
        })),
        note: {
          content: note?.content ?? "",
          keyConcepts: note?.keyConcepts ?? "",
          isBookmarked: note?.isBookmarked ?? false,
          needsRevision: note?.needsRevision ?? false,
        },
      };
    }),
  }));

  return (
    <RoadmapExplorer
      roadmap={{
        id: roadmap.id,
        slug: roadmap.slug,
        code: roadmap.code,
        title: roadmap.title,
        category: roadmap.category,
        description: roadmap.description,
        accentColor: roadmap.accentColor,
        icon: roadmap.icon,
        estimatedHours: roadmap.estimatedHours,
      }}
      modules={modules}
      initialTopicSlug={initialTopicSlug}
    />
  );
}
