# StudySync — College Submission Checklist

Use this honest checklist before your final evaluation. Items requiring your own external accounts (GitHub push, MongoDB Atlas, Render live URL) remain unchecked until you complete them.

## Technical & Feature Requirements
- [x] Full MERN stack (MongoDB, Express.js, React.js, Node.js)
- [x] Real frontend ↔ backend REST API integration (zero fake data)
- [x] Registration, login, logout, HTTP-only JWT cookie, CSRF double-submit token
- [x] Per-user data isolation verified by automated integration tests
- [x] Profile update, password change, typed `DELETE` account cascade deletion
- [x] Personalized Dashboard backed by live MongoDB aggregation queries
- [x] Subjects, modules, topics CRUD with live completion percentages
- [x] Backlog management with High Priority, Overdue, Upcoming, Completed filters
- [x] Smart Study Scheduler (custom Binary Max-Heap, weighted formula, splitting, lock preservation, overlap rejection, overload notices, explanations)
- [x] Pomodoro Timer (25/5/15/custom, refresh recovery, Web Audio chime, idempotent DB logging)
- [x] Assignments & Exams tracker with countdowns, overdue flags, Calendar view, header reminders
- [x] Analytics & Reports (Recharts trends, subject distribution, planned vs actual, backlog trend, 16-week heatmap, CSV export)
- [x] Notes Management (Markdown editor, tags, search, pin, safe `rehype-sanitize` preview)
- [x] Settings (profile, study hours, goals, light/dark/system theme, notifications, password, account deletion)
- [x] Responsive desktop/tablet/mobile layouts, skeletons, empty states, toasts, confirm dialogs, ErrorBoundary, custom 404

## Code Quality, Testing & CI
- [x] ESLint flat config (`0 errors`)
- [x] Prettier config present
- [x] Backend unit & integration tests executed against real MongoDB 9.0 (`24/24 passed`)
- [x] Frontend Vitest + React Testing Library tests executed (`6/6 passed`)
- [ ] Playwright E2E test verified *(update after run)*
- [x] Production Vite build (`npm run build`) succeeded
- [x] GitHub Actions CI workflow (`.github/workflows/ci.yml`) configured
- [x] Postman collection (`docs/StudySync.postman_collection.json`) included
- [x] Zero secrets committed (`.env` gitignored; `.env.example` provided)

## Documentation & Viva Preparation
- [x] `README.md` with architecture & ER Mermaid diagrams
- [x] `DEVELOPMENT_LOG.md`
- [x] `docs/PROJECT_REPORT.md`
- [x] `docs/PROJECT_SYNOPSIS.md`
- [x] `docs/SYSTEM_ARCHITECTURE.md`
- [x] `docs/DATABASE_DESIGN.md`
- [x] `docs/API_DOCUMENTATION.md`
- [x] `docs/ALGORITHM_EXPLANATION.md`
- [x] `docs/TESTING_REPORT.md`
- [x] `docs/DEPLOYMENT_GUIDE.md`
- [x] `docs/VIVA_QUESTIONS.md` (55 Q&A)
- [x] `docs/PROJECT_EXPLANATION.md` (English + Hinglish walkthrough)
- [x] `docs/DEMO_SCRIPT.md` (5-minute live evaluation script)

## External Account Actions (Manual Student Steps)
- [ ] Verify Git global email includes `.com` (or GitHub noreply email)
- [ ] Create GitHub repository and push `main` branch (`git push -u origin main`)
- [ ] Confirm ≥ 50 genuine commits appear on GitHub default branch (target 60–70)
- [ ] Confirm GitHub Actions CI passes on GitHub
- [ ] Create free MongoDB Atlas cluster & copy `MONGO_URI`
- [ ] Deploy on Render free web service using `render.yaml`
- [ ] Independently verify live URL (health check, register, login, CRUD, refresh, mobile)
- [ ] Add verified live deployment link and GitHub repo URL to the top of `README.md`
