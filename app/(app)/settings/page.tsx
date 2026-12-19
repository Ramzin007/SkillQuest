import { ensureUserProfile, requireUser } from "@/lib/auth/session";
import { SettingsForm } from "@/components/settings/settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await ensureUserProfile(user.id, user.name ?? "Adventurer");

  return (
    <SettingsForm
      initial={{
        username: profile.username,
        bio: profile.bio ?? "",
        careerGoal: profile.careerGoal,
        targetRole: profile.targetRole,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        timezone: profile.timezone || "Asia/Kolkata",
        avatarUrl: profile.avatarUrl ?? "",
      }}
      email={user.email ?? ""}
    />
  );
}
