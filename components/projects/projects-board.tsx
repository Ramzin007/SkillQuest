"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, ProgressBar, Select, Textarea } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/gamification/xp-toast";

export interface ProjectSummary {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  tier: string;
  technologies: string[];
  xpReward: number;
  status: string;
  unlocked: boolean;
  missingCount: number;
  milestonesDone: number;
  milestonesTotal: number;
  progressPercent: number;
  isStarter: boolean;
}

export function ProjectsBoard({
  initialProjects,
  topics,
}: {
  initialProjects: ProjectSummary[];
  topics: { id: string; label: string }[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [projects, setProjects] = useState(initialProjects);
  const [open, setOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProjectSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    difficulty: "INTERMEDIATE",
    tier: "MINI",
    technologies: "Python, FastAPI",
    milestonesText: "Design architecture\nImplement core feature\nWrite tests & deploy",
    prereqId: "",
  });

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const milestones = form.milestonesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title) => ({ title, description: "", isMandatory: true }));
    const technologies = form.technologies
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        difficulty: form.difficulty,
        tier: form.tier,
        technologies,
        milestones,
        prerequisiteTopicIds: form.prereqId ? [form.prereqId] : [],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ kind: "error", title: data.error ?? "Could not create project" });
      return;
    }
    notify({ kind: "info", title: "Project created!" });
    setOpen(false);
    router.refresh();
    setProjects((prev) => [
      ...prev,
      {
        id: data.project.id,
        title: data.project.title,
        description: data.project.description,
        difficulty: data.project.difficulty,
        tier: data.project.tier,
        technologies: data.project.technologies,
        xpReward: data.project.xpReward,
        status: form.prereqId ? "LOCKED" : "NOT_STARTED",
        unlocked: !form.prereqId,
        missingCount: form.prereqId ? 1 : 0,
        milestonesDone: 0,
        milestonesTotal: milestones.length,
        progressPercent: 0,
        isStarter: false,
      },
    ]);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${pendingDelete.id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== pendingDelete.id));
        notify({ kind: "info", title: "Custom project removed" });
      }
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">Portfolio Boss Battles</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Projects</h1>
          <p className="mt-1 text-sm text-[#8a94a3]">
            Build real portfolio projects unlocked by your roadmap progress. Complete all mandatory milestones and self-evaluation to claim XP.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <div
            key={p.id}
            className={`card-surface p-5 flex flex-col justify-between gap-4 ${
              p.status === "COMPLETED"
                ? "border-emerald-500/35 bg-[#0d1612]"
                : p.status === "LOCKED"
                  ? "opacity-80"
                  : "hover:border-lineStrong transition-colors"
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      p.status === "COMPLETED"
                        ? "emerald"
                        : p.status === "LOCKED"
                          ? "default"
                          : p.status === "REVIEW_PENDING"
                            ? "amber"
                            : "blue"
                    }
                  >
                    {p.status === "LOCKED" ? (
                      <Lock className="h-3 w-3" />
                    ) : p.status === "COMPLETED" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : null}
                    {p.status.replace("_", " ")}
                  </Badge>
                  <Badge variant="violet">{p.tier === "MINI" ? "Mini Project" : "Major Project"}</Badge>
                  <Badge>{p.difficulty}</Badge>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-semibold text-lime">+{p.xpReward} XP</span>
                  {!p.isStarter && (
                    <button
                      onClick={() => setPendingDelete(p)}
                      className="text-[#8d99c7] hover:text-rose-300"
                      aria-label="Delete project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <h2 className="mt-3 text-lg font-semibold text-white">{p.title}</h2>
              <p className="mt-1 text-xs text-[#8a94a3] leading-relaxed">{p.description}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-line bg-[#0b0e14] px-2 py-0.5 font-mono text-[10px] text-[#b8c3d1]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-line">
              <div>
                <div className="flex justify-between font-mono text-[11px] text-[#7c8796] mb-1.5">
                  <span>
                    {p.unlocked
                      ? `${p.milestonesDone} / ${p.milestonesTotal} milestones`
                      : `Locked · ${p.missingCount} prereq(s) incomplete`}
                  </span>
                  <span>{p.progressPercent}%</span>
                </div>
                <ProgressBar
                  value={p.progressPercent}
                  color={p.status === "COMPLETED" ? "#34d399" : p.unlocked ? "#c6f36b" : "#4b5563"}
                />
              </div>

              <Link
                href={`/projects/${p.id}`}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-line bg-[#161d28] text-xs font-semibold text-white hover:bg-lime hover:text-[#0f1308] hover:border-lime transition-all"
              >
                {p.unlocked ? "Open Workspace" : "Inspect Prerequisites"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <form
            onSubmit={createProject}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg card-surface p-6 space-y-4 border-lineStrong max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create Custom Project</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-[#7c8796] hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Project Title</label>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Resume Screening NLP API" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Description</label>
              <Textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Tier</label>
                <Select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
                  <option value="MINI">Mini (+200 XP)</option>
                  <option value="MAJOR">Major (+500 XP)</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Difficulty</label>
                <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </Select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Technologies (comma-separated)</label>
              <Input required value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Milestones (one per line)</label>
              <Textarea required value={form.milestonesText} onChange={(e) => setForm({ ...form, milestonesText: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Prerequisite Topic (optional)</label>
              <Select value={form.prereqId} onChange={(e) => setForm({ ...form, prereqId: e.target.value })}>
                <option value="">None (unlocked immediately)</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </Select>
            </div>
            <Button type="submit" className="w-full">Create Project</Button>
          </form>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete custom project?"
        description={`This will permanently delete "${pendingDelete?.title ?? ""}" and all of its milestones.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
