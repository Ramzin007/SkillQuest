import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Lock, Unlock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/controls";

export const dynamic = "force-dynamic";

export default async function RoadmapsPage() {
  const user = await requireUser();
  const [roadmaps, stateMap] = await Promise.all([
    prisma.roadmap.findMany({
      orderBy: { order: "asc" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: { topics: { select: { id: true } } },
        },
      },
    }),
    evaluateAllTopicStatesForUser(user.id),
  ]);

  const enriched = roadmaps.map((rm) => {
    const ids = rm.modules.flatMap((m) => m.topics.map((t) => t.id));
    let completed = 0;
    let unlocked = 0;
    let locked = 0;
    for (const id of ids) {
      const s = stateMap.get(id)?.status ?? "AVAILABLE";
      if (s === "COMPLETED") completed++;
      else if (s === "LOCKED") locked++;
      else unlocked++;
    }
    return {
      ...rm,
      total: ids.length,
      completed,
      unlocked,
      locked,
      percent: ids.length > 0 ? Math.round((completed / ids.length) * 100) : 0,
    };
  });

  const totalNodes = enriched.reduce((sum, r) => sum + r.total, 0);
  const doneNodes = enriched.reduce((sum, r) => sum + r.completed, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">Career Curriculum</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            My Roadmaps
          </h1>
          <p className="mt-1 text-sm text-[#8a94a3]">
            11 independent skill tracks linked by server-validated cross-roadmap prerequisites.
          </p>
        </div>
        <div className="card-surface px-4 py-2.5 flex items-center gap-4 text-xs">
          <div>
            <p className="text-[#7c8796]">Mastered</p>
            <p className="font-mono text-sm font-semibold text-lime">
              {doneNodes} / {totalNodes}
            </p>
          </div>
          <div className="h-7 w-px bg-line" />
          <div>
            <p className="text-[#7c8796]">Roadmaps</p>
            <p className="font-mono text-sm font-semibold text-white">{enriched.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {enriched.map((rm) => (
          <Link
            key={rm.id}
            href={`/roadmaps/${rm.slug}`}
            className="group card-surface p-5 flex flex-col hover:border-lineStrong hover:bg-panelHover transition-all"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold shrink-0"
                  style={{ color: rm.accentColor, backgroundColor: `${rm.accentColor}1a` }}
                >
                  {rm.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-[#7c8796]">
                      TRACK {rm.code}
                    </span>
                    <Badge>{rm.category}</Badge>
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-white group-hover:text-lime transition-colors">
                    {rm.title}
                  </h2>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#8a94a3] line-clamp-2">
              {rm.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-[#8a94a3] font-mono">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> {rm.completed}
              </span>
              <span className="inline-flex items-center gap-1 text-[#b7c4ff]">
                <Unlock className="h-3.5 w-3.5" /> {rm.unlocked} open
              </span>
              <span className="inline-flex items-center gap-1 text-[#6e7a8c]">
                <Lock className="h-3.5 w-3.5" /> {rm.locked} locked
              </span>
              <span className="inline-flex items-center gap-1 ml-auto">
                <Clock className="h-3.5 w-3.5" /> ~{rm.estimatedHours}h
              </span>
            </div>

            <div className="mt-auto pt-4">
              <ProgressBar value={rm.percent} color={rm.accentColor} />
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="font-mono text-[#7c8796]">
                  {rm.percent}% · {rm.completed}/{rm.total} topics
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#d8e1ec] group-hover:text-lime">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
