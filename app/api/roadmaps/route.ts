import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireApiUser();
    const [roadmaps, stateMap] = await Promise.all([
      prisma.roadmap.findMany({
        orderBy: { order: "asc" },
        include: {
          modules: {
            orderBy: { order: "asc" },
            include: {
              topics: {
                orderBy: { order: "asc" },
                select: { id: true, estimatedMinutes: true },
              },
            },
          },
        },
      }),
      evaluateAllTopicStatesForUser(user.id),
    ]);

    const enriched = roadmaps.map((rm) => {
      const topics = rm.modules.flatMap((m) => m.topics);
      const totalTopics = topics.length;
      let completedTopics = 0;
      let unlockedTopics = 0;
      let inProgressTopics = 0;
      let lockedTopics = 0;

      for (const t of topics) {
        const st = stateMap.get(t.id)?.status ?? "AVAILABLE";
        if (st === "COMPLETED") completedTopics++;
        else if (st === "LOCKED") lockedTopics++;
        else {
          unlockedTopics++;
          if (st === "IN_PROGRESS" || st === "ASSESSMENT_PENDING") inProgressTopics++;
        }
      }

      return {
        id: rm.id,
        slug: rm.slug,
        code: rm.code,
        title: rm.title,
        category: rm.category,
        description: rm.description,
        accentColor: rm.accentColor,
        icon: rm.icon,
        difficulty: rm.difficulty,
        estimatedHours: rm.estimatedHours,
        totalTopics,
        completedTopics,
        unlockedTopics,
        inProgressTopics,
        lockedTopics,
        progressPercent: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      };
    });

    return NextResponse.json({ roadmaps: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}
