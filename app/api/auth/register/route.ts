import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators/schemas";
import { ensureUserStarterProjects } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        name: data.username,
        passwordHash,
        profile: {
          create: {
            username: data.username,
            level: 1,
            totalXp: 0,
            rank: "Novice",
            streak: 0,
            longestStreak: 0,
          },
        },
      },
      select: { id: true, email: true, name: true },
    });

    await ensureUserStarterProjects(user.id);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
