import { prisma } from "@/lib/prisma";
import { ensureUserProfile, requireUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const [profile, roadmapCount] = await Promise.all([
    ensureUserProfile(user.id, user.name ?? "Adventurer"),
    prisma.roadmap.count(),
  ]);

  return (
    <AppShell
      player={{
        username: profile.username,
        email: user.email ?? "",
        level: profile.level,
        rank: profile.rank,
        totalXp: profile.totalXp,
        streak: profile.streak,
        avatarUrl: profile.avatarUrl,
        roadmapCount,
      }}
    >
      {children}
    </AppShell>
  );
}
