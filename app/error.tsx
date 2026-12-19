"use client";

import { useEffect } from "react";
import { RotateCcw, WifiOff } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[SkillQuest UI Error]", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-ink bg-rpg-grid flex items-center justify-center p-4">
      <div className="w-full max-w-md card-surface p-7 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
          <WifiOff className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-white">Connection interrupted</h1>
        <p className="text-sm text-[#8a94a3]">
          A temporary network error interrupted loading SkillQuest. Click retry or reload the page to continue your campaign.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <button
            onClick={() => reset()}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-lime px-4 text-sm font-semibold text-[#0f1308] hover:bg-[#d4f986]"
          >
            <RotateCcw className="h-4 w-4" /> Retry
          </button>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-line bg-[#161c26] px-4 text-sm font-medium text-white hover:border-lineStrong"
          >
            Reload page
          </button>
        </div>
      </div>
    </div>
  );
}
