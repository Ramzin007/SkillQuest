"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import type { QuestionType } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/controls";
import { useToast } from "@/components/gamification/xp-toast";

interface QuestionItem {
  id: string;
  order: number;
  type: QuestionType;
  prompt: string;
  options: string[] | null;
  points: number;
  externalUrl: string | null;
}

interface ReviewItem {
  questionId: string;
  prompt: string;
  type: string;
  selectedAnswer: unknown;
  correctAnswer: unknown;
  isCorrect: boolean;
  explanation: string;
}

interface AttemptSummary {
  id: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  submittedAt: string | null;
}

export function AssessmentRunner({
  assessment,
  questions,
  initialAttempts,
}: {
  assessment: {
    id: string;
    title: string;
    description: string | null;
    difficulty: string;
    timeLimitMinutes: number;
    passPercent: number;
    xpReward: number;
    roadmapSlug: string | null;
    roadmapTitle: string | null;
  };
  questions: QuestionItem[];
  initialAttempts: AttemptSummary[];
}) {
  const router = useRouter();
  const { notify, notifyXp } = useToast();
  const [started, setStarted] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(assessment.timeLimitMinutes * 60);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    passed: boolean;
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    review: ReviewItem[];
  } | null>(null);
  const [attempts, setAttempts] = useState(initialAttempts);

  const beginAttempt = async () => {
    setStarting(true);
    try {
      const res = await fetch(`/api/assessments/${assessment.id}/start`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Could not start assessment" });
        return;
      }
      setAttemptId(data.attemptId);
      setAnswers({});
      setResult(null);
      setSecondsLeft(assessment.timeLimitMinutes * 60);
      setStarted(true);
    } finally {
      setStarting(false);
    }
  };

  const submitAssessment = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/assessments/${assessment.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: attemptId ?? undefined, answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify({ kind: "error", title: data.error ?? "Submission failed" });
        return;
      }
      setResult({
        passed: data.passed,
        scorePercent: data.scorePercent,
        correctCount: data.correctCount,
        totalCount: data.totalCount,
        review: data.review,
      });
      setAttempts((prev) => [
        {
          id: data.attemptId,
          scorePercent: data.scorePercent,
          correctCount: data.correctCount,
          totalCount: data.totalCount,
          passed: data.passed,
          submittedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      if (data.passed) {
        notifyXp(data.xp, data.unlockedAchievements);
      } else {
        notify({
          kind: "error",
          title: `Score ${data.scorePercent}% — below ${assessment.passPercent}%`,
          subtitle: "Review the explanations below and retry.",
        });
      }
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!started || result) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          void submitAssessment();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, result]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const toggleMulti = (qid: string, opt: string) => {
    const cur = Array.isArray(answers[qid]) ? (answers[qid] as string[]) : [];
    const next = cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt];
    setAnswers((prev) => ({ ...prev, [qid]: next }));
  };

  const resetAttempt = () => {
    void beginAttempt();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/assessments"
        className="inline-flex items-center gap-1.5 text-xs text-[#8a94a3] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to assessments
      </Link>

      <div className="card-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="amber">{assessment.difficulty}</Badge>
            <Badge variant="lime">+{assessment.xpReward} XP</Badge>
            {assessment.roadmapTitle && <Badge variant="blue">{assessment.roadmapTitle}</Badge>}
          </div>
          {started && !result && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-semibold ${
                secondsLeft < 60
                  ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                  : "border-line bg-[#0b0e14] text-lime"
              }`}
            >
              <Clock className="h-4 w-4" /> {mins}:{secs}
            </div>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white">{assessment.title}</h1>
        <p className="mt-1 text-sm text-[#8a94a3]">{assessment.description}</p>

        {!started && !result && (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-line bg-[#0b0e14] p-4 text-center text-xs">
              <div>
                <p className="text-[#7c8796]">Questions</p>
                <p className="mt-1 font-mono text-lg font-bold text-white">{questions.length}</p>
              </div>
              <div>
                <p className="text-[#7c8796]">Time Limit</p>
                <p className="mt-1 font-mono text-lg font-bold text-white">
                  {assessment.timeLimitMinutes}m
                </p>
              </div>
              <div>
                <p className="text-[#7c8796]">Passing Score</p>
                <p className="mt-1 font-mono text-lg font-bold text-lime">
                  {assessment.passPercent}%
                </p>
              </div>
            </div>
            <Button size="lg" disabled={starting} onClick={beginAttempt} className="w-full">
              {starting ? "Preparing trial..." : "Begin Timed Assessment"}
            </Button>
          </div>
        )}
      </div>

      {/* Active Questions */}
      {started && !result && (
        <div className="space-y-4">
          {questions.map((q) => (
            <div key={q.id} className="card-surface p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[11px] text-[#7c8796]">
                  QUESTION {String(q.order).padStart(2, "0")} / {questions.length}
                </span>
                <Badge>{q.type === "MULTI_SELECT" ? "Select all that apply" : q.type.replace("_", " ")}</Badge>
              </div>
              <p className="text-sm font-medium text-white leading-relaxed">{q.prompt}</p>

              {q.type === "MCQ" && q.options && (
                <div className="space-y-2 pt-1">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                          selected
                            ? "border-lime/60 bg-lime/10 text-lime"
                            : "border-line bg-[#0b0e14] text-[#cfd8e3] hover:border-lineStrong"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "MULTI_SELECT" && q.options && (
                <div className="space-y-2 pt-1">
                  {q.options.map((opt) => {
                    const arr = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
                    const selected = arr.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleMulti(q.id, opt)}
                        className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                          selected
                            ? "border-lime/60 bg-lime/10 text-lime"
                            : "border-line bg-[#0b0e14] text-[#cfd8e3] hover:border-lineStrong"
                        }`}
                      >
                        {selected ? "☑ " : "☐ "}
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "TRUE_FALSE" && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  {[true, false].map((val) => {
                    const selected = answers[q.id] === val;
                    return (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: val }))}
                        className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                          selected
                            ? "border-lime/60 bg-lime/10 text-lime"
                            : "border-line bg-[#0b0e14] text-[#cfd8e3] hover:border-lineStrong"
                        }`}
                      >
                        {val ? "True" : "False"}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "CODING_EXTERNAL" && (
                <div className="space-y-2.5 pt-1">
                  {q.externalUrl && (
                    <a
                      href={q.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#91a5ff] hover:underline"
                    >
                      Open problem externally <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <Input
                    type="url"
                    placeholder="https://leetcode.com/submissions/... or GitHub solution URL"
                    value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  />
                  <p className="text-[11px] text-[#7c8796]">
                    Solve on the external platform and submit your solution URL for tracking (no sandboxed code execution is claimed here).
                  </p>
                </div>
              )}
            </div>
          ))}

          <Button
            size="lg"
            disabled={submitting}
            onClick={submitAssessment}
            className="w-full"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Grading server-side..." : "Submit Assessment"}
          </Button>
        </div>
      )}

      {/* Results & Explanations */}
      {result && (
        <div className="space-y-5">
          <div
            className={`card-surface p-6 text-center space-y-3 ${
              result.passed ? "border-emerald-500/40 bg-[#0d1612]" : "border-rose-500/40 bg-[#181014]"
            }`}
          >
            {result.passed ? (
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            ) : (
              <XCircle className="mx-auto h-10 w-10 text-rose-400" />
            )}
            <h2 className="text-2xl font-bold text-white">
              {result.passed ? "Assessment Passed!" : "Keep Studying — Try Again"}
            </h2>
            <p className="font-mono text-3xl font-bold text-lime">{result.scorePercent}%</p>
            <p className="text-xs text-[#9aa5b5]">
              {result.correctCount} / {result.totalCount} questions correct · Passing threshold:{" "}
              {assessment.passPercent}%
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button variant="secondary" onClick={resetAttempt}>
                <RotateCcw className="h-4 w-4" /> Retry Assessment
              </Button>
              {assessment.roadmapSlug && (
                <Link
                  href={`/roadmaps/${assessment.roadmapSlug}`}
                  className="inline-flex h-9 items-center rounded-lg bg-lime px-4 text-sm font-semibold text-[#0f1308]"
                >
                  Return to Roadmap
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="eyebrow">Answer Review & Explanations</h3>
            {result.review.map((r, i) => (
              <div
                key={r.questionId}
                className={`card-surface p-4 space-y-2 border ${
                  r.isCorrect ? "border-emerald-500/25" : "border-rose-500/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-white">
                    {i + 1}. {r.prompt}
                  </p>
                  <Badge variant={r.isCorrect ? "emerald" : "rose"}>
                    {r.isCorrect ? "Correct" : "Missed"}
                  </Badge>
                </div>
                {!r.isCorrect && (
                  <p className="text-xs text-rose-200">
                    Expected:{" "}
                    <span className="font-mono">
                      {Array.isArray(r.correctAnswer)
                        ? r.correctAnswer.join(", ")
                        : String(r.correctAnswer)}
                    </span>
                  </p>
                )}
                <p className="text-xs text-[#9aa5b5] leading-relaxed">{r.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attempt History */}
      {attempts.length > 0 && (
        <div className="card-surface p-5 space-y-3">
          <h3 className="eyebrow">Attempt History</h3>
          <div className="divide-y divide-line">
            {attempts.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <Badge variant={a.passed ? "emerald" : "rose"}>
                    {a.passed ? "PASS" : "FAIL"}
                  </Badge>
                  <span className="font-mono text-white font-semibold">{a.scorePercent}%</span>
                  <span className="text-[#7c8796]">
                    ({a.correctCount}/{a.totalCount})
                  </span>
                </div>
                <span className="text-[#7c8796]">
                  {a.submittedAt ? new Date(a.submittedAt).toLocaleString() : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
