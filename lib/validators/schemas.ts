import { z } from "zod";

export const registerSchema = z.object({
  username: z.string().trim().min(2, "Username must be at least 2 characters").max(32),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const resourceSchema = z.object({
  topicId: z.string().min(1, "Topic is required"),
  name: z.string().trim().min(2, "Name is required").max(160),
  platform: z.string().trim().min(1).max(60).optional().default("Official"),
  description: z.string().trim().max(600).optional().default(""),
  url: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine((v) => v.startsWith("https://") || v.startsWith("http://"), {
      message: "URL must start with http:// or https://",
    }),
  category: z.string().trim().min(2).max(60),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  durationMinutes: z.coerce.number().int().min(5).max(10000),
  resourceType: z.enum([
    "COURSE",
    "DOCUMENTATION",
    "VIDEO",
    "ARTICLE",
    "INTERACTIVE",
    "BOOK",
    "PRACTICE",
  ]),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(120),
  description: z.string().trim().min(10, "Add a brief description").max(1200),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  tier: z.enum(["MINI", "MAJOR"]),
  technologies: z.array(z.string().trim().min(1).max(40)).min(1, "Add at least one technology"),
  prerequisiteTopicIds: z.array(z.string()).optional().default([]),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(120),
        description: z.string().trim().max(400).optional().default(""),
        isMandatory: z.boolean().default(true),
      })
    )
    .min(1, "Add at least one milestone"),
});

export const projectUpdateSchema = z.object({
  githubUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.startsWith("https://") || v.startsWith("http://"), {
      message: "Invalid URL",
    }),
  deploymentUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.startsWith("https://") || v.startsWith("http://"), {
      message: "Invalid URL",
    }),
  notes: z.string().max(5000).optional(),
  manualApproved: z.boolean().optional(),
});

export const questCreateSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(500),
  cadence: z.enum(["DAILY", "WEEKLY", "LONG_TERM"]),
  category: z.string().trim().min(2).max(40).default("Custom"),
  targetCount: z.coerce.number().int().min(1).max(100),
  actionType: z
    .enum([
      "MANUAL",
      "STUDY_MINUTES",
      "COMPLETE_TOPIC",
      "SOLVE_DSA",
      "COMPLETE_RESOURCE",
      "PASS_ASSESSMENT",
      "COMPLETE_MILESTONE",
      "REVIEW_NOTES",
      "COMPLETE_PROJECT",
    ])
    .default("MANUAL"),
  roadmapId: z.string().optional().nullable(),
});

export const studySessionSchema = z.object({
  roadmapId: z.string().optional().nullable(),
  topicId: z.string().optional().nullable(),
  durationMinutes: z.coerce.number().int().min(1).max(600),
  notes: z.string().trim().max(600).optional().default(""),
});

export const noteSchema = z.object({
  content: z.string().max(20000).default(""),
  keyConcepts: z.string().max(4000).default(""),
  revisionChecklist: z
    .array(z.object({ label: z.string().max(200), done: z.boolean() }))
    .optional(),
  isBookmarked: z.boolean().default(false),
  needsRevision: z.boolean().default(false),
});

export const profileUpdateSchema = z.object({
  username: z.string().trim().min(2).max(32),
  bio: z.string().trim().max(400).optional().default(""),
  careerGoal: z.string().trim().min(3).max(200),
  targetRole: z.string().trim().min(2).max(80),
  dailyGoalMinutes: z.coerce.number().int().min(10).max(480),
  timezone: z.string().trim().min(2).max(64).optional().default("Asia/Kolkata"),
  avatarUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.startsWith("https://") || v.startsWith("http://"), {
      message: "Avatar URL must be http(s)",
    }),
});
