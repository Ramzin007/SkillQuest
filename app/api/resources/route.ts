import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { resourceSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function GET(req: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") ?? undefined;
    const topicId = searchParams.get("topicId") ?? undefined;

    const resources = await prisma.resource.findMany({
      where: {
        OR: [{ userId: null }, { userId: user.id }],
        ...(category ? { category } : {}),
        ...(topicId ? { topicId } : {}),
      },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            slug: true,
            module: { select: { roadmap: { select: { title: true, slug: true, accentColor: true } } } },
          },
        },
        progress: {
          where: { userId: user.id },
          select: { completed: true, isBookmarked: true, completedAt: true },
        },
      },
      orderBy: [{ isOfficial: "desc" }, { category: "asc" }, { name: "asc" }],
    });

    return NextResponse.json({
      resources: resources.map((r) => ({
        ...r,
        completed: r.progress[0]?.completed ?? false,
        isBookmarked: r.progress[0]?.isBookmarked ?? false,
        canEdit: r.userId === user.id,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const data = resourceSchema.parse(body);

    const topic = await prisma.topic.findUnique({
      where: { id: data.topicId },
      select: {
        id: true,
        slug: true,
        title: true,
        module: { select: { roadmap: { select: { slug: true, title: true } } } },
      },
    });
    if (!topic) {
      return NextResponse.json({ error: "Selected topic not found." }, { status: 404 });
    }

    const created = await prisma.resource.create({
      data: {
        ...data,
        userId: user.id,
        isOfficial: false,
      },
    });
    return NextResponse.json(
      {
        resource: {
          ...created,
          topicTitle: topic.title,
          topicSlug: topic.slug,
          roadmapTitle: topic.module.roadmap.title,
          roadmapSlug: topic.module.roadmap.slug,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
