"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  Lock,
  Save,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, ProgressBar, Textarea } from "@/components/ui/controls";
import { useToast } from "@/components/gamification/xp-toast";

export function ProjectDetail({
  project: initial,
}: {
  project: {
    id: string;
    title: string;
    description: string;
    difficulty: string;
    tier: string;
    technologies: string[];
    githubUrl: string;
    deploymentUrl: string;
    notes: string;
    status: string;
    xpReward: number;
    manualApproved: boolean;
    unlocked: boolean;
    prerequisites: {
      id: string;
      slug: string;
      title: string;
      roadmapTitle: string;
      roadmapSlug: string;
      completed: boolean;
    }[];
    milestones: {
      id: string;
      title: string;
      description: string | null;
      isMandatory: boolean;
      completed: boolean;
    }[];
    checklist: {
      id: string;
      label: string;
      checked: boolean;
    }[];
  };
}) {
  const router = useRouter();
  const { notify, notifyXp } = useToast();
  const [project, setProject] = useState(initial);
  const [saving, setSaving] = useState(false);

  const doneCount = project.milestones.filter((m) => m.completed).length;
  const pct =
    project.milestones.length > 0
      ? Math.round((doneCount / project.milestones.length) * 100)
      : 0;
  const mandatoryDone = project.milestones
    .filter((m) => m.isMandatory)
    .every((m) => m.completed);

  const toggleMilestone = async (milestoneId: string) => {
    const res = await fetch(
      `/api/projects/${project.id}/milestones/${milestoneId}`,
      { method: "POST" }
    );
    const data = await res.json();
    if (!res.ok) {
      notify({ kind: "error", title: data.error ?? "Could not toggle milestone" });
      return;
    }
    setProject((p) => ({
      ...p,
      milestones: p.milestones.map((m) =>
        m.id === milestoneId ? { ...m, completed: data.completed } : m
      ),
    }));
  };

  const toggleChecklist = async (itemId: string, checked: boolean) => {
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checklistItemId: itemId, checklistChecked: checked }),
    });
    if (res.ok) {
      setProject((p) => ({
        ...p,
        checklist: p.checklist.map((c) => (c.id === itemId ? { ...c, checked } : c)),
      }));
    }
  };

  const saveMeta = async (attemptFinalize = false) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubUrl: project.githubUrl,
          deploymentUrl: project.deploymentUrl,
          notes: project.notes,
          manualApproved: project.manualApproved,
          attemptFinalize,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Could not update project" });
        return;
      }
      if (attemptFinalize) {
        setProject((p) => ({ ...p, status: "COMPLETED" }));
        notifyXp(data.xp, data.unlockedAchievements);
        router.refresh();
      } else {
        notify({ kind: "info", title: "Project workspace saved" });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs text-[#8a94a3] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to projects
      </Link>

      <div className="card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                project.status === "COMPLETED"
                  ? "emerald"
                  : !project.unlocked
                    ? "default"
                    : "blue"
              }
            >
              {!project.unlocked && project.status !== "COMPLETED" ? (
                <Lock className="h-3 w-3" />
              ) : project.status === "COMPLETED" ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : null}
              {!project.unlocked && project.status !== "COMPLETED"
                ? "LOCKED"
                : project.status.replace("_", " ")}
            </Badge>
            <Badge variant="violet">{project.tier}</Badge>
            <Badge>{project.difficulty}</Badge>
          </div>
          <span className="font-mono text-sm font-semibold text-lime">
            +{project.xpReward} XP
          </span>
        </div>

        <h1 className="text-2xl font-bold text-white">{project.title}</h1>
        <p className="text-sm text-[#8a94a3]">{project.description}</p>

        <div className="flex flex-wrap gap-1.5">
          {project.technologies.map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-line bg-[#0b0e14] px-2.5 py-0.5 font-mono text-[11px] text-[#c3cddb]"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="pt-2">
          <div className="flex justify-between font-mono text-xs text-[#7c8796] mb-1.5">
            <span>Milestone Progress</span>
            <span>
              {doneCount} / {project.milestones.length} ({pct}%)
            </span>
          </div>
          <ProgressBar value={pct} color={project.status === "COMPLETED" ? "#34d399" : "#c6f36b"} height="h-2" />
        </div>
      </div>

      {/* Prerequisite Gates */}
      {project.prerequisites.length > 0 && (
        <div className="card-surface p-5 space-y-3">
          <h2 className="eyebrow">Prerequisite Topics</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {project.prerequisites.map((p) => (
              <Link
                key={p.id}
                href={`/roadmaps/${p.roadmapSlug}?topic=${p.slug}`}
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs ${
                  p.completed
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-rose-500/25 bg-[#161013] text-white hover:border-rose-400/50"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{p.title}</p>
                  <p className="text-[11px] opacity-75">{p.roadmapTitle}</p>
                </div>
                {p.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Milestones */}
      <div className="card-surface p-5 space-y-3">
        <h2 className="eyebrow">Milestones</h2>
        <div className="space-y-2">
          {project.milestones.map((m) => (
            <button
              key={m.id}
              disabled={!project.unlocked}
              onClick={() => toggleMilestone(m.id)}
              className="flex w-full items-start gap-3 rounded-lg border border-line bg-[#0b0e14] p-3.5 text-left hover:border-lineStrong disabled:opacity-60 transition-colors"
            >
              <div
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                  m.completed
                    ? "border-lime bg-lime text-[#0f1308]"
                    : "border-lineStrong"
                }`}
              >
                {m.completed && <Check className="h-3.5 w-3.5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-medium ${m.completed ? "text-emerald-200 line-through" : "text-white"}`}>
                    {m.title}
                  </p>
                  {m.isMandatory && <Badge variant="amber">Mandatory</Badge>}
                </div>
                {m.description && (
                  <p className="mt-0.5 text-xs text-[#7c8796]">{m.description}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Checklist + Links + Final Approval */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-surface p-5 space-y-3">
          <h2 className="eyebrow">Evaluation Checklist</h2>
          <div className="space-y-2">
            {project.checklist.map((c) => (
              <button
                key={c.id}
                onClick={() => toggleChecklist(c.id, !c.checked)}
                className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-[#0b0e14] px-3 py-2 text-left text-xs text-[#d6dfe9]"
              >
                <div
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    c.checked ? "border-lime bg-lime text-[#0f1308]" : "border-lineStrong"
                  }`}
                >
                  {c.checked && <Check className="h-3 w-3" />}
                </div>
                <span className={c.checked ? "line-through opacity-75" : ""}>{c.label}</span>
              </button>
            ))}
          </div>
          <label className="mt-3 flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-[#17130c] p-3 text-xs text-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={project.manualApproved}
              onChange={(e) => setProject((p) => ({ ...p, manualApproved: e.target.checked }))}
              className="accent-[#c6f36b]"
            />
            <span>I confirm this project meets quality standards and is ready to mark complete.</span>
          </label>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h2 className="eyebrow">Submission Links & Notes</h2>
          <div>
            <label className="mb-1 block text-xs text-[#9aa5b5]">GitHub Repository URL</label>
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder="https://github.com/you/project"
                value={project.githubUrl}
                onChange={(e) => setProject((p) => ({ ...p, githubUrl: e.target.value }))}
              />
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-[#9aa5b5] hover:text-lime"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#9aa5b5]">Live Deployment URL</label>
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder="https://your-demo.vercel.app"
                value={project.deploymentUrl}
                onChange={(e) => setProject((p) => ({ ...p, deploymentUrl: e.target.value }))}
              />
              {project.deploymentUrl && (
                <a
                  href={project.deploymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-[#9aa5b5] hover:text-lime"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#9aa5b5]">Architecture & Retrospective Notes</label>
            <Textarea
              value={project.notes}
              onChange={(e) => setProject((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Metrics, trade-offs, lessons learned..."
            />
          </div>
          <Button variant="secondary" disabled={saving} onClick={() => saveMeta(false)} className="w-full">
            <Save className="h-4 w-4" /> Save Workspace
          </Button>
        </div>
      </div>

      {project.status !== "COMPLETED" ? (
        <Button
          size="lg"
          disabled={saving || !project.unlocked || !mandatoryDone || !project.manualApproved}
          onClick={() => saveMeta(true)}
          className="w-full"
        >
          <Sparkles className="h-4 w-4" />
          Finalize Project & Claim +{project.xpReward} XP
        </Button>
      ) : (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-center text-sm font-semibold text-emerald-300">
          Project Completed & Portfolio XP Awarded!
        </div>
      )}
    </div>
  );
}
