import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "@/lib/prisma";

export interface AuthenticatedUser {
  id: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
}

export const getSessionUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    image: session.user.image,
  };
});

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireApiUser(): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }
  return user;
}

export class UnauthorizedError extends Error {
  status = 401;
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class BadRequestError extends Error {
  status = 400;
  constructor(message = "Bad request") {
    super(message);
    this.name = "BadRequestError";
  }
}

export const ensureUserProfile = cache(async (userId: string, fallbackName = "Adventurer") => {
  const existing = await prisma.profile.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.profile.create({
    data: {
      userId,
      username: fallbackName,
      level: 1,
      totalXp: 0,
      rank: "Novice",
      streak: 0,
      longestStreak: 0,
    },
  });
});

/**
 * Lazily clones seeded project templates into user-owned Project records so
 * every user gets isolated milestones, checklist items, repo URLs, and notes.
 * Fast-exits once the user already has all starter projects.
 */
export async function ensureUserStarterProjects(userId: string) {
  const [templateCount, userStarterCount] = await Promise.all([
    prisma.project.count({ where: { isTemplate: true, userId: null } }),
    prisma.project.count({ where: { userId, isTemplate: false, slug: { not: null } } }),
  ]);
  if (templateCount === 0 || userStarterCount >= templateCount) return;

  const templates = await prisma.project.findMany({
    where: { isTemplate: true, userId: null },
    include: {
      milestones: { orderBy: { order: "asc" } },
      checklist: { orderBy: { order: "asc" } },
      prerequisites: true,
    },
  });

  const existingSlugs = new Set(
    (
      await prisma.project.findMany({
        where: { userId, slug: { not: null } },
        select: { slug: true },
      })
    ).map((p) => p.slug!)
  );

  for (const tpl of templates) {
    if (!tpl.slug || existingSlugs.has(tpl.slug)) continue;
    await prisma.project.create({
      data: {
        userId,
        slug: tpl.slug,
        isTemplate: false,
        title: tpl.title,
        description: tpl.description,
        difficulty: tpl.difficulty,
        tier: tpl.tier,
        technologies: tpl.technologies,
        xpReward: tpl.xpReward,
        status: "NOT_STARTED",
        milestones: {
          create: tpl.milestones.map((m) => ({
            title: m.title,
            description: m.description,
            order: m.order,
            isMandatory: m.isMandatory,
          })),
        },
        checklist: {
          create: tpl.checklist.map((c) => ({
            label: c.label,
            order: c.order,
          })),
        },
        prerequisites: {
          create: tpl.prerequisites.map((pr) => ({
            topicId: pr.topicId,
          })),
        },
      },
    });
  }
}
