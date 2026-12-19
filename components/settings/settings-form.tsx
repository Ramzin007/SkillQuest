"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import type { z } from "zod";
import { profileUpdateSchema } from "@/lib/validators/schemas";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/controls";
import { useToast } from "@/components/gamification/xp-toast";

type SettingsInput = z.input<typeof profileUpdateSchema>;
type SettingsOutput = z.output<typeof profileUpdateSchema>;

export function SettingsForm({
  initial,
  email,
}: {
  initial: SettingsOutput;
  email: string;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SettingsInput, unknown, SettingsOutput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: initial,
  });

  const onSubmit = async (values: SettingsOutput) => {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ kind: "error", title: data.error ?? "Failed to update settings" });
      return;
    }
    notify({ kind: "info", title: "Profile settings saved!" });
    router.refresh();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <div className="eyebrow mb-1.5">Player Preferences</div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-sm text-[#8a94a3]">
          Customize your player identity, career objective, and daily study target.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card-surface p-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Account Email</label>
          <Input value={email} disabled />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Username</label>
            <Input {...register("username")} />
            {errors.username && (
              <p className="mt-1 text-xs text-rose-300">{errors.username.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Target Role</label>
            <Input {...register("targetRole")} />
            {errors.targetRole && (
              <p className="mt-1 text-xs text-rose-300">{errors.targetRole.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Career Goal</label>
          <Input {...register("careerGoal")} />
          {errors.careerGoal && (
            <p className="mt-1 text-xs text-rose-300">{errors.careerGoal.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">
              Daily Goal (minutes)
            </label>
            <Input type="number" min={10} max={480} {...register("dailyGoalMinutes")} />
            {errors.dailyGoalMinutes && (
              <p className="mt-1 text-xs text-rose-300">{errors.dailyGoalMinutes.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">
              Timezone (for streaks & daily quests)
            </label>
            <Input placeholder="Asia/Kolkata" {...register("timezone")} />
            {errors.timezone && (
              <p className="mt-1 text-xs text-rose-300">{errors.timezone.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">
            Avatar URL (optional)
          </label>
          <Input placeholder="https://..." {...register("avatarUrl")} />
          {errors.avatarUrl && (
            <p className="mt-1 text-xs text-rose-300">{errors.avatarUrl.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Bio</label>
          <Textarea placeholder="Your background, interests, and mission..." {...register("bio")} />
          {errors.bio && <p className="mt-1 text-xs text-rose-300">{errors.bio.message}</p>}
        </div>

        <Button type="submit" disabled={isSubmitting}>
          <Save className="h-4 w-4" />
          {isSubmitting ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    </div>
  );
}
