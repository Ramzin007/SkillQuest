import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleHelp, Clock, Lock, Trophy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AssessmentsPage() {
  const user = await requireUser();
  const [assessments, attempts, topicStates] = await Promise.all([
    prisma.assessment.findMany({
      where: { isPublished: true },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            module: { select: { roadmap: { select: { title: true, slug: true, accentColor: true } } } },
          },
        },
        _count: { select: { questions: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId: user.id },
      orderBy: { submittedAt: "desc" },
    }),
    evaluateAllTopicStatesForUser(user.id),
  ]);

  const byAssessment = new Map<string, { attempts: number; best: number; passed: boolean }>();
  for (const att of attempts) {
    const cur = byAssessment.get(att.assessmentId) ?? { attempts: 0, best: 0, passed: false };
    cur.attempts++;
    cur.best = Math.max(cur.best, att.scorePercent);
    if (att.passed) cur.passed = true;
    byAssessment.set(att.assessmentId, cur);
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow mb-1.5">Knowledge Trials</div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Assessments</h1>
        <p className="mt-1 text-sm text-[#8a94a3]">
          Server-graded timed checkpoints and coding submissions. Pass with the target score to unlock progression and earn XP once.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {assessments.map((a) => {
          const stat = byAssessment.get(a.id);
          const locked = a.topicId ? topicStates.get(a.topicId)?.status === "LOCKED" : false;
          return (
            <div
              key={a.id}
              className={`card-surface p-5 flex flex-col justify-between gap-4 ${
                locked ? "opacity-70" : "hover:border-lineStrong transition-colors"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={stat?.passed ? "emerald" : locked ? "default" : "amber"}>
                      {stat?.passed ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : locked ? (
                        <Lock className="h-3 w-3" />
                      ) : (
                        <CircleHelp className="h-3 w-3" />
                      )}
                      {stat?.passed ? "Passed" : locked ? "Locked" : a.type}
                    </Badge>
                    <Badge>{a.difficulty}</Badge>
                  </div>
                  <span className="font-mono text-xs font-semibold text-lime">+{a.xpReward} XP</span>
                </div>

                <h2 className="mt-3 text-lg font-semibold text-white">{a.title}</h2>
                <p className="mt-1 text-xs text-[#8a94a3] leading-relaxed">{a.description}</p>
                {a.topic && (
                  <p className="mt-2 text-[11px] text-[#7c8796]">
                    Linked to <span className="text-[#c8d2de]">{a.topic.module.roadmap.title}</span> ·{" "}
                    {a.topic.title}
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-line">
                <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#8a94a3]">
                  <span>{a._count.questions} questions</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {a.timeLimitMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3 w-3" /> Pass {a.passPercent}%
                  </span>
                  {stat && (
                    <span className="ml-auto text-white">
                      Best {stat.best}% ({stat.attempts}x)
                    </span>
                  )}
                </div>

                {locked ? (
                  <Link
                    href={a.topic ? `/roadmaps/${a.topic.module.roadmap.slug}` : "/roadmaps"}
                    className="inline-flex w-full h-9 items-center justify-center gap-2 rounded-lg border border-line bg-[#0b0e14] text-xs font-medium text-[#8a94a3] hover:text-white"
                  >
                    <Lock className="h-3.5 w-3.5" /> Complete prerequisites to unlock
                  </Link>
                ) : (
                  <Link
                    href={`/assessments/${a.id}`}
                    className="inline-flex w-full h-9 items-center justify-center gap-2 rounded-lg bg-[#18202c] border border-line text-xs font-semibold text-white hover:bg-lime hover:text-[#0f1308] hover:border-lime transition-all"
                  >
                    {stat?.passed ? "Review / Retake" : "Start Assessment"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
