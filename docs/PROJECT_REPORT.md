# StudySync — Full Project Report

**Project Title:** StudySync — Smart Academic and Backlog Management System  
**Tagline:** Plan Smarter. Study Better.  
**Technology Stack:** MongoDB, Express.js, React.js, Node.js (MERN)

---

## 1. Abstract

StudySync is a full-stack academic productivity web application designed for college students managing multiple subjects, pending lectures, incomplete syllabus chapters, lab practicals, assignments, and approaching examinations. Unlike flat checklist tools, StudySync computes a deterministic weighted priority score for every pending task using deadline urgency, exam proximity, user-defined priority, subject difficulty, remaining syllabus ratio, and missed task history. Using a custom Binary Max-Heap priority queue and greedy interval allocation, it produces conflict-free weekly study plans while explaining each priority score transparently. Combined with a refresh-resilient Pomodoro focus timer, assignment/exam calendar, MongoDB aggregation analytics, CSV export, and sanitized Markdown notes, StudySync delivers an integrated workspace backed by secure HTTP-only JWT authentication and strict per-user data isolation.

## 2. Introduction

Engineering and undergraduate students face overlapping coursework deadlines each semester. Missing even a few lectures creates compounding academic backlogs across multiple subjects. Students typically scatter syllabus checklists, assignment reminders, notes, and timers across disconnected tools, making it hard to decide *what to study right now* given finite daily hours.

StudySync consolidates these workflows into a single MERN web application where every module shares the same underlying MongoDB data model and feeds directly into scheduling and analytics.

## 3. Problem Statement

Traditional task managers fail college students in four specific ways:
1. They treat tasks as flat items without linking them to subject difficulty or remaining syllabus percentage.
2. They ignore approaching examination dates on the same subject when ordering daily study work.
3. They lack capacity-aware scheduling that splits large tasks, prevents overlaps, and flags realistic overload.
4. They offer no closed-loop feedback connecting missed sessions, actual Pomodoro focus logs, and backlog burndown trends.

## 4. Review of Existing Approaches

General productivity apps address isolated pieces of this workflow:
- **Linear / Todoist-style task lists** excel at task capture and filtering but do not model subject syllabus completion or capacity-aware time allocation around exams.
- **Notion-style note workspaces** offer flexible documents and tables but require significant manual template setup and lack a built-in weighted DSA scheduler.
- **Standalone Pomodoro timers** measure focus blocks without linking completed sessions to syllabus progress, backlog tasks, or planned-vs-actual analytics.

StudySync synthesizes the core academic advantages of these tools into one cohesive, purpose-built MERN application with an explainable scheduling engine.

## 5. Proposed Solution

StudySync provides:
- Unified relational-style MongoDB schema across 10 collections scoped strictly to each authenticated student.
- Live syllabus progress tracking (`Subjects → Modules → Topics`).
- Categorized backlog management with overdue detection and missed-task tracking.
- Explainable rule-based **Smart Study Scheduler** implemented from scratch in pure JavaScript (`server/algorithms/priorityQueue.js`, `server/algorithms/scheduler.js`).
- Persistent Pomodoro study timer with idempotent MongoDB session recording.
- Assignment & Exam tracker with countdowns and monthly calendar view.
- Aggregation-powered analytics dashboard with CSV export and formula-injection protection.
- Safe Markdown study notes (`react-markdown` + `remark-gfm` + `rehype-sanitize`).

## 6. Objectives

- Deliver a responsive, accessible full-stack web application satisfying all MERN architectural principles.
- Implement strong authentication, CSRF protection, validation, sanitization, and resource-level authorization.
- Demonstrate core Computer Science fundamentals through a documented Binary Max-Heap priority queue and greedy interval scheduler.
- Verify correctness through automated unit, component, integration, and end-to-end tests.

## 7. Functional Requirements

1. **Auth & Account:** Register, login, logout, session persistence, profile edit, password change, preferences update, typed-confirmation account deletion.
2. **Dashboard:** Real-time KPIs, daily goal status, 7-day productivity chart, subject progress chart, today's schedule, upcoming deadlines, recent activity.
3. **Subjects:** Full CRUD, unique code per user, difficulty (1–5), credits, accent color, embedded modules, referenced topics, live completion %.
4. **Backlogs:** Full CRUD, 5 categories, priority levels, due dates, overdue detection, missed count increment, search/sort/filter.
5. **Smart Scheduler:** Weekly generation, weighted priority scoring, chunk splitting, overlap prevention, lock preservation, manual move/resize, complete-and-log, reschedule missed, overload warnings, plain-English explanations.
6. **Pomodoro Timer:** 25/5/15/custom modes, start/pause/resume/reset, Web Audio chime, refresh recovery, subject/task links, session history, manual log.
7. **Tracker:** Assignment CRUD/submission toggle, Exam CRUD/live countdowns, monthly calendar view, header deadline bell.
8. **Analytics:** Date-range filtering (7d/30d/90d/custom), daily/weekly/monthly trends, subject time distribution, planned vs actual, backlog trend, 16-week productivity heatmap, safe CSV export.
9. **Notes:** CRUD, search, subject & tag filters, pinning, live sanitized Markdown preview.
10. **Settings:** Profile, study hours, daily goal, max session/break gaps, theme toggle, notification prefs, password change, cascade account deletion.

## 8. Non-Functional Requirements

