import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeNextStreak,
  getLevelProgress,
  levelFromXp,
  rankFromLevel,
} from "../lib/engines/gamification";
import { gradeQuestion, isAllowedCodingSubmissionUrl } from "../lib/engines/assessment";
import { computeNextReview } from "../lib/engines/revision";
import { getLocalDayNumber, getPeriodKey, isValidHttpUrl } from "../lib/utils";
import { ROADMAPS_SEED } from "../prisma/seed-data";

describe("SkillQuest progression & leveling", () => {
  it("computes progressive level thresholds accurately", () => {
    assert.equal(levelFromXp(0), 1);
    assert.equal(levelFromXp(199), 1);
    assert.equal(levelFromXp(200), 2);
    assert.equal(levelFromXp(599), 2);
    assert.equal(levelFromXp(600), 3);
    assert.equal(getLevelProgress(250).level, 2);
    assert.equal(getLevelProgress(250).xpToNext, 350);
  });

  it("maps ranks cleanly across level ranges", () => {
    assert.equal(rankFromLevel(1), "Novice");
    assert.equal(rankFromLevel(3), "Apprentice");
    assert.equal(rankFromLevel(5), "Builder");
    assert.equal(rankFromLevel(8), "Engineer");
    assert.equal(rankFromLevel(11), "ML Practitioner");
    assert.equal(rankFromLevel(15), "AI Specialist");
    assert.equal(rankFromLevel(20), "Senior AI Architect");
    assert.equal(rankFromLevel(25), "Grandmaster");
  });
});

describe("Timezone-aware streaks & period keys", () => {
  it("treats Asia/Kolkata midnight boundary accurately", () => {
    // 2026-12-19 18:29 UTC is 2026-12-19 23:59 IST
    const beforeMidnightIst = new Date("2026-12-19T18:29:00Z");
    // 2026-12-19 18:31 UTC is 2026-12-20 00:01 IST
    const afterMidnightIst = new Date("2026-12-19T18:31:00Z");

    assert.equal(getPeriodKey("DAILY", beforeMidnightIst, "Asia/Kolkata"), "D:2026-12-19");
    assert.equal(getPeriodKey("DAILY", afterMidnightIst, "Asia/Kolkata"), "D:2026-12-20");
    assert.equal(
      getLocalDayNumber(afterMidnightIst, "Asia/Kolkata") -
        getLocalDayNumber(beforeMidnightIst, "Asia/Kolkata"),
      1
    );
  });

  it("uses streak freeze once when exactly one day is missed", () => {
    const res = computeNextStreak({
      currentStreak: 6,
      lastActiveDate: new Date("2026-12-17T10:00:00Z"),
      now: new Date("2026-12-19T10:00:00Z"),
      timeZone: "UTC",
      streakFreezeCount: 1,
    });
    assert.equal(res.streak, 7);
    assert.equal(res.usedFreeze, true);
  });

  it("resets streak when 2+ days missed or no freeze available", () => {
    const res = computeNextStreak({
      currentStreak: 6,
      lastActiveDate: new Date("2026-12-17T10:00:00Z"),
      now: new Date("2026-12-19T10:00:00Z"),
      timeZone: "UTC",
      streakFreezeCount: 0,
    });
    assert.equal(res.streak, 1);
    assert.equal(res.usedFreeze, false);
  });
});

describe("Assessment grading & URL security", () => {
  it("grades multi-select order-independently", () => {
    const q = {
      id: "q1",
      assessmentId: "a1",
      order: 1,
      type: "MULTI_SELECT" as const,
      prompt: "",
      options: ["a", "b", "c"],
      correctAnswer: ["b", "a"],
      explanation: "",
      points: 2,
      externalUrl: null,
    };
    assert.equal(gradeQuestion(q, ["a", "b"]).isCorrect, true);
    assert.equal(gradeQuestion(q, ["a", "c"]).isCorrect, false);
  });

  it("rejects unsafe schemes and unrelated domains for external coding challenges", () => {
    assert.equal(isValidHttpUrl("javascript:alert(1)"), false);
    assert.equal(isAllowedCodingSubmissionUrl("javascript:alert(1)"), false);
    assert.equal(isAllowedCodingSubmissionUrl("https://evil.example.com/solution"), false);
    assert.equal(isAllowedCodingSubmissionUrl("https://leetcode.com/submissions/detail/123"), true);
    assert.equal(isAllowedCodingSubmissionUrl("https://github.com/Ramzin007/SkillQuest"), true);
  });
});

describe("SM-2 spaced repetition", () => {
  it("expands interval on good recall and resets on lapse", () => {
    const first = computeNextReview({ quality: 4, repetitions: 0, intervalDays: 1, easeFactor: 2.5 });
    assert.equal(first.intervalDays, 1);
    assert.equal(first.repetitions, 1);

    const second = computeNextReview({ quality: 4, repetitions: 1, intervalDays: 1, easeFactor: 2.5 });
    assert.equal(second.intervalDays, 6);

    const lapse = computeNextReview({ quality: 1, repetitions: 4, intervalDays: 20, easeFactor: 2.5 });
    assert.equal(lapse.repetitions, 0);
    assert.equal(lapse.intervalDays, 1);
  });
});

describe("Roadmap prerequisite DAG integrity", () => {
  it("contains 11 roadmaps with zero missing prerequisites and zero cycles", () => {
    assert.equal(ROADMAPS_SEED.length, 11);
    const slugs = new Set<string>();
    const adj = new Map<string, string[]>();
    for (const rm of ROADMAPS_SEED) {
      for (const mod of rm.modules) {
        for (const t of mod.topics) {
          assert.equal(slugs.has(t.slug), false, `Duplicate slug ${t.slug}`);
          slugs.add(t.slug);
          adj.set(t.slug, t.prereqs ?? []);
        }
      }
    }
    for (const [slug, prereqs] of adj) {
      for (const p of prereqs) {
        assert.equal(slugs.has(p), true, `Missing prereq ${p} for ${slug}`);
      }
    }
    const color = new Map<string, number>();
    const dfs = (n: string) => {
      color.set(n, 1);
      for (const next of adj.get(n) ?? []) {
        const c = color.get(next) ?? 0;
        assert.notEqual(c, 1, `Cycle detected at ${n} -> ${next}`);
        if (c === 0) dfs(next);
      }
      color.set(n, 2);
    };
    for (const s of slugs) {
      if ((color.get(s) ?? 0) === 0) dfs(s);
    }
  });
});
