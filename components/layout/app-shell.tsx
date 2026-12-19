"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Compass,
  ExternalLink,
  Flame,
  Gamepad2,
  Home,
  LogOut,
  Menu,
  Search,
  Settings2,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
  X,
  Zap,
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
  { href: "/", label: "Dashboard", icon: Home, color: "#9be931" },
  { href: "/roadmaps", label: "My Roadmaps", icon: Compass, color: "#29b6f6", countKey: "roadmapCount" as const },
  { href: "/quests", label: "Quests", icon: Swords, color: "#ff9600" },
  { href: "/assessments", label: "Assessments", icon: CircleHelp, color: "#ffc800" },
  { href: "/projects", label: "Projects", icon: Gamepad2, color: "#c084fc" },
  { href: "/resources", label: "Resource Library", icon: BookOpen, color: "#34d399" },
  { href: "/achievements", label: "Achievements", icon: Trophy, color: "#fbbf24" },
  { href: "/statistics", label: "Statistics", icon: BarChart3, color: "#60a5fa" },
];

const playerNav = [
  { href: "/profile", label: "Profile", icon: UserRound, color: "#a78bfa" },
  { href: "/settings", label: "Settings", icon: Settings2, color: "#94a3b8" },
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
  const [navPending, setNavPending] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setNavPending(false);
  }, [pathname]);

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
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  const sectionLabel =
    pathname.startsWith("/revision")
      ? "Notes & Review"
      : [...primaryNav, ...playerNav].find((n) => isActive(n.href))?.label ?? "Adventure";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center justify-between px-3.5 py-5", collapsed && "justify-center px-2")}>
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#a7f143] to-[#4cc900] text-[#102100] border-b-[3px] border-b-[#328200] shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-white">
                Skill<span className="text-[#a7f143]">Quest</span>
              </span>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7f8dbe]">
                Career RPG
              </p>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-[#8d99c7] hover:bg-[#22284a] hover:text-white transition-colors"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-[#8d99c7] hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-5">
        <div>
          {!collapsed && <div className="eyebrow px-2.5 mb-2">Adventure</div>}
          <nav className="space-y-1">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    setMobileOpen(false);
                    if (!active) setNavPending(true);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-bold transition-all border",
                    active
                      ? "bg-[#232b54] text-white border-[#3e4f96] border-b-[3px] border-b-[#192042]"
                      : "border-transparent text-[#a6b2db] hover:bg-[#1e2445] hover:text-white",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105"
                    style={{
                      color: item.color,
                      backgroundColor: active ? `${item.color}28` : `${item.color}14`,
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && item.countKey === "roadmapCount" && (
                    <span className="ml-auto rounded-full bg-[#29b6f6]/20 px-2 py-0.5 font-mono text-[11px] font-bold text-[#75d4ff]">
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
          <nav className="space-y-1">
            {playerNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    setMobileOpen(false);
                    if (!active) setNavPending(true);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-bold transition-all border",
                    active
                      ? "bg-[#232b54] text-white border-[#3e4f96] border-b-[3px] border-b-[#192042]"
                      : "border-transparent text-[#a6b2db] hover:bg-[#1e2445] hover:text-white",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      color: item.color,
                      backgroundColor: active ? `${item.color}28` : `${item.color}14`,
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-line p-3.5">
        <div className={cn("flex items-center gap-2.5", collapsed && "flex-col")}>
          <Link
            href="/profile"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#9be931]/50 bg-gradient-to-br from-[#2d4522] to-[#1a2b14] text-sm font-extrabold text-[#c7ff6b] overflow-hidden"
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
              <p className="truncate text-sm font-extrabold text-white">{player.username}</p>
              <p className="truncate text-[11px] font-semibold text-[#9aa5cb]">
                Lv {player.level} · {player.rank}
              </p>
            </Link>
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8d99c7] hover:bg-[#252c52] hover:text-rose-300 transition-colors"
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
      <div className="flex min-h-screen bg-ink bg-rpg-grid text-[#f3f6ff]">
        {/* Desktop Sidebar (fixed so it never scrolls with page content) */}
        <aside
          className={cn(
            "hidden lg:block fixed inset-y-0 left-0 z-40 h-screen shrink-0 border-r border-line bg-[#12162b]/95 backdrop-blur-sm transition-all duration-200",
            collapsed ? "w-[74px]" : "w-[254px]"
          )}
        >
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-10 w-[268px] max-w-[84vw] bg-[#12162b] border-r border-line h-full">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col transition-all duration-200",
            collapsed ? "lg:pl-[74px]" : "lg:pl-[254px]"
          )}
        >
          {navPending && (
            <div className="fixed top-0 left-0 right-0 z-[120] h-[3px] overflow-hidden bg-transparent pointer-events-none">
              <div className="h-full w-1/3 bg-gradient-to-r from-[#29b6f6] via-[#9be931] to-[#ffc800] animate-pulse rounded-r-full" />
            </div>
          )}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-[#0f1224]/90 px-4 sm:px-7 backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-panel text-[#c7d0f0] hover:text-white"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.1em] text-[#8d99c7] truncate">
                <span className="hidden sm:inline">SkillQuest</span>
                <span className="hidden sm:inline text-[#44508c]">/</span>
                <span className="text-white truncate">{sectionLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                onClick={() => setCmdOpen(true)}
                className="hidden sm:flex h-9 items-center gap-2.5 rounded-xl border border-line bg-[#161b35] px-3.5 text-xs font-medium text-[#9aa5cb] hover:border-lineStrong hover:text-white transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Jump to any skill...</span>
                <kbd className="ml-2 rounded-md border border-lineStrong bg-[#22284a] px-1.5 py-0.5 font-mono text-[10px] text-[#dce3fa]">
                  Ctrl K
                </kbd>
              </button>

              <div className="flex items-center gap-1.5 rounded-full border border-[#ff9600]/40 bg-[#ff9600]/15 px-3 py-1 text-xs font-extrabold text-[#ffc166]">
                <Flame className="h-3.5 w-3.5 fill-[#ff9600]/40" />
                <span className="font-mono">{player.streak}</span>
                <span className="hidden sm:inline">day</span>
              </div>

              <div className="flex items-center gap-1.5 rounded-full border border-[#9be931]/40 bg-[#9be931]/15 px-3 py-1 font-mono text-xs font-extrabold text-[#c7ff6b]">
                <Zap className="h-3.5 w-3.5" />
                {player.totalXp.toLocaleString()} XP
              </div>
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-7 py-6 sm:py-8">
            {children}
          </main>

          <footer className="border-t border-line/60 py-5 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-[#6d79a8]">
            Level up every day <span className="text-[#9be931] px-1.5">✦</span> Build your AI Engineering career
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
            className="w-full max-w-lg rounded-2xl border border-lineStrong bg-[#151a33] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-4 w-4 text-[#9aa5cb]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roadmaps, topics, resources, projects..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-[#6e7aa8] focus:outline-none"
              />
              <button
                onClick={() => setCmdOpen(false)}
                className="rounded-md border border-lineStrong px-2 py-0.5 font-mono text-[10px] text-[#9aa5cb] hover:text-white"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searching ? (
                <p className="py-8 text-center text-xs text-[#9aa5cb]">Searching worlds...</p>
              ) : query.trim().length < 2 ? (
                <div className="p-3 text-xs text-[#9aa5cb]">
                  Type at least 2 characters to jump straight to any topic, exam, project, or doc.
                </div>
              ) : hits.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#9aa5cb]">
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
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-[#22284a] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">{hit.title}</p>
                      <p className="text-[11px] text-[#9aa5cb]">
                        {hit.type} · {hit.subtitle}
                      </p>
                    </div>
                    {hit.external ? (
                      <ExternalLink className="h-3.5 w-3.5 text-[#9aa5cb]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#9aa5cb]" />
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
