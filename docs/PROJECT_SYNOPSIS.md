# StudySync — Project Synopsis

**Project Title:** StudySync — Smart Academic and Backlog Management System  
**Tagline:** Plan Smarter. Study Better.  
**Domain:** Full Stack Web Development (MERN Stack)  
**Target Users:** College / Undergraduate Engineering Students  

---

## 1. Abstract / Problem Statement

College students routinely juggle multiple concurrent courses, pending recorded lectures, incomplete syllabus chapters, lab practicals, assignment deadlines, and approaching examinations. Generic to-do list applications treat every task as a flat checklist item and fail to account for subject difficulty, remaining syllabus volume, exam proximity, daily study-hour capacity, and previously missed sessions.

**StudySync** is a centralized, responsive full-stack MERN application designed to solve this gap. It combines structured subject and syllabus tracking, categorized backlog management, an original **rule-based weighted priority scheduling algorithm** (built with a Binary Max-Heap and greedy non-overlapping interval allocation), a refresh-resilient Pomodoro focus timer, an assignment/exam tracker with calendar view, MongoDB aggregation-powered analytics with CSV export, and sanitized Markdown notes.

## 2. Objectives

1. Provide secure, isolated student accounts using bcrypt password hashing, JWT authentication in HTTP-only cookies, and double-submit CSRF protection.
2. Enable structured academic tracking across Subjects → Modules → Topics with real-time database-backed completion percentages.
3. Organize backlogs across five categories (`lecture`, `chapter`, `assignment`, `revision`, `practical`) with overdue and high-priority filtering.
4. Implement a transparent, deterministic scheduling algorithm that splits long tasks, prevents overlaps, preserves locked sessions, flags unschedulable overload, and explains every priority score.
5. Track actual focused study effort with a persistent Pomodoro timer backed by idempotent MongoDB session records.
6. Deliver interactive analytics charts, productivity heatmaps, and formula-safe CSV exports using MongoDB aggregation pipelines.
7. Maintain clean software engineering practices: MVC separation, Zod validation, ESLint/Prettier, automated tests, GitHub Actions CI, and single-service production deployment readiness.

## 3. Scope & Technology Stack

- **Frontend:** React 18, Vite 6, JavaScript ES6+, Tailwind CSS v3, React Router v6, Axios, Recharts, Lucide React, React Hook Form, Framer Motion, React Markdown + `rehype-sanitize`.
- **Backend:** Node.js, Express 4, Mongoose 8, JWT, `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`, `cookie-parser`, `morgan`.
- **Database:** MongoDB (local MongoDB 9.0 for development/testing; MongoDB Atlas for cloud deployment).
- **Testing & CI:** Vitest, Supertest, React Testing Library, Playwright (E2E scaffold), ESLint, Prettier, GitHub Actions.

## 4. Key Modules

1. Authentication & User Preferences
2. Personalized Dashboard
3. Subject, Module & Topic Management
4. Backlog Management System
5. Smart Study Scheduler (Binary Max-Heap + Weighted Scoring)
6. Pomodoro Study Timer (with Refresh Recovery)
7. Assignment & Exam Tracker (with Calendar View & Countdowns)
8. Analytics & Reports (with 16-Week Heatmap & CSV Export)
9. Markdown Notes Management (with Safe Sanitization)
10. Settings & Account Lifecycle

## 5. Expected Outcomes

A fully functional, tested, responsive MERN web application demonstrating strong DSA fundamentals, clean REST API design, relational modeling in MongoDB, security hygiene, and clear documentation suitable for academic evaluation and technical viva defense.
