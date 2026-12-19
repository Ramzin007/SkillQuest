import Link from "next/link";
import { Briefcase, Flame, ShieldCheck, Target, Trophy, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureUserProfile, requireUser } from "@/lib/auth/session";
import { evaluateAllTopicStatesForUser } from "@/lib/engines/dependency";
import { getLevelProgress } from "@/lib/engines/gamification";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/controls";

export const dynamic = "force-dynamic";

const RANKS = [
  { name: "Novice", levels: "Lv 1–2" },
  { name: "Apprentice", levels: "Lv 3–4" },
  { name: "Builder", levels: "Lv 5–7" },
  { name: "Engineer", levels: "Lv 8–10" },
  { name: "ML Practitioner", levels: "Lv 11–14" },
  { name: "AI Specialist", levels: "Lv 15–19" },
  { name: "Senior AI Architect", levels: "Lv 20–24" },
  { name: "Grandmaster", levels: "Lv 25+" },
];

const HIRING_PILLARS = [
  {
    key: "ai",
    label: "AI & ML Core",
    color: "#c6f36b",
    slugs: ["python-programming", "mathematics-for-ai", "machine-learning", "deep-learning", "generative-ai", "ai-agents"],
  },
  {
    key: "dsa",
    label: "DSA & Coding Interviews",
    color: "#f7c957",
    slugs: ["data-structures-algorithms"],
  },
  {
    key: "cs",
    label: "CS Fundamentals & Design",
    color: "#91a5ff",
    slugs: ["computer-science-fundamentals"],
  },
  {
    key: "prod",
    label: "Production, Cloud & Mobile",
    color: "#63d2ff",
    slugs: ["production-ai-engineering", "cloud-and-devops", "flutter-development"],
  },
];

export default async function ProfilePage() {
  const user = await requireUser();
  const [
    profile,
    roadmaps,
    topicStates,
    completedQuests,
    completedProjects,
    totalProjects,
    achievements,
    passedAssessments,
    totalAssessments,
  ] = await Promise.all([
    ensureUserProfile(user.id, user.name ?? "Adventurer"),
    prisma.roadmap.findMany({
      include: { modules: { include: { topics: { select: { id: true } } } } },
    }),
    evaluateAllTopicStatesForUser(user.id),
    prisma.questProgress.count({ where: { userId: user.id, completed: true } }),
    prisma.project.count({ where: { userId: user.id, isTemplate: false, status: "COMPLETED" } }),
    prisma.project.count({ where: { userId: user.id, isTemplate: false } }),
    prisma.userAchievement.count({ where: { userId: user.id } }),
    prisma.assessmentAttempt.findMany({
      where: { userId: user.id, passed: true },
      distinct: ["assessmentId"],
      select: { assessmentId: true },
    }),
    prisma.assessment.count({ where: { isPublished: true } }),
  ]);

  let totalTopics = 0;
  let completedTopics = 0;
  const roadmapBySlug = new Map<string, { done: number; total: number }>();

  for (const rm of roadmaps) {
    const ids = rm.modules.flatMap((m) => m.topics.map((t) => t.id));
    const done = ids.filter((id) => topicStates.get(id)?.status === "COMPLETED").length;
    roadmapBySlug.set(rm.slug, { done, total: ids.length });
    totalTopics += ids.length;
    completedTopics += done;
  }

  const pillarStats = HIRING_PILLARS.map((pillar) => {
    let done = 0;
    let total = 0;
    for (const slug of pillar.slugs) {
      const r = roadmapBySlug.get(slug);
      if (r) {
        done += r.done;
        total += r.total;
      }
    }
    return {
      ...pillar,
      done,
      total,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  const lvl = getLevelProgress(profile.totalXp);
  const overallPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="card-surface p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-lime/40 bg-[#1a2617] text-3xl font-bold text-lime overflow-hidden">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt={profile.username} className="h-full w-full object-cover" />
          ) : (
            (profile.username[0] ?? "A").toUpperCase()
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-white">{profile.username}</h1>
            <Badge variant="lime">{lvl.rank}</Badge>
            <Badge variant="blue">Lv {lvl.level}</Badge>
          </div>
          <p className="mt-1 text-sm text-[#8a94a3]">{profile.careerGoal}</p>
          {profile.bio && <p className="mt-1.5 text-xs text-[#9aa5b5]">{profile.bio}</p>}
          <div className="mt-4">
            <div className="flex justify-between font-mono text-xs text-[#8a94a3] mb-1.5">
              <span>{profile.totalXp.toLocaleString()} XP total</span>
              <span>{lvl.xpToNext.toLocaleString()} XP to Level {lvl.level + 1}</span>
            </div>
            <ProgressBar value={lvl.percent} height="h-2" />
          </div>
        </div>
        <Link
          href="/settings"
          className="rounded-lg border border-line bg-[#161c26] px-4 py-2 text-xs font-medium text-white hover:border-lime/40"
        >
          Edit Profile
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total XP", value: profile.totalXp.toLocaleString(), icon: Zap, color: "text-lime" },
          { label: "Streak", value: `${profile.streak}d`, icon: Flame, color: "text-[#f4aa72]" },
          { label: "Quests Done", value: completedQuests, icon: Target, color: "text-[#91a5ff]" },
          { label: "Achievements", value: achievements, icon: Trophy, color: "text-[#b49aff]" },
        ].map((s) => (
          <div key={s.label} className="card-surface p-4">
            <div className="flex items-center justify-between text-xs text-[#7c8796]">
              <span>{s.label}</span>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Career & Interview Readiness Pillars */}
      <div className="card-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="eyebrow">Placement & Internship Preparation</div>
            <h2 className="mt-1 text-lg font-bold text-white inline-flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-lime" /> Interview & Career Readiness
            </h2>
          </div>
          <Badge variant="lime">{overallPercent}% overall</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pillarStats.map((pillar) => (
            <div key={pillar.key} className="rounded-xl border border-line bg-[#0b0e14] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{pillar.label}</span>
                <span className="font-mono text-[#9aa5b5]">
                  {pillar.done}/{pillar.total} ({pillar.percent}%)
                </span>
              </div>
              <ProgressBar value={pillar.percent} color={pillar.color} height="h-2" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-line text-xs">
          <Link href="/assessments" className="rounded-lg border border-line bg-[#0b0e14] p-3 hover:border-lime/40 transition-colors">
            <p className="text-[#7c8796]">Assessments Passed</p>
            <p className="mt-1 font-mono text-base font-bold text-white">
              {passedAssessments.length} / {totalAssessments}
            </p>
          </Link>
          <Link href="/projects" className="rounded-lg border border-line bg-[#0b0e14] p-3 hover:border-lime/40 transition-colors">
            <p className="text-[#7c8796]">Portfolio Projects Shipped</p>
            <p className="mt-1 font-mono text-base font-bold text-white">
              {completedProjects} / {Math.max(4, totalProjects)}
            </p>
          </Link>
        </div>
      </div>

      <div className="card-surface p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="eyebrow">Rank Ladder</span>
          <ShieldCheck className="h-4 w-4 text-lime" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {RANKS.map((r) => {
            const current = r.name === lvl.rank;
            return (
              <div
                key={r.name}
                className={`rounded-lg border px-3 py-2 text-xs ${
                  current
                    ? "border-lime/50 bg-lime/10 text-lime font-semibold"
                    : "border-line bg-[#0b0e14] text-[#8a94a3]"
                }`}
              >
                <p>{r.name}</p>
                <p className="font-mono text-[10px] opacity-75">{r.levels}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
