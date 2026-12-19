import { PrismaClient } from "@prisma/client";
import {
  ACHIEVEMENTS_SEED,
  ASSESSMENTS_SEED,
  PROJECT_TEMPLATES_SEED,
  QUESTS_SEED,
  RESOURCES_SEED,
  ROADMAPS_SEED,
} from "./seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding SkillQuest catalog...");

  // 1. Validate prerequisite graph has no missing slugs and no cycles
  const allSlugs = new Set<string>();
  const adj = new Map<string, string[]>();
  for (const rm of ROADMAPS_SEED) {
    for (const mod of rm.modules) {
      for (const t of mod.topics) {
        if (allSlugs.has(t.slug)) throw new Error(`Duplicate topic slug: ${t.slug}`);
        allSlugs.add(t.slug);
        adj.set(t.slug, t.prereqs ?? []);
      }
    }
  }
  for (const [slug, prereqs] of adj.entries()) {
    for (const p of prereqs) {
      if (!allSlugs.has(p)) throw new Error(`Topic ${slug} references unknown prerequisite ${p}`);
    }
  }
  const color = new Map<string, number>();
  function dfs(node: string) {
    color.set(node, 1);
    for (const next of adj.get(node) ?? []) {
      const c = color.get(next) ?? 0;
      if (c === 1) throw new Error(`Circular dependency detected involving ${node} -> ${next}`);
      if (c === 0) dfs(next);
    }
    color.set(node, 2);
  }
  for (const slug of allSlugs) {
    if ((color.get(slug) ?? 0) === 0) dfs(slug);
  }

  // 2. Roadmaps, Modules, Topics
  const roadmapIdBySlug = new Map<string, string>();
  const topicIdBySlug = new Map<string, string>();

  for (const rm of ROADMAPS_SEED) {
    const roadmap = await prisma.roadmap.upsert({
      where: { slug: rm.slug },
      update: {
        code: rm.code,
        title: rm.title,
        category: rm.category,
        description: rm.description,
        accentColor: rm.accentColor,
        icon: rm.icon,
        difficulty: rm.difficulty,
        order: rm.order,
        estimatedHours: rm.estimatedHours,
      },
      create: {
        slug: rm.slug,
        code: rm.code,
        title: rm.title,
        category: rm.category,
        description: rm.description,
        accentColor: rm.accentColor,
        icon: rm.icon,
        difficulty: rm.difficulty,
        order: rm.order,
        estimatedHours: rm.estimatedHours,
      },
    });
    roadmapIdBySlug.set(rm.slug, roadmap.id);

    for (let mIdx = 0; mIdx < rm.modules.length; mIdx++) {
      const m = rm.modules[mIdx];
      const mod = await prisma.module.upsert({
        where: { roadmapId_order: { roadmapId: roadmap.id, order: mIdx + 1 } },
        update: { title: m.title, description: m.description },
        create: { roadmapId: roadmap.id, order: mIdx + 1, title: m.title, description: m.description },
      });

      for (let tIdx = 0; tIdx < m.topics.length; tIdx++) {
        const t = m.topics[tIdx];
        const topic = await prisma.topic.upsert({
          where: { slug: t.slug },
          update: {
            moduleId: mod.id,
            order: tIdx + 1,
            title: t.title,
            description: t.description,
            difficulty: t.difficulty,
            estimatedMinutes: t.estimatedMinutes,
            xpReward: t.xpReward ?? 20,
            isPractical: t.isPractical ?? false,
            requiresAssessment: t.requiresAssessment ?? false,
          },
          create: {
            moduleId: mod.id,
            slug: t.slug,
            order: tIdx + 1,
            title: t.title,
            description: t.description,
            difficulty: t.difficulty,
            estimatedMinutes: t.estimatedMinutes,
            xpReward: t.xpReward ?? 20,
            isPractical: t.isPractical ?? false,
            requiresAssessment: t.requiresAssessment ?? false,
          },
        });
        topicIdBySlug.set(t.slug, topic.id);
      }
    }
  }

  // 3. Topic Prerequisites
  for (const [slug, prereqs] of adj.entries()) {
    const topicId = topicIdBySlug.get(slug)!;
    for (const pSlug of prereqs) {
      const prerequisiteId = topicIdBySlug.get(pSlug)!;
      await prisma.topicPrerequisite.upsert({
        where: { topicId_prerequisiteId: { topicId, prerequisiteId } },
        update: {},
        create: { topicId, prerequisiteId },
      });
    }
  }

  // 4. Official Resources
  for (const r of RESOURCES_SEED) {
    const topicId = topicIdBySlug.get(r.topicSlug);
    if (!topicId) continue;
    const existing = await prisma.resource.findFirst({
      where: { topicId, url: r.url, userId: null },
    });
    if (!existing) {
      await prisma.resource.create({
        data: {
          topicId,
          userId: null,
          name: r.name,
          description: r.description,
          url: r.url,
          category: r.category,
          difficulty: r.difficulty,
          durationMinutes: r.durationMinutes,
          resourceType: r.resourceType,
          isOfficial: true,
        },
      });
    }
  }

  // 5. Assessments & Questions
  for (const a of ASSESSMENTS_SEED) {
    const topicId = a.topicSlug ? topicIdBySlug.get(a.topicSlug) ?? null : null;
    const assessment = await prisma.assessment.upsert({
      where: { slug: a.slug },
      update: {
        topicId,
        title: a.title,
        description: a.description,
        type: a.type,
        difficulty: a.difficulty,
        timeLimitMinutes: a.timeLimitMinutes,
        passPercent: a.passPercent,
        xpReward: a.xpReward,
      },
      create: {
        slug: a.slug,
        topicId,
        title: a.title,
        description: a.description,
        type: a.type,
        difficulty: a.difficulty,
        timeLimitMinutes: a.timeLimitMinutes,
        passPercent: a.passPercent,
        xpReward: a.xpReward,
      },
    });
    for (let qIdx = 0; qIdx < a.questions.length; qIdx++) {
      const q = a.questions[qIdx];
      await prisma.question.upsert({
        where: { assessmentId_order: { assessmentId: assessment.id, order: qIdx + 1 } },
        update: {
          type: q.type,
          prompt: q.prompt,
          options: q.options ?? undefined,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          points: q.points ?? 1,
          externalUrl: q.externalUrl ?? null,
        },
        create: {
          assessmentId: assessment.id,
          order: qIdx + 1,
          type: q.type,
          prompt: q.prompt,
          options: q.options ?? undefined,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          points: q.points ?? 1,
          externalUrl: q.externalUrl ?? null,
        },
      });
    }
  }

  // 6. Project Templates
  for (const p of PROJECT_TEMPLATES_SEED) {
    const existing = await prisma.project.findFirst({
      where: { isTemplate: true, slug: p.slug, userId: null },
    });
    if (!existing) {
      const project = await prisma.project.create({
        data: {
          userId: null,
          slug: p.slug,
          isTemplate: true,
          title: p.title,
          description: p.description,
          difficulty: p.difficulty,
          tier: p.tier,
          technologies: p.technologies,
          xpReward: p.xpReward,
          status: "NOT_STARTED",
        },
      });
      for (let i = 0; i < p.milestones.length; i++) {
        await prisma.projectMilestone.create({
          data: {
            projectId: project.id,
            order: i + 1,
            title: p.milestones[i].title,
            description: p.milestones[i].description,
            isMandatory: p.milestones[i].isMandatory ?? true,
          },
        });
      }
      for (let i = 0; i < p.checklist.length; i++) {
        await prisma.projectChecklistItem.create({
          data: {
            projectId: project.id,
            order: i + 1,
            label: p.checklist[i],
          },
        });
      }
      for (const tSlug of p.prerequisiteTopicSlugs) {
        const topicId = topicIdBySlug.get(tSlug);
        if (topicId) {
          await prisma.projectPrerequisite.upsert({
            where: { projectId_topicId: { projectId: project.id, topicId } },
            update: {},
            create: { projectId: project.id, topicId },
          });
        }
      }
    }
  }

  // 7. System Quests
  for (const q of QUESTS_SEED) {
    await prisma.quest.upsert({
      where: { slug: q.slug },
      update: {
        title: q.title,
        description: q.description,
        cadence: q.cadence,
        category: q.category,
        actionType: q.actionType,
        targetCount: q.targetCount,
        xpReward: q.xpReward,
        topicId: q.topicSlug ? topicIdBySlug.get(q.topicSlug) ?? null : null,
        roadmapId: q.roadmapSlug ? roadmapIdBySlug.get(q.roadmapSlug) ?? null : null,
      },
      create: {
        slug: q.slug,
        title: q.title,
        description: q.description,
        cadence: q.cadence,
        category: q.category,
        actionType: q.actionType,
        targetCount: q.targetCount,
        xpReward: q.xpReward,
        topicId: q.topicSlug ? topicIdBySlug.get(q.topicSlug) ?? null : null,
        roadmapId: q.roadmapSlug ? roadmapIdBySlug.get(q.roadmapSlug) ?? null : null,
      },
    });
  }

  // 8. Achievements
  for (const ach of ACHIEVEMENTS_SEED) {
    await prisma.achievement.upsert({
      where: { slug: ach.slug },
      update: ach,
      create: ach,
    });
  }

  console.log(
    `Seed complete: ${ROADMAPS_SEED.length} roadmaps, ${allSlugs.size} topics, ${RESOURCES_SEED.length} resources, ${ASSESSMENTS_SEED.length} assessments, ${PROJECT_TEMPLATES_SEED.length} project templates, ${QUESTS_SEED.length} quests, ${ACHIEVEMENTS_SEED.length} achievements.`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
