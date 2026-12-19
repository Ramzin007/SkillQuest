import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { getPeriodKey } from "@/lib/utils";
import { questCreateSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireApiUser();
    const [quests, progressRows, topicStates] = await Promise.all([
      prisma.quest.findMany({
        where: { isActive: true, OR: [{ userId: null }, { userId: user.id }] },
        include: {
          roadmap: { select: { id: true, title: true, slug: true, accentColor: true } },
        },
        orderBy: [{ cadence: "asc" }, { createdAt: "asc" }],
      }),
      prisma.questProgress.findMany({ where: { userId: user.id } }),
      evaluateAllTopicStatesForUser(user.id),
    ]);

    const progressMap = new Map(
      progressRows.map((p) => [`${p.questId}::${p.periodKey}`, p])
    );

    // Filter out system quests pinned to topics whose prerequisites are still locked
    const visible = quests
      .filter((q) => {
        if (!q.topicId || q.userId === user.id) return true;
        const st = topicStates.get(q.topicId);
        return st ? st.status !== "LOCKED" : true;
      })
      .map((q) => {
        const periodKey = getPeriodKey(q.cadence);
        const prog = progressMap.get(`${q.id}::${periodKey}`);
        return {
          ...q,
          periodKey,
          currentCount: prog?.currentCount ?? 0,
          completed: prog?.completed ?? false,
          canDelete: q.userId === user.id,
        };
      });

    return NextResponse.json({ quests: visible });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const data = questCreateSchema.parse(body);

    // Canonical server-side XP for custom quests prevents XP farming
    const xpReward =
      data.cadence === "DAILY" ? 30 : data.cadence === "WEEKLY" ? 100 : 200;

    const quest = await prisma.quest.create({
      data: {
        userId: user.id,
        title: data.title,
        description: data.description,
        cadence: data.cadence,
        category: data.category,
        targetCount: data.targetCount,
        actionType: data.actionType,
        roadmapId: data.roadmapId || null,
        xpReward,
        isActive: true,
      },
    });

    return NextResponse.json({ quest }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
