import { notFound } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { checkTopicAccessForUser } from "@/lib/engines/dependency";
import { AssessmentRunner } from "@/components/assessments/assessment-runner";

export const dynamic = "force-dynamic";

export default async function AssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  // NEVER select correctAnswer here — grading happens strictly server-side on submit!
  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          order: true,
          type: true,
          prompt: true,
          options: true,
          points: true,
          externalUrl: true,
        },
      },
      topic: {
        select: {
          id: true,
          title: true,
          module: { select: { roadmap: { select: { slug: true, title: true } } } },
        },
      },
      attempts: {
        where: { userId: user.id },
        orderBy: { submittedAt: "desc" },
        take: 10,
        select: {
          id: true,
          scorePercent: true,
          correctCount: true,
          totalCount: true,
          passed: true,
          submittedAt: true,
        },
      },
    },
  });

  if (!assessment || !assessment.isPublished) notFound();

  if (assessment.topicId) {
    const access = await checkTopicAccessForUser(user.id, assessment.topicId);
    if (access.status === "LOCKED" && access.missingPrerequisites.length > 0) {
      return (
        <div className="max-w-lg mx-auto card-surface p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Assessment Locked</h1>
          <p className="text-sm text-[#8a94a3]">
            Complete the following prerequisite topics before attempting{" "}
            <strong className="text-white">{assessment.title}</strong>:
          </p>
          <ul className="space-y-2 text-left">
            {access.missingPrerequisites.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/roadmaps/${p.roadmapSlug}?topic=${p.slug}`}
                  className="block rounded-lg border border-line bg-[#0b0e14] px-3 py-2 text-xs text-white hover:border-lime/40"
                >
                  {p.title} <span className="text-[#7c8796]">· {p.roadmapTitle}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      );
    }
  }

  return (
    <AssessmentRunner
      assessment={{
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        difficulty: assessment.difficulty,
        timeLimitMinutes: assessment.timeLimitMinutes,
        passPercent: assessment.passPercent,
        xpReward: assessment.xpReward,
        roadmapSlug: assessment.topic?.module.roadmap.slug ?? null,
        roadmapTitle: assessment.topic?.module.roadmap.title ?? null,
      }}
      questions={assessment.questions.map((q) => ({
        id: q.id,
        order: q.order,
        type: q.type,
        prompt: q.prompt,
        options: Array.isArray(q.options) ? (q.options as string[]) : null,
        points: q.points,
        externalUrl: q.externalUrl,
      }))}
      initialAttempts={assessment.attempts.map((a) => ({
        id: a.id,
        scorePercent: a.scorePercent,
        correctCount: a.correctCount,
        totalCount: a.totalCount,
        passed: a.passed,
        submittedAt: a.submittedAt?.toISOString() ?? null,
      }))}
    />
  );
}
