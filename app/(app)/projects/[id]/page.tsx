import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { evaluateProjectPrerequisites } from "@/lib/engines/dependency";
import { ProjectDetail } from "@/components/projects/project-detail";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const project = await prisma.project.findFirst({
    where: { id, userId: user.id, isTemplate: false },
    include: {
      milestones: { orderBy: { order: "asc" } },
      checklist: { orderBy: { order: "asc" } },
    },
  });
  if (!project) notFound();

  const prereqs = await evaluateProjectPrerequisites(user.id, project.id);

  return (
    <ProjectDetail
      project={{
        id: project.id,
        title: project.title,
        description: project.description,
        difficulty: project.difficulty,
        tier: project.tier,
        technologies: project.technologies,
        githubUrl: project.githubUrl ?? "",
        deploymentUrl: project.deploymentUrl ?? "",
        notes: project.notes ?? "",
        status: project.status,
        xpReward: project.xpReward,
        manualApproved: project.manualApproved,
        unlocked: prereqs.unlocked,
        prerequisites: prereqs.all,
        milestones: project.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          isMandatory: m.isMandatory,
          completed: m.completed,
        })),
        checklist: project.checklist.map((c) => ({
          id: c.id,
          label: c.label,
          checked: c.checked,
        })),
      }}
    />
  );
}
