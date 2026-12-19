import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureUserProfile, requireApiUser } from "@/lib/auth/session";
import { profileUpdateSchema } from "@/lib/validators/schemas";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireApiUser();
    const profile = await ensureUserProfile(user.id, user.name ?? "Adventurer");
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const data = profileUpdateSchema.parse(body);

    const profile = await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        username: data.username,
        bio: data.bio || null,
        careerGoal: data.careerGoal,
        targetRole: data.targetRole,
        dailyGoalMinutes: data.dailyGoalMinutes,
        timezone: data.timezone || "Asia/Kolkata",
        avatarUrl: data.avatarUrl || null,
      },
      create: {
        userId: user.id,
        username: data.username,
        bio: data.bio || null,
        careerGoal: data.careerGoal,
        targetRole: data.targetRole,
        dailyGoalMinutes: data.dailyGoalMinutes,
        timezone: data.timezone || "Asia/Kolkata",
        avatarUrl: data.avatarUrl || null,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { name: data.username },
    });

    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
