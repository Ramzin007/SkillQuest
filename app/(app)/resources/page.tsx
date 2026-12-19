import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { ResourceLibrary, type ResourceItem } from "@/components/resources/resource-library";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  const user = await requireUser();
  const [resources, topics] = await Promise.all([
    prisma.resource.findMany({
      where: { OR: [{ userId: null }, { userId: user.id }] },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            slug: true,
            module: { select: { roadmap: { select: { title: true, slug: true } } } },
          },
        },
        progress: {
          where: { userId: user.id },
          select: { completed: true, isBookmarked: true },
        },
      },
      orderBy: [{ isOfficial: "desc" }, { category: "asc" }, { name: "asc" }],
    }),
    prisma.topic.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        module: { select: { roadmap: { select: { title: true, slug: true } } } },
      },
      orderBy: { title: "asc" },
    }),
  ]);

  const items: ResourceItem[] = resources.map((r) => ({
    id: r.id,
    topicId: r.topicId,
    topicTitle: r.topic.title,
    topicSlug: r.topic.slug,
    roadmapTitle: r.topic.module.roadmap.title,
    roadmapSlug: r.topic.module.roadmap.slug,
    name: r.name,
    platform: r.platform,
    description: r.description ?? "",
    url: r.url,
    category: r.category,
    difficulty: r.difficulty,
    durationMinutes: r.durationMinutes,
    resourceType: r.resourceType,
    isOfficial: r.isOfficial,
    completed: r.progress[0]?.completed ?? false,
    isBookmarked: r.progress[0]?.isBookmarked ?? false,
    canEdit: r.userId === user.id,
  }));

  return (
    <ResourceLibrary
      initialResources={items}
      topics={topics.map((t) => ({
        id: t.id,
        slug: t.slug,
        roadmapSlug: t.module.roadmap.slug,
        label: `${t.title} (${t.module.roadmap.title})`,
      }))}
    />
  );
}
