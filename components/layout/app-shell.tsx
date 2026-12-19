"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Flame,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ToastProvider } from "@/components/gamification/xp-toast";

export interface ShellPlayer {
  username: string;
  email: string;
  level: number;
  rank: string;
  totalXp: number;
  streak: number;
  avatarUrl?: string | null;
  roadmapCount: number;
}

const primaryNav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/roadmaps", label: "My Roadmaps", icon: MapIcon, countKey: "roadmapCount" as const },
  { href: "/quests", label: "Quests", icon: Target },
  { href: "/assessments", label: "Assessments", icon: CircleHelp },
  { href: "/projects", label: "Projects", icon: Gamepad2 },
  { href: "/resources", label: "Resource Library", icon: BookOpen },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/statistics", label: "Statistics", icon: Activity },
  { href: "/revision", label: "Revision Queue", icon: RotateCcw },
];

const playerNav = [
  { href: "/profile", label: "Profile", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

interface SearchHit {
  type: string;
  title: string;
  subtitle: string;
  href: string;
  external?: boolean;
}

export function AppShell({
  player,
  children,
}: {
  player: ShellPlayer;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!cmdOpen || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setHits(data.results ?? []);
        }
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [cmdOpen, query]);

  const initial = (player.username?.[0] ?? "A").toUpperCase();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const sectionLabel =
    [...primaryNav, ...playerNav].find((n) => isActive(n.href))?.label ?? "Overview";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center justify-between px-3 py-5", collapsed && "justify-center px-2")}>
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lime text-[#0f1308] shadow-glowLime">
            <Sparkles className="h-4 w-4" />
          </div>
          {!collapsed && (
            <span className="text-[17px] font-bold tracking-tight text-white">
              skillquest
            </span>
          )}
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-[#788496] hover:bg-[#171d27] hover:text-white transition-colors"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden flex h-7 w-7 items-center justify-center rounded-md text-[#788496] hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 space-y-6">
        <div>
          {!collapsed && <div className="eyebrow px-2.5 mb-2">Your Campaign</div>}
          <nav className="space-y-0.5">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all",
                    active
                      ? "bg-[#161d24] text-lime shadow-[inset_2px_0_0_#c6f36b]"
                      : "text-[#929fae] hover:bg-[#141922] hover:text-white",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && item.countKey === "roadmapCount" && (
                    <span className="ml-auto rounded-md bg-[#1e2632] px-1.5 py-0.5 font-mono text-[10px] text-[#aeb9c7]">
                      {player.roadmapCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          {!collapsed && <div className="eyebrow px-2.5 mb-2">Player</div>}
          <nav className="space-y-0.5">
            {playerNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all",
                    active
                      ? "bg-[#161d24] text-lime shadow-[inset_2px_0_0_#c6f36b]"
                      : "text-[#929fae] hover:bg-[#141922] hover:text-white",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-line p-3">
        <div className={cn("flex items-center gap-2.5", collapsed && "flex-col")}>
          <Link
            href="/profile"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-lime/30 bg-[#1d2a1c] text-xs font-bold text-lime overflow-hidden"
          >
            {player.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={player.avatarUrl} alt={player.username} className="h-full w-full object-cover" />
            ) : (
              initial
            )}
          </Link>
          {!collapsed && (
            <Link href="/profile" className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">{player.username}</p>
              <p className="truncate text-[11px] text-[#7f8b9b] font-mono">
                Lv {String(player.level).padStart(2, "0")} · {player.rank}
              </p>
            </Link>
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7d8898] hover:bg-[#1b222c] hover:text-rose-300 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-ink bg-rpg-grid text-[#edf1f5]">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden lg:block sticky top-0 h-screen shrink-0 border-r border-line bg-[#0b0e14]/95 backdrop-blur-sm transition-all duration-200",
            collapsed ? "w-[68px]" : "w-[244px]"
          )}
        >
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-10 w-[260px] max-w-[82vw] bg-[#0b0e14] border-r border-line h-full">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-[#090b0f]/85 px-4 sm:px-7 backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-line text-[#aeb9c7] hover:text-white"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a8696] truncate">
                <span className="hidden sm:inline">Campaign</span>
                <span className="hidden sm:inline text-[#3d4756]">/</span>
                <span className="text-[#dce4ee] truncate">{sectionLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setCmdOpen(true)}
                className="hidden sm:flex h-9 items-center gap-2.5 rounded-lg border border-line bg-[#0f141c] px-3 text-xs text-[#7c8796] hover:border-lineStrong hover:text-[#c7d1de] transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search topics, quests, docs...</span>
                <kbd className="ml-2 rounded border border-[#2a3240] bg-[#161c26] px-1.5 py-0.5 font-mono text-[10px] text-[#98a3b3]">
                  Ctrl K
                </kbd>
              </button>

              <div className="flex items-center gap-1.5 rounded-full border border-[#f4aa72]/25 bg-[#f4aa72]/10 px-2.5 py-1 text-xs font-medium text-[#f4aa72]">
                <Flame className="h-3.5 w-3.5" />
                <span className="font-mono">{player.streak}</span>
                <span className="hidden sm:inline">day streak</span>
              </div>

              <div className="hidden md:flex items-center gap-1.5 rounded-full border border-lime/25 bg-lime/10 px-2.5 py-1 font-mono text-xs font-medium text-lime">
                {player.totalXp.toLocaleString()} XP
              </div>
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-7 py-7">
            {children}
          </main>

          <footer className="border-t border-line/60 py-5 text-center text-[10px] font-medium uppercase tracking-[0.18em] text-[#4c5767]">
            Built for the long game <span className="text-lime px-1.5">✦</span> One quest at a time
          </footer>
        </div>
      </div>

      {/* Command Search Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 pt-20 px-4 backdrop-blur-sm"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-lineStrong bg-[#0f131b] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="h-4 w-4 text-[#7c8796]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roadmaps, topics, resources, projects..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-[#5f6a79] focus:outline-none"
              />
              <button
                onClick={() => setCmdOpen(false)}
                className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-[#7c8796] hover:text-white"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searching ? (
                <p className="py-8 text-center text-xs text-[#7c8796]">Searching...</p>
              ) : query.trim().length < 2 ? (
                <div className="p-3 text-xs text-[#7c8796]">
                  Type at least 2 characters to jump to any roadmap, topic, assessment, or resource.
                </div>
              ) : hits.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#7c8796]">
                  No matches found for &ldquo;{query}&rdquo;.
                </p>
              ) : (
                hits.map((hit, idx) => (
                  <button
                    key={`${hit.type}-${hit.title}-${idx}`}
                    onClick={() => {
                      setCmdOpen(false);
                      setQuery("");
                      if (hit.external) {
                        window.open(hit.href, "_blank", "noopener,noreferrer");
                      } else {
                        router.push(hit.href);
                      }
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left hover:bg-[#171e29] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{hit.title}</p>
                      <p className="text-[11px] text-[#7d8898]">
                        {hit.type} · {hit.subtitle}
                      </p>
                    </div>
                    {hit.external ? (
                      <ExternalLink className="h-3.5 w-3.5 text-[#7c8796]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#7c8796]" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </ToastProvider>
  );
}
