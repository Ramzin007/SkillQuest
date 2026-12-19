import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { TopicStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface PrerequisiteInfo {
  id: string;
  slug: string;
  title: string;
  roadmapTitle: string;
  roadmapSlug: string;
  completed: boolean;
}

export interface EvaluatedTopicState {
  status: TopicStatus;
  missingPrerequisites: PrerequisiteInfo[];
  allPrerequisites: PrerequisiteInfo[];
  hasPassedAssessment: boolean;
}

/**
 * Cached static topic prerequisite graph (5 min TTL).
 * Cuts the heaviest repeated catalog read off every single page navigation.
 */
const getCachedTopicGraph = unstable_cache(
  async () => {
    return prisma.topic.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        requiresAssessment: true,
        module: {
          select: {
            roadmap: { select: { title: true, slug: true } },
          },
        },
        prerequisites: {
          select: { prerequisiteId: true },
        },
        assessments: {
          where: { isPublished: true },
          select: { id: true },
        },
      },
    });
  },
  ["skillquest-topic-graph-v1"],
  { revalidate: 300 }
);

/**
 * Prevents circular dependencies before inserting (topicId depends on prerequisiteId).
 */
export async function wouldCreateCycle(
  topicId: string,
  prerequisiteId: string
): Promise<boolean> {
  if (topicId === prerequisiteId) return true;

  const edges = await prisma.topicPrerequisite.findMany({
    select: { topicId: true, prerequisiteId: true },
  });

  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const list = adj.get(e.topicId) ?? [];
    list.push(e.prerequisiteId);
    adj.set(e.topicId, list);
  }

  const visited = new Set<string>();
  const stack = [prerequisiteId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === topicId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adj.get(curr) ?? []) {
      if (!visited.has(next)) stack.push(next);
    }
  }
  return false;
}

/**
 * Evaluates a user's topic states across ALL roadmaps using the cached topic graph
 * plus 2 tiny user-scoped queries. Deduplicated per request via React cache().
 */
export const evaluateAllTopicStatesForUser = cache(
  async (userId: string): Promise<Map<string, EvaluatedTopicState>> => {
    const [topics, progressRows, passedAttempts] = await Promise.all([
      getCachedTopicGraph(),
      prisma.topicProgress.findMany({
        where: { userId },
        select: { topicId: true, status: true },
      }),
      prisma.assessmentAttempt.findMany({
        where: { userId, passed: true },
        select: { assessmentId: true },
      }),
    ]);

    const topicMeta = new Map(topics.map((t) => [t.id, t]));
    const progressMap = new Map(progressRows.map((p) => [p.topicId, p.status]));
    const passedAssessmentIds = new Set(passedAttempts.map((a) => a.assessmentId));

    const result = new Map<string, EvaluatedTopicState>();

    for (const topic of topics) {
      const allPrerequisites: PrerequisiteInfo[] = [];
      const missingPrerequisites: PrerequisiteInfo[] = [];

      for (const edge of topic.prerequisites) {
        const pTopic = topicMeta.get(edge.prerequisiteId);
        if (!pTopic) continue;
        const completed = progressMap.get(pTopic.id) === "COMPLETED";
        const info: PrerequisiteInfo = {
          id: pTopic.id,
          slug: pTopic.slug,
          title: pTopic.title,
          roadmapTitle: pTopic.module.roadmap.title,
          roadmapSlug: pTopic.module.roadmap.slug,
          completed,
        };
        allPrerequisites.push(info);
        if (!completed) missingPrerequisites.push(info);
      }

      const hasPassedAssessment =
        topic.assessments.length === 0 ||
        topic.assessments.some((a) => passedAssessmentIds.has(a.id));

      const persisted = progressMap.get(topic.id);
      let status: TopicStatus;

      if (persisted === "COMPLETED") {
        status = "COMPLETED";
      } else if (missingPrerequisites.length > 0) {
        status = "LOCKED";
      } else if (persisted === "ASSESSMENT_PENDING") {
        status = hasPassedAssessment ? "IN_PROGRESS" : "ASSESSMENT_PENDING";
      } else if (persisted === "IN_PROGRESS") {
        status =
          topic.requiresAssessment && topic.assessments.length > 0 && !hasPassedAssessment
            ? "ASSESSMENT_PENDING"
            : "IN_PROGRESS";
      } else {
        status = "AVAILABLE";
      }

      result.set(topic.id, {
        status,
        missingPrerequisites,
        allPrerequisites,
        hasPassedAssessment,
      });
    }

    return result;
  }
);

export async function checkTopicAccessForUser(
  userId: string,
  topicId: string
): Promise<EvaluatedTopicState> {
  const all = await evaluateAllTopicStatesForUser(userId);
  const state = all.get(topicId);
  if (!state) {
    throw new Error("Topic not found");
  }
  return state;
}

export async function evaluateProjectPrerequisites(
  userId: string,
  projectId: string
): Promise<{ unlocked: boolean; missing: PrerequisiteInfo[]; all: PrerequisiteInfo[] }> {
  const prereqs = await prisma.projectPrerequisite.findMany({
    where: { projectId },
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
  });

  if (prereqs.length === 0) {
    return { unlocked: true, missing: [], all: [] };
  }

  const completedRows = await prisma.topicProgress.findMany({
    where: {
      userId,
      topicId: { in: prereqs.map((p) => p.topicId) },
      status: "COMPLETED",
    },
    select: { topicId: true },
  });
  const completedSet = new Set(completedRows.map((r) => r.topicId));

  const all: PrerequisiteInfo[] = prereqs.map((p) => ({
    id: p.topic.id,
    slug: p.topic.slug,
    title: p.topic.title,
    roadmapTitle: p.topic.module.roadmap.title,
    roadmapSlug: p.topic.module.roadmap.slug,
    completed: completedSet.has(p.topic.id),
  }));

  const missing = all.filter((p) => !p.completed);
  return { unlocked: missing.length === 0, missing, all };
}
