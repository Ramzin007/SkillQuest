import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { resourceSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Resource not found or not editable." }, { status: 404 });
    }
    const body = await req.json();
    const data = resourceSchema.parse(body);
    const updated = await prisma.resource.update({
      where: { id },
      data,
    });
    return NextResponse.json({ resource: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Resource not found or cannot be deleted." }, { status: 404 });
    }
    await prisma.resource.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
