import { Award, Lock, Trophy, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { formatRelativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const RARITY_VARIANT: Record<string, "default" | "blue" | "violet" | "amber"> = {
  COMMON: "default",
  RARE: "blue",
  EPIC: "violet",
  LEGENDARY: "amber",
};

export default async function AchievementsPage() {
  const user = await requireUser();
  const [achievements, unlockedRows, xpHistory] = await Promise.all([
    prisma.achievement.findMany({ orderBy: [{ rarity: "asc" }, { xpReward: "asc" }] }),
    prisma.userAchievement.findMany({ where: { userId: user.id } }),
    prisma.xPTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  const unlockedMap = new Map(unlockedRows.map((u) => [u.achievementId, u.unlockedAt]));
  const totalFromHistory = xpHistory.reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">Trophy Cabinet</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Achievements</h1>
          <p className="mt-1 text-sm text-[#8a94a3]">
            Badges unlock automatically when server-verified milestones are crossed.
          </p>
        </div>
        <div className="card-surface px-4 py-2.5 flex items-center gap-4 text-xs">
          <div>
            <p className="text-[#7c8796]">Unlocked</p>
            <p className="font-mono text-sm font-semibold text-lime">
              {unlockedRows.length} / {achievements.length}
            </p>
          </div>
          <div className="h-7 w-px bg-line" />
          <div>
            <p className="text-[#7c8796]">Recent XP</p>
            <p className="font-mono text-sm font-semibold text-white">
              {totalFromHistory.toLocaleString()} XP
            </p>
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {achievements.map((a) => {
          const unlockedAt = unlockedMap.get(a.id);
          return (
            <div
              key={a.id}
              className={`card-surface p-5 flex items-start gap-3.5 ${
                unlockedAt ? "border-lime/35 bg-[#12170e]" : "opacity-65"
              }`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  unlockedAt ? "bg-lime/15 text-lime" : "bg-[#1a202c] text-[#5e6a7c]"
                }`}
              >
                {unlockedAt ? <Trophy className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={RARITY_VARIANT[a.rarity] ?? "default"}>{a.rarity}</Badge>
                  <span className="font-mono text-[11px] text-lime">+{a.xpReward} XP</span>
                </div>
                <h2 className="mt-2 text-sm font-semibold text-white">{a.title}</h2>
                <p className="mt-0.5 text-xs text-[#8a94a3]">{a.description}</p>
                <p className="mt-2 font-mono text-[10px] text-[#6d798b]">
                  {unlockedAt
                    ? `Unlocked ${formatRelativeDate(unlockedAt)}`
                    : `Target: ${a.criteriaValue} (${a.criteriaType.replace(/_/g, " ").toLowerCase()})`}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="card-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="eyebrow">Immutable Audit Log</div>
            <h2 className="mt-1 text-lg font-bold text-white">Complete XP History</h2>
          </div>
          <Badge variant="lime">
            <Zap className="h-3 w-3" /> Server-verified
          </Badge>
        </div>

        {xpHistory.length === 0 ? (
          <div className="rounded-lg border border-line bg-[#0b0e14] p-6 text-center text-xs text-[#7c8796]">
            No XP transactions recorded yet. Complete a topic, quest, or assessment to earn your first reward.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-wider text-[#7c8796]">
                  <th className="py-2.5 pr-4">Activity</th>
                  <th className="py-2.5 pr-4">Source</th>
                  <th className="py-2.5 pr-4">When</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {xpHistory.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-4 text-white font-medium">{tx.description}</td>
                    <td className="py-3 pr-4">
                      <Badge>
                        <Award className="h-3 w-3" />
                        {tx.sourceType.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-[#7c8796]">{formatRelativeDate(tx.createdAt)}</td>
                    <td className="py-3 text-right font-mono font-semibold text-lime">
                      +{tx.amount} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
