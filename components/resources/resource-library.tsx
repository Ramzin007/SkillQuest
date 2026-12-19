"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/controls";
import { useToast } from "@/components/gamification/xp-toast";
import { formatMinutes } from "@/lib/utils";

export interface ResourceItem {
  id: string;
  topicId: string;
  topicTitle: string;
  topicSlug: string;
  roadmapTitle: string;
  roadmapSlug: string;
  name: string;
  description: string;
  url: string;
  category: string;
  difficulty: string;
  durationMinutes: number;
  resourceType: string;
  isOfficial: boolean;
  completed: boolean;
  canEdit: boolean;
}

const EMPTY_FORM = {
  topicId: "",
  name: "",
  description: "",
  url: "",
  category: "Python",
  difficulty: "BEGINNER",
  durationMinutes: 60,
  resourceType: "DOCUMENTATION",
};

export function ResourceLibrary({
  initialResources,
  topics,
}: {
  initialResources: ResourceItem[];
  topics: { id: string; label: string }[];
}) {
  const { notify } = useToast();
  const [resources, setResources] = useState(initialResources);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, topicId: topics[0]?.id ?? "" });

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(resources.map((r) => r.category))).sort()],
    [resources]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (category !== "ALL" && r.category !== category) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.topicTitle.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [resources, search, category]);

  const toggleComplete = async (id: string) => {
    const res = await fetch(`/api/resources/${id}/toggle`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setResources((prev) => prev.map((r) => (r.id === id ? { ...r, completed: data.completed } : r)));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, topicId: topics[0]?.id ?? "" });
    setModalOpen(true);
  };

  const openEdit = (r: ResourceItem) => {
    setEditingId(r.id);
    setForm({
      topicId: r.topicId,
      name: r.name,
      description: r.description,
      url: r.url,
      category: r.category,
      difficulty: r.difficulty,
      durationMinutes: r.durationMinutes,
      resourceType: r.resourceType,
    });
    setModalOpen(true);
  };

  const saveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(editingId ? `/api/resources/${editingId}` : "/api/resources", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ kind: "error", title: data.error ?? "Failed to save resource" });
      return;
    }
    const topicLabel = topics.find((t) => t.id === form.topicId)?.label ?? "";
    if (editingId) {
      setResources((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                ...form,
                topicTitle: topicLabel.split(" (")[0] || r.topicTitle,
              }
            : r
        )
      );
      notify({ kind: "info", title: "Resource updated" });
    } else {
      setResources((prev) => [
        {
          id: data.resource.id,
          ...form,
          topicTitle: topicLabel.split(" (")[0] || "Topic",
          topicSlug: "",
          roadmapTitle: topicLabel.split(" (")[1]?.replace(")", "") || "Custom",
          roadmapSlug: "python-programming",
          isOfficial: false,
          completed: false,
          canEdit: true,
        },
        ...prev,
      ]);
      notify({ kind: "info", title: "Custom resource added" });
    }
    setModalOpen(false);
  };

  const deleteResource = async (id: string) => {
    const res = await fetch(`/api/resources/${id}`, { method: "DELETE" });
    if (res.ok) {
      setResources((prev) => prev.filter((r) => r.id !== id));
      notify({ kind: "info", title: "Resource deleted" });
    }
  };

  const doneCount = resources.filter((r) => r.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">Curated Docs, Courses & Practice</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Resource Library
          </h1>
          <p className="mt-1 text-sm text-[#8a94a3]">
            Official learning links across CS50P, Khan Academy, 3Blue1Brown, PyTorch, Hugging Face, NeetCode, Flutter, AWS, and more. {doneCount}/{resources.length} completed.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Resource
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#637082]" />
          <Input
            placeholder="Search courses, docs, platforms..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:w-52"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "ALL" ? "All Categories" : c}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((r) => (
          <article key={r.id} className="card-surface p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleComplete(r.id)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    r.completed
                      ? "border-lime bg-lime text-[#0f1308]"
                      : "border-lineStrong hover:border-lime/60"
                  }`}
                  aria-label="Mark resource completed"
                >
                  {r.completed && <Check className="h-3.5 w-3.5" />}
                </button>
                <Badge variant={r.isOfficial ? "lime" : "blue"}>
                  {r.isOfficial ? "Official" : "Custom"}
                </Badge>
                <Badge>{r.category}</Badge>
              </div>
              {r.canEdit && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(r)}
                    className="text-[#7c8796] hover:text-white"
                    aria-label="Edit resource"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteResource(r.id)}
                    className="text-[#7c8796] hover:text-rose-300"
                    aria-label="Delete resource"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-start gap-1.5 text-sm font-semibold hover:text-lime transition-colors ${
                  r.completed ? "text-emerald-200 line-through" : "text-white"
                }`}
              >
                <span>{r.name}</span>
                <ExternalLink className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-70" />
              </a>
              {r.description && (
                <p className="mt-1 text-xs text-[#8a94a3] line-clamp-2">{r.description}</p>
              )}
            </div>

            <div className="mt-auto pt-2 border-t border-line flex items-center justify-between text-[11px] font-mono text-[#7c8796]">
              <Link href={`/roadmaps/${r.roadmapSlug}`} className="truncate hover:text-white">
                {r.topicTitle}
              </Link>
              <span className="shrink-0 ml-2">
                {r.resourceType} · {formatMinutes(r.durationMinutes)}
              </span>
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="card-surface p-10 text-center text-sm text-[#7c8796]">
          No resources match your search filter.
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={saveResource}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-surface p-6 space-y-4 border-lineStrong max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingId ? "Edit Resource" : "Add Learning Resource"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[#7c8796] hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Name</label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">URL (https://)</label>
              <Input type="url" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9aa5b5]">Linked Topic</label>
              <Select required value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })}>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Category</label>
                <Input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Est. Minutes</label>
                <Input type="number" min={5} max={10000} required value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#9aa5b5]">Type</label>
                <Select value={form.resourceType} onChange={(e) => setForm({ ...form, resourceType: e.target.value })}>
                  <option value="COURSE">Course</option>
                  <option value="DOCUMENTATION">Documentation</option>
                  <option value="VIDEO">Video</option>
                  <option value="ARTICLE">Article</option>
                  <option value="INTERACTIVE">Interactive</option>
                  <option value="BOOK">Book</option>
                  <option value="PRACTICE">Practice</option>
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
              <label className="mb-1 block text-xs text-[#9aa5b5]">Description</label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="min-h-[70px]" />
            </div>
            <Button type="submit" className="w-full">
              {editingId ? "Save Changes" : "Add to Library"}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
