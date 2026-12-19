"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
  platform: string;
  description: string;
  url: string;
  category: string;
  difficulty: string;
  durationMinutes: number;
  resourceType: string;
  isOfficial: boolean;
  completed: boolean;
  isBookmarked: boolean;
  canEdit: boolean;
}

const EMPTY_FORM = {
  topicId: "",
  name: "",
  platform: "Official",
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
  topics: { id: string; slug: string; roadmapSlug: string; label: string }[];
}) {
  const { notify } = useToast();
  const [resources, setResources] = useState(initialResources);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [filterMode, setFilterMode] = useState<"ALL" | "BOOKMARKED" | "COMPLETED">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ResourceItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM, topicId: topics[0]?.id ?? "" });

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(resources.map((r) => r.category))).sort()],
    [resources]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (category !== "ALL" && r.category !== category) return false;
      if (filterMode === "BOOKMARKED" && !r.isBookmarked) return false;
      if (filterMode === "COMPLETED" && !r.completed) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.platform.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.topicTitle.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [resources, search, category, filterMode]);

  const toggleComplete = async (id: string) => {
    const res = await fetch(`/api/resources/${id}/toggle`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: data.completed } : r))
    );
  };

  const toggleBookmark = async (id: string) => {
    const res = await fetch(`/api/resources/${id}/bookmark`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isBookmarked: data.isBookmarked } : r))
    );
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
      platform: r.platform,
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
    const topicMeta = topics.find((t) => t.id === form.topicId);
    if (editingId) {
      setResources((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                ...form,
                topicTitle: topicMeta?.label.split(" (")[0] || r.topicTitle,
                topicSlug: topicMeta?.slug || r.topicSlug,
                roadmapSlug: topicMeta?.roadmapSlug || r.roadmapSlug,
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
          topicTitle: data.resource.topicTitle ?? topicMeta?.label.split(" (")[0] ?? "Topic",
          topicSlug: data.resource.topicSlug ?? topicMeta?.slug ?? "",
          roadmapTitle: data.resource.roadmapTitle ?? topicMeta?.label.split(" (")[1]?.replace(")", "") ?? "Track",
          roadmapSlug: data.resource.roadmapSlug ?? topicMeta?.roadmapSlug ?? "python-programming",
          isOfficial: false,
          completed: false,
          isBookmarked: false,
          canEdit: true,
        },
        ...prev,
      ]);
      notify({ kind: "info", title: "Custom resource added!" });
    }
    setModalOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/resources/${pendingDelete.id}`, { method: "DELETE" });
      if (res.ok) {
        setResources((prev) => prev.filter((r) => r.id !== pendingDelete.id));
        notify({ kind: "info", title: "Resource deleted" });
      }
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const doneCount = resources.filter((r) => r.completed).length;
  const bookmarkedCount = resources.filter((r) => r.isBookmarked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1">Verified Guides, Courses & Practice</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Resource Library
          </h1>
          <p className="mt-1 text-sm text-[#a6b2db]">
            Every skill topic paired with official links. {doneCount}/{resources.length} completed · {bookmarkedCount} bookmarked.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Resource
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#7f8dbe]" />
          <Input
            placeholder="Search courses, docs, platforms, topics..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="md:w-48"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "ALL" ? "All Categories" : c}
            </option>
          ))}
        </Select>
        <div className="flex items-center gap-1.5 rounded-xl border border-line bg-[#11152b] p-1">
          {(["ALL", "BOOKMARKED", "COMPLETED"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFilterMode(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                filterMode === m ? "bg-[#252c52] text-white" : "text-[#8d99c7] hover:text-white"
              }`}
            >
              {m === "ALL" ? "All" : m === "BOOKMARKED" ? "Saved" : "Done"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.slice(0, 90).map((r) => (
          <article key={r.id} className="card-tactile p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => toggleComplete(r.id)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    r.completed
                      ? "border-[#9be931] bg-[#9be931] text-[#102100]"
                      : "border-lineStrong hover:border-[#9be931]"
                  }`}
                  aria-label="Mark resource completed"
                >
                  {r.completed && <Check className="h-3.5 w-3.5" />}
                </button>
                <Badge variant={r.isOfficial ? "lime" : "blue"}>{r.platform}</Badge>
                <Badge>{r.difficulty}</Badge>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggleBookmark(r.id)}
                  className={`transition-colors ${
                    r.isBookmarked ? "text-[#ffc800]" : "text-[#7f8dbe] hover:text-white"
                  }`}
                  aria-label="Bookmark resource"
                >
                  <Bookmark className={`h-4 w-4 ${r.isBookmarked ? "fill-current" : ""}`} />
                </button>
                {r.canEdit && (
                  <>
                    <button
                      onClick={() => openEdit(r)}
                      className="text-[#8d99c7] hover:text-white"
                      aria-label="Edit resource"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setPendingDelete(r)}
                      className="text-[#8d99c7] hover:text-rose-300"
                      aria-label="Delete resource"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-start gap-1.5 text-sm font-extrabold hover:text-[#c7ff6b] transition-colors ${
                  r.completed ? "text-emerald-200 line-through" : "text-white"
                }`}
              >
                <span>{r.name}</span>
                <ExternalLink className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-70" />
              </a>
              {r.description && (
                <p className="mt-1 text-xs text-[#a6b2db] line-clamp-2">{r.description}</p>
              )}
            </div>

            <div className="mt-auto pt-2.5 border-t border-line flex items-center justify-between text-[11px] font-mono text-[#9aa5cb]">
              <Link
                href={r.topicSlug ? `/roadmaps/${r.roadmapSlug}?topic=${r.topicSlug}` : `/roadmaps/${r.roadmapSlug}`}
                className="truncate hover:text-[#75d4ff]"
              >
                {r.topicTitle}
              </Link>
              <span className="shrink-0 ml-2">
                {r.resourceType} · {formatMinutes(r.durationMinutes)}
              </span>
            </div>
          </article>
        ))}
      </div>

      {filtered.length > 90 && (
        <p className="text-center text-xs text-[#9aa5cb]">
          Showing 90 of {filtered.length} matching resources — refine your search or category to narrow down.
        </p>
      )}

      {filtered.length === 0 && (
        <div className="card-tactile p-10 text-center text-sm text-[#9aa5cb]">
          No resources match your current filter.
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
            className="w-full max-w-md card-tactile p-6 space-y-4 border-lineStrong max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">
                {editingId ? "Edit Resource" : "Add Learning Resource"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[#9aa5cb] hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Name</label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Platform</label>
              <Input required value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} placeholder="e.g. YouTube, Coursera, Official Docs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">URL (https://)</label>
              <Input type="url" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Linked Topic</label>
              <Select required value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })}>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Category</label>
                <Input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Est. Minutes</label>
                <Input type="number" min={5} max={10000} required value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Type</label>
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
                <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Difficulty</label>
                <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </Select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#c4cff5]">Description</label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="min-h-[70px]" />
            </div>
            <Button type="submit" className="w-full">
              {editingId ? "Save Changes" : "Add to Library"}
            </Button>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete custom resource?"
        description={`This will permanently remove "${pendingDelete?.name ?? ""}" from your library.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
