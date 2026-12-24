# StudySync — 5-Minute Live Evaluation Demo Script

Keep two browser windows or tabs ready:
- **Tab 1:** StudySync live or local app logged into the seeded account (`demo@studysync.app` / `temporary password printed in the local demo terminal`)
- **Tab 2:** GitHub repo (showing commit history & passing CI workflow) or `docs/ALGORITHM_EXPLANATION.md`

---

### Minute 0:00 – 0:40 | Introduction & Problem Statement
- Show the **Landing Page** briefly.
- *"Good morning Sir/Ma'am. This is **StudySync — Plan Smarter. Study Better.**, a MERN-stack Smart Academic and Backlog Management System built to solve a real student problem: generic to-do lists ignore exam proximity, subject difficulty, remaining syllabus, daily capacity, and missed tasks."*
- Highlight that all authentication uses **bcrypt + HTTP-only JWT cookies + double-submit CSRF tokens**, and all data is isolated per student in MongoDB.

### Minute 0:40 – 1:30 | Personalized Dashboard
- Log in as `demo@studysync.app` / `temporary password printed in the local demo terminal`.
- Point out:
  - KPI strip (Subjects, Topics Completed, Total Study Hours, Study Streak)
  - Weekly Productivity chart & Subject Progress chart (all computed from MongoDB aggregations — zero fake numbers)
  - Today's study schedule & Upcoming Deadlines panel
  - Bell notification popover showing deadlines within 7 days
  - Toggle **Dark Mode** quickly to show theme support (and switch back if preferred).

### Minute 1:30 – 2:30 | Subjects, Syllabus & Backlogs
- Open **Subjects** → click **Data Structures & Algorithms (`CS201`)**.
- Toggle one syllabus topic checkbox → show the **completion percentage update immediately** from the database.
- Open **Backlogs** → click the **Overdue** tab to show pending lectures and missed task badges (`Missed ×2`).
- Mention: *"Clicking 'Missed' increments `missedCount` in MongoDB, which directly boosts the task's priority score inside the scheduler."*

### Minute 2:30 – 3:40 | Flagship: Smart Study Scheduler (DSA Highlight)
- Open **Smart Scheduler**.
- Explain clearly: *"This is an original deterministic rule-based scheduler — no paid AI API — built with a custom **Binary Max-Heap (`PriorityQueue`)**, Hash Maps, and greedy non-overlapping interval allocation."*
- Click a scheduled block (e.g., DSA / DBMS backlog) to open the **Priority Score Breakdown Modal**.
  - Read out the exact explanation bullets (Urgency, Exam Proximity, User Priority, Difficulty, Remaining Syllabus, Missed Penalty).
- Click **Lock slot**, then click **Regenerate Plan** → show that the locked session is preserved while remaining blocks re-allocate cleanly without overlaps.
- Mention **Move / Resize** rejects overlapping times with HTTP `409 Conflict`, and overload tasks appear honestly in the Unscheduled Overflow table.

### Minute 3:40 – 4:15 | Pomodoro Timer & Tracker
- Open **Pomodoro Timer** → start the 25-minute focus timer → point out the live mini timer pill in the top header.
- Refresh the page (`F5`) → show **timer recovery** using persisted `endTimestamp` in `localStorage`.
- Mention `clientSessionId` sparse unique index prevents duplicate session saves in MongoDB.
- Open **Exams & Tasks** → briefly switch to **Calendar View** showing exams and assignments plotted together.

### Minute 4:15 – 4:50 | Analytics, Safe Notes & CSV Export
- Open **Analytics** → point out Daily Study Hours, Planned vs Actual Weekly Time, Subject Distribution donut, Backlog Reduction Trend, and the **16-week GitHub-style Productivity Heatmap**.
- Mention **Export CSV** neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`).
- Open **Notes** → show split Markdown editor & live preview protected by `rehype-sanitize`.

### Minute 4:50 – 5:00 | Wrap-Up & Engineering Quality
- Mention automated test suites (Vitest unit, Supertest + MongoDB integration, React Testing Library, Playwright E2E), ESLint, GitHub Actions CI, and single-service Express+React deployment readiness.
- Invite questions!
