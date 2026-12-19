import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureUserStarterProjects, requireApiUser } from "@/lib/auth/session";
import { evaluateProjectPrerequisites } from "@/lib/engines/dependency";
import { XP_REWARDS } from "@/lib/engines/gamification";
import { projectCreateSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireApiUser();
    await ensureUserStarterProjects(user.id);

    const projects = await prisma.project.findMany({
      where: { userId: user.id, isTemplate: false },
      include: {
        milestones: { orderBy: { order: "asc" } },
        checklist: { orderBy: { order: "asc" } },
      },
      orderBy: [{ createdAt: "asc" }],
    });

    const enriched = await Promise.all(
      projects.map(async (p) => {
        const prereqs = await evaluateProjectPrerequisites(user.id, p.id);
        const mandatory = p.milestones.filter((m) => m.isMandatory);
        const doneMandatory = mandatory.filter((m) => m.completed).length;
        const progressPercent =
          p.milestones.length > 0
            ? Math.round((p.milestones.filter((m) => m.completed).length / p.milestones.length) * 100)
            : 0;
        const effectiveStatus =
          p.status === "COMPLETED" ? "COMPLETED" : !prereqs.unlocked ? "LOCKED" : p.status;

        return {
          ...p,
          effectiveStatus,
          unlocked: prereqs.unlocked,
          missingPrerequisites: prereqs.missing,
          allPrerequisites: prereqs.all,
          doneMandatory,
          totalMandatory: mandatory.length,
          progressPercent,
        };
      })
    );

    return NextResponse.json({ projects: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const data = projectCreateSchema.parse(body);

    const xpReward = data.tier === "MINI" ? XP_REWARDS.MINI_PROJECT : XP_REWARDS.MAJOR_PROJECT;

    const project = await prisma.project.create({
      data: {
        userId: user.id,
        isTemplate: false,
        title: data.title,
        description: data.description,
        difficulty: data.difficulty,
        tier: data.tier,
        technologies: data.technologies,
        xpReward,
        status: "NOT_STARTED",
        milestones: {
          create: data.milestones.map((m, i) => ({
            title: m.title,
            description: m.description,
            order: i + 1,
            isMandatory: m.isMandatory,
          })),
        },
        prerequisites: {
          create: data.prerequisiteTopicIds.map((topicId) => ({ topicId })),
        },
        checklist: {
          create: [
            { order: 1, label: "Clean repository with README documentation" },
            { order: 2, label: "Core functionality tested and verified" },
          ],
        },
      },
      include: { milestones: true, checklist: true },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
