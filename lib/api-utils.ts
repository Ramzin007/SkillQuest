import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { BadRequestError, ForbiddenError, UnauthorizedError } from "@/lib/auth/session";

export function handleApiError(err: unknown) {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  if (err instanceof ForbiddenError) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }
  if (err instanceof BadRequestError) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: err.flatten().fieldErrors },
      { status: 400 }
    );
  }
  if (err && typeof err === "object" && "name" in err && err.name === "PrismaClientInitializationError") {
    return NextResponse.json(
      { error: "Database unreachable. Check your network/DNS connection to Neon PostgreSQL." },
      { status: 503 }
    );
  }
  console.error("[SkillQuest API Error]", err);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}
