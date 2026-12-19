import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id: resourceId } = await context.params;

    const resource = await prisma.resource.findFirst({
      where: { id: resourceId, OR: [{ userId: null }, { userId: user.id }] },
      select: { id: true },
    });
    if (!resource) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const existing = await prisma.resourceProgress.findUnique({
      where: { userId_resourceId: { userId: user.id, resourceId } },
    });
    const nextBookmarked = !(existing?.isBookmarked ?? false);

    const updated = await prisma.resourceProgress.upsert({
      where: { userId_resourceId: { userId: user.id, resourceId } },
      update: { isBookmarked: nextBookmarked },
      create: {
        userId: user.id,
        resourceId,
        completed: false,
        isBookmarked: nextBookmarked,
      },
    });

    return NextResponse.json({ isBookmarked: updated.isBookmarked });
  } catch (err) {
    return handleApiError(err);
  }
}
