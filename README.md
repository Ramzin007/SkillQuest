# SkillQuest

Gamified personal learning and career development RPG built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Framer Motion**, **Auth.js v5**, **Zod**, **React Hook Form**, **Prisma ORM**, and **PostgreSQL (Neon)**.

## Features Implemented

- **Authentication & Player Profile**: Email/password registration and login (`bcryptjs` + Auth.js JWT sessions), player level curve, rank ladder (`Novice` → `Grandmaster`), daily streak tracking, avatar, bio, target role, and daily study goal.
- **11 Career Roadmaps (147 Topics)**: Python Programming, Mathematics for AI, Machine Learning, Deep Learning, Generative AI, AI Agents, Production AI Engineering, Flutter Development, DSA (C++), CS Fundamentals, and Cloud & DevOps — organized into normalized `Roadmap` → `Module` → `Topic` tables.
- **Reusable Dependency & Unlocking Engine** (`lib/engines/dependency.ts`): Supports multi-prerequisite and cross-roadmap dependencies, circular-dependency prevention (DFS cycle detection), and server-validated topic/project state resolution (`LOCKED`, `AVAILABLE`, `IN_PROGRESS`, `ASSESSMENT_PENDING`, `COMPLETED`).
- **Curated Resource Library**: Real official links across CS50P, Python Docs, Kaggle Learn, Khan Academy, 3Blue1Brown, Coursera, Google ML Crash Course, Scikit-learn, fast.ai, PyTorch, Hugging Face, DeepLearning.AI, Dart/Flutter Docs & Codelabs, NeetCode, LeetCode, GeeksforGeeks, FastAPI, Docker, GitHub Skills, and AWS Skill Builder — plus completion tracking and full custom CRUD (add/edit/delete).
- **Assessment Engine**: Timed MCQ, multi-select, true/false, and external coding URL assessments (honestly tracks LeetCode/GitHub URLs without faking code execution). Strictly server-side grading, hidden answers until submission, explanations, retry flow, and attempt history.
- **Projects Management**: 4 seeded career projects (`Flutter Mobile Application`, `PhishGuard AI`, `AI Research Assistant`, `AI Agent`) with prerequisite gates, mandatory milestones, evaluation checklists, GitHub/deployment URLs, retrospective notes, manual approval, and custom project creation.
- **Quests & Achievements**: Daily, weekly, and long-term quests (respecting locked topic prerequisites), custom quests, 14 achievements across 4 rarities, animated XP/level-up/badge notifications, and an immutable `XPTransaction` ledger with `@@unique([userId, idempotencyKey])` anti-cheat protection.
- **Statistics & Study Time Tracking**: Recharts interactive analytics for cumulative XP, actual logged study minutes vs estimated roadmap duration, roadmap completion percentages, and assessment score trends with date/roadmap filters.
- **Notes & Spaced-Repetition Revision**: Per-topic study notes, key concepts, bookmarks, review flags, and an SM-2 inspired revision queue.
- **Global Command Palette**: Press `Ctrl+K` / `⌘+K` to jump to any roadmap, topic, resource, assessment, or project.

## Setup

1. Copy `.env.example` to `.env` and configure:
   - `DATABASE_URL` (pooled Neon/Postgres URL)
   - `DATABASE_URL_UNPOOLED` (direct Postgres URL for migrations)
   - `AUTH_SECRET` (long random secret)
2. Install dependencies: `npm install`
3. Generate Prisma client: `npx prisma generate`
4. Push schema / run migrations: `npx prisma migrate deploy` (or `npm run db:push`)
5. Seed the catalog (idempotent): `npm run db:seed`
6. Run locally: `npm run dev`

## Architecture Notes

- All XP awards, prerequisite checks, assessment grading, and project completions execute strictly server-side inside Prisma transactions.
- Never commit `.env` or `.env.local` files.
