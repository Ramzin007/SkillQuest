"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Trophy, Zap, X } from "lucide-react";

interface ToastItem {
  id: string;
  kind: "xp" | "levelup" | "achievement" | "error" | "info";
  title: string;
  subtitle?: string;
  amount?: number;
}

interface ToastContextValue {
  notify: (item: Omit<ToastItem, "id">) => void;
  notifyXp: (
    xp?: { awarded?: boolean; amount?: number; leveledUp?: boolean; newLevel?: number; newRank?: string } | null,
    achievements?: { title: string; xpReward: number }[]
  ) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      notify: () => {},
      notifyXp: () => {},
    };
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (item: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { ...item, id }]);
      setTimeout(() => dismiss(id), 4600);
    },
    [dismiss]
  );

  const notifyXp = useCallback(
    (
      xp?: { awarded?: boolean; amount?: number; leveledUp?: boolean; newLevel?: number; newRank?: string } | null,
      achievements?: { title: string; xpReward: number }[]
    ) => {
      if (xp?.awarded && xp.amount) {
        notify({
          kind: xp.leveledUp ? "levelup" : "xp",
          title: xp.leveledUp ? `Level ${xp.newLevel} reached!` : "XP Awarded",
          subtitle: xp.leveledUp ? `Rank promoted to ${xp.newRank}` : "Server-verified reward logged",
          amount: xp.amount,
        });
      }
      if (achievements && achievements.length > 0) {
        for (const a of achievements) {
          notify({
            kind: "achievement",
            title: `Badge Unlocked: ${a.title}`,
            subtitle: "Added to your trophy cabinet",
            amount: a.xpReward,
          });
        }
      }
    },
    [notify]
  );

  return (
    <ToastContext.Provider value={{ notify, notifyXp }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.22 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-md ${
                item.kind === "levelup"
                  ? "bg-[#141a0d]/95 border-lime/50"
                  : item.kind === "achievement"
                    ? "bg-[#161322]/95 border-[#b49aff]/50"
                    : item.kind === "error"
                      ? "bg-[#221216]/95 border-rose-500/40"
                      : "bg-[#11161f]/95 border-lineStrong"
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  item.kind === "levelup" || item.kind === "xp"
                    ? "bg-lime/15 text-lime"
                    : item.kind === "achievement"
                      ? "bg-[#b49aff]/15 text-[#b49aff]"
                      : item.kind === "error"
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-[#91a5ff]/15 text-[#91a5ff]"
                }`}
              >
                {item.kind === "achievement" ? (
                  <Trophy className="h-4 w-4" />
                ) : item.kind === "levelup" ? (
                  <Sparkles className="h-4 w-4" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                  {item.amount ? (
                    <span className="shrink-0 rounded-full bg-lime/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-lime">
                      +{item.amount} XP
                    </span>
                  ) : null}
                </div>
                {item.subtitle ? (
                  <p className="mt-0.5 text-xs text-[#9aa5b5]">{item.subtitle}</p>
                ) : null}
              </div>
              <button
                onClick={() => dismiss(item.id)}
                className="text-[#697485] hover:text-white transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
