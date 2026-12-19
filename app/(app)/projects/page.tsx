import { prisma } from "@/lib/prisma";
import { ensureUserStarterProjects, requireUser } from "@/lib/auth/session";
import { evaluateProjectPrerequisites } from "@/lib/engines/dependency";
import { ProjectsBoard, type ProjectSummary } from "@/components/projects/projects-board";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requireUser();
  await ensureUserStarterProjects(user.id);

  const [projects, topics] = await Promise.all([
    prisma.project.findMany({
      where: { userId: user.id, isTemplate: false },
      include: { milestones: { orderBy: { order: "asc" } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.topic.findMany({
      select: {
        id: true,
        title: true,
        module: { select: { roadmap: { select: { title: true } } } },
      },
      orderBy: { title: "asc" },
    }),
  ]);

  const enriched: ProjectSummary[] = await Promise.all(
    projects.map(async (p) => {
      const prereqs = await evaluateProjectPrerequisites(user.id, p.id);
      const doneCount = p.milestones.filter((m) => m.completed).length;
      const total = p.milestones.length;
      return {
        id: p.id,
        title: p.title,
        description: p.description,
        difficulty: p.difficulty,
        tier: p.tier,
        technologies: p.technologies,
        xpReward: p.xpReward,
        status: p.status === "COMPLETED" ? "COMPLETED" : !prereqs.unlocked ? "LOCKED" : p.status,
        unlocked: prereqs.unlocked,
        missingCount: prereqs.missing.length,
        milestonesDone: doneCount,
        milestonesTotal: total,
        progressPercent: total > 0 ? Math.round((doneCount / total) * 100) : 0,
        isStarter: Boolean(p.slug),
      };
    })
  );

  return (
    <ProjectsBoard
      initialProjects={enriched}
      topics={topics.map((t) => ({ id: t.id, label: `${t.title} (${t.module.roadmap.title})` }))}
    />
  );
}