- **Security:** `bcryptjs` cost 10, HTTP-only JWT cookies, double-submit CSRF tokens, `helmet`, strict CORS, rate limiting, Zod validation, `$`/`.` operator stripping, `rehype-sanitize`, CSV formula neutralization.
- **Usability:** Responsive layout across desktop (`1440px`), tablet, and mobile (`390px`), light/dark themes, loading skeletons, empty states, confirmation dialogs, toast feedback.
- **Maintainability:** Modular MVC backend, reusable UI primitives, ESLint flat config, Prettier, Conventional Commits, comprehensive docs.
- **Reliability:** Graceful error handling (`ErrorBoundary` on client, centralized middleware on server), idempotent timer saves, MongoDB health endpoint.

## 9. Software & Hardware Requirements

- **Software:** Node.js ≥ 20 (developed on `v25.6.1`), npm ≥ 10 (`11.9.0`), MongoDB ≥ 7 (tested locally on `9.0`), Git (`2.51.2`), modern Chromium/Firefox/Edge browser.
- **Hardware:** Standard student laptop (4 GB RAM minimum, 8 GB recommended for dev + MongoDB + browser).

## 10. System Architecture

See detailed Mermaid diagram and request lifecycle in [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md).

## 11. Database Design

StudySync uses 10 Mongoose collections with compound ownership indexes and MongoDB aggregation pipelines. See full ER diagram and embedding/referencing rationale in [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## 12. Data Flow Diagrams (DFD)

```mermaid
flowchart TD
  Student["Student (Browser)"]
  SPA["React SPA\n(Forms, Charts, Timer)"]
  API["Express REST API\n(Auth, CSRF, Zod)"]
  Engine["Scheduler & Analytics\n(Max-Heap + Aggregations)"]
  Mongo[("MongoDB")]

  Student -- "Input / Clicks" --> SPA
  SPA -- "JSON + HTTP-only Cookie\n+ X-CSRF-Token" --> API
  API -- "Validate & Scope by userId" --> Engine
  Engine -- "Read / Write Documents" --> Mongo
  Mongo -- "Docs / Aggregated Metrics" --> Engine
  Engine -- "Schedule / Stats / CSV" --> API
  API -- "Normalized JSON / Blob" --> SPA
  SPA -- "Interactive UI" --> Student
```

## 13. Implementation Overview

- **Backend:** Express 4 factory (`server/app.js`) separates app construction from `server/server.js` startup/shutdown logic. All routes use `asyncHandler`, Zod validators, and ownership verification helpers (`server/utils/ownership.js`).
- **Frontend:** Vite 6 + React 18 SPA organized into `pages/`, `components/ui/`, `context/`, `layouts/`, `routes/`, `services/`, and `utils/`. Code-splitting via `manualChunks` separates vendor bundles (`react-vendor`, `charts`, `motion`, `markdown`).
- **Seed Script:** `server/scripts/seed.js` populates a standalone fictional demo student (`demo@studysync.app`) with 4 CS courses, 20 topics, 7 backlogs, 3 exams, 4 assignments, 3 Markdown notes, 45 days of realistic study sessions, and an initial weekly schedule. Refuses to run automatically in production.

## 14. Algorithms

Full formula, data structures, pseudocode steps, and `O(S + T log T + C · D · L)` complexity analysis are documented in [ALGORITHM_EXPLANATION.md](ALGORITHM_EXPLANATION.md).

## 15. Testing

Real test execution results across unit, component, integration (real MongoDB 9.0), and E2E suites are documented honestly in [TESTING_REPORT.md](TESTING_REPORT.md).

## 16. Results

The application builds cleanly (`npm run build`), passes ESLint with `0 errors`, passes all backend and frontend automated test suites, and persists all data reliably across page refreshes in MongoDB. *(Live deployment URL will be added after external Render/Atlas deployment is completed by the repository owner.)*

## 17. Limitations

- The greedy scheduler uses one contiguous preferred study window per day rather than split morning/evening blocks.
- No password reset email flow or third-party Google Calendar sync is implemented yet.
- Free-tier Render hosting sleeps after inactivity (~15 min), introducing a cold-start delay on the first request.

## 18. Future Scope

- Multi-window daily availability (e.g., 7–9 AM and 6–10 PM around lecture timetables).
- Spaced-repetition revision scheduling (SM-2 style intervals).
- `.ics` calendar export and optional email deadline digests.
- Progressive Web App (PWA) offline support for notes and Pomodoro timer.

## 19. Conclusion

StudySync demonstrates how strong computer science fundamentals—relational-style document modeling, REST security best practices, a custom Binary Max-Heap priority scheduler, MongoDB aggregation pipelines, and clean React UI engineering—come together to solve an authentic student productivity challenge without relying on opaque third-party AI APIs.

## 20. References

- React 18 Documentation — https://react.dev
- Express.js 4 Documentation — https://expressjs.com
- Mongoose 8 Documentation — https://mongoosejs.com/docs/
- MongoDB Aggregation Pipeline Manual — https://www.mongodb.com/docs/manual/aggregation/
- Tailwind CSS v3 Documentation — https://tailwindcss.com/docs
- Zod Schema Validation — https://zod.dev
- OWASP Cheat Sheet Series (CSRF, Password Storage, XSS Prevention) — https://cheatsheetseries.owasp.org
- Recharts Documentation — https://recharts.org
