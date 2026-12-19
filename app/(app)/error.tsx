"use client";

import { useEffect } from "react";
import { RotateCcw, AlertTriangle } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[SkillQuest Workspace Error]", error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto my-12 card-surface p-7 text-center space-y-4">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h2 className="text-lg font-bold text-white">Couldn&apos;t load this screen</h2>
      <p className="text-xs text-[#8a94a3]">
        A temporary connection issue interrupted the request. Your saved progress is safe.
      </p>
      <div className="flex justify-center gap-2.5">
        <button
          onClick={() => reset()}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-lime px-4 text-xs font-semibold text-[#0f1308] hover:bg-[#d4f986]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Try again
        </button>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex h-9 items-center rounded-lg border border-line bg-[#161c26] px-4 text-xs font-medium text-white hover:border-lineStrong"
        >
          Reload
        </button>
      </div>
    </div>
  );
}
