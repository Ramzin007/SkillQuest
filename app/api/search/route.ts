import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";

export async function GET(req: Request) {
  try {
    const user = await requireApiUser();
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
    if (q.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const [roadmaps, topics, resources, assessments, projects] = await Promise.all([
      prisma.roadmap.findMany({
        where: { title: { contains: q, mode: "insensitive" } },
        select: { slug: true, title: true, category: true },
        take: 4,
      }),
      prisma.topic.findMany({
        where: { title: { contains: q, mode: "insensitive" } },
        select: {
          slug: true,
          title: true,
          module: { select: { roadmap: { select: { slug: true, title: true } } } },
        },
        take: 6,
      }),
      prisma.resource.findMany({
        where: {
          OR: [{ userId: null }, { userId: user.id }],
          name: { contains: q, mode: "insensitive" },
        },
        select: { id: true, name: true, url: true, category: true },
        take: 4,
      }),
      prisma.assessment.findMany({
        where: { title: { contains: q, mode: "insensitive" }, isPublished: true },
        select: { id: true, title: true },
        take: 4,
      }),
      prisma.project.findMany({
        where: { userId: user.id, title: { contains: q, mode: "insensitive" } },
        select: { id: true, title: true },
        take: 4,
      }),
    ]);

    const results = [
      ...roadmaps.map((r) => ({ type: "Roadmap", title: r.title, subtitle: r.category, href: `/roadmaps/${r.slug}` })),
      ...topics.map((t) => ({
        type: "Topic",
        title: t.title,
        subtitle: t.module.roadmap.title,
        href: `/roadmaps/${t.module.roadmap.slug}?topic=${t.slug}`,
      })),
      ...assessments.map((a) => ({ type: "Assessment", title: a.title, subtitle: "Timed check", href: `/assessments/${a.id}` })),
      ...projects.map((p) => ({ type: "Project", title: p.title, subtitle: "Portfolio", href: `/projects/${p.id}` })),
      ...resources.map((r) => ({ type: "Resource", title: r.name, subtitle: r.category, href: r.url, external: true })),
    ];

    return NextResponse.json({ results });
  } catch (err) {
    return handleApiError(err);
  }
}
