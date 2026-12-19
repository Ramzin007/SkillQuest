"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Lock, Mail, Sparkles, User } from "lucide-react";
import { registerSchema } from "@/lib/validators/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/controls";
import type { z } from "zod";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterValues) => {
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not create account.");
      return;
    }

    const signed = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    if (signed?.error) {
      router.push("/login");
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-ink bg-rpg-grid flex items-center justify-center p-4">
      <div className="w-full max-w-md card-surface p-7 sm:p-8">
        <div className="flex items-center gap-2.5 mb-7">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-[#0f1308] shadow-glowLime">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-white">skillquest</p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#7c8796]">
              Start Your Campaign
            </p>
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white">Create your player</h1>
        <p className="mt-1.5 text-sm text-[#8a94a3]">
          11 career roadmaps, 147 skill nodes, assessments, quests, and portfolio builds await.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-[#637082]" />
              <Input placeholder="e.g. NeuralKnight" className="pl-9" {...register("username")} />
            </div>
            {errors.username && (
              <p className="mt-1 text-xs text-rose-300">{errors.username.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#637082]" />
              <Input
                type="email"
                placeholder="you@example.com"
                className="pl-9"
                {...register("email")}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-rose-300">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b8c2cf]">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#637082]" />
              <Input
                type="password"
                placeholder="Minimum 8 characters"
                className="pl-9"
                {...register("password")}
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-rose-300">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full h-10">
            {isSubmitting ? "Forging profile..." : "Create Profile & Begin"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#8a94a3]">
          Already have a profile?{" "}
          <Link href="/login" className="font-semibold text-lime hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
