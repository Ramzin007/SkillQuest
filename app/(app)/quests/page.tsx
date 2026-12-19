import { prisma } from "@/lib/prisma";
import { ensureUserProfile, requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { getPeriodKey } from "@/lib/utils";
import { QuestBoard, type QuestBoardItem } from "@/components/quests/quest-board";

export const dynamic = "force-dynamic";

export default async function QuestsPage() {
  const user = await requireUser();
  const [profile, quests, progressRows, topicStates, roadmaps] = await Promise.all([
    ensureUserProfile(user.id, user.name ?? "Adventurer"),
    prisma.quest.findMany({
      where: { isActive: true, OR: [{ userId: null }, { userId: user.id }] },
      include: { roadmap: { select: { id: true, title: true, accentColor: true } } },
      orderBy: [{ cadence: "asc" }, { createdAt: "asc" }],
    }),
    prisma.questProgress.findMany({ where: { userId: user.id } }),
    evaluateAllTopicStatesForUser(user.id),
    prisma.roadmap.findMany({
      orderBy: { order: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  const timeZone = profile.timezone || "Asia/Kolkata";
  const progressMap = new Map(progressRows.map((p) => [`${p.questId}::${p.periodKey}`, p]));

  const items: QuestBoardItem[] = quests
    .filter((q) => {
      if (!q.topicId || q.userId === user.id) return true;
      const st = topicStates.get(q.topicId);
      return st ? st.status !== "LOCKED" : true;
    })
    .map((q) => {
      const periodKey = getPeriodKey(q.cadence, new Date(), timeZone);
      const prog = progressMap.get(`${q.id}::${periodKey}`);
      return {
        id: q.id,
        title: q.title,
        description: q.description,
        cadence: q.cadence,
        category: q.category,
        actionType: q.actionType,
        targetCount: q.targetCount,
        xpReward: q.xpReward,
        currentCount: prog?.currentCount ?? 0,
        completed: prog?.completed ?? false,
        canDelete: q.userId === user.id,
        isAutoTracked: q.userId === null && q.actionType !== "MANUAL",
        roadmapTitle: q.roadmap?.title ?? null,
        roadmapColor: q.roadmap?.accentColor ?? "#9be931",
      };
    });

  return <QuestBoard initialQuests={items} roadmaps={roadmaps} />;
}
