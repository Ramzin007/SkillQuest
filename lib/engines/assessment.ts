import type { Question } from "@prisma/client";
import { isValidHttpUrl } from "@/lib/utils";

export const ALLOWED_CODING_HOSTS = [
  "leetcode.com",
  "github.com",
  "gist.github.com",
  "neetcode.io",
  "geeksforgeeks.org",
  "codeforces.com",
  "hackerrank.com",
  "atcoder.jp",
  "codechef.com",
] as const;

export function isAllowedCodingSubmissionUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!isValidHttpUrl(trimmed)) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase().replace(/^www\./, "");
    return ALLOWED_CODING_HOSTS.some(
      (allowed) => host === allowed || host.endsWith("." + allowed)
    );
  } catch {
    return false;
  }
}

export interface GradedAnswer {
  questionId: string;
  selectedAnswer: unknown;
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  correctAnswer: unknown;
  explanation: string;
}

/**
 * Strictly server-side grading for every supported question type.
 * Never trusts client-provided correctness flags or scores.
 */
export function gradeQuestion(question: Question, submitted: unknown): GradedAnswer {
  const maxPoints = question.points ?? 1;
  let isCorrect = false;

  if (question.type === "MCQ") {
    isCorrect =
      typeof submitted === "string" &&
      typeof question.correctAnswer === "string" &&
      submitted.trim() === question.correctAnswer.trim();
  } else if (question.type === "TRUE_FALSE") {
    isCorrect = typeof submitted === "boolean" && submitted === question.correctAnswer;
  } else if (question.type === "MULTI_SELECT") {
    if (Array.isArray(submitted) && Array.isArray(question.correctAnswer)) {
      const a = [...new Set(submitted.map(String).map((s) => s.trim()))].sort();
      const b = [...new Set(question.correctAnswer.map(String).map((s) => s.trim()))].sort();
      isCorrect = a.length === b.length && a.every((v, i) => v === b[i]);
    }
  } else if (question.type === "CODING_EXTERNAL") {
    // Reject unrelated domains & unsafe schemes; only accept real coding platform URLs.
    isCorrect = typeof submitted === "string" && isAllowedCodingSubmissionUrl(submitted);
  } else if (question.type === "PRACTICAL_CHECK") {
    isCorrect = submitted === true || (typeof submitted === "string" && submitted.trim().length >= 5);
  }

  return {
    questionId: question.id,
    selectedAnswer: submitted ?? null,
    isCorrect,
    earnedPoints: isCorrect ? maxPoints : 0,
    maxPoints,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
  };
}
