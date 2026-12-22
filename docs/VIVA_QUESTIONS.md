# StudySync — 55 Technical Viva Questions & Answers

Concise, viva-ready answers mixing clear English and simple Hinglish explanations where helpful.

---

### A. Project Overview & Architecture (1–8)

1. **What is StudySync and what problem does it solve?**  
   StudySync is a MERN-stack Smart Academic and Backlog Management System. Generic to-do apps ignore exam dates, syllabus weight, difficulty, daily study capacity, and missed tasks; StudySync combines all of them with a weighted priority scheduler.

2. **Why did you choose the MERN stack?**  
   JavaScript across frontend (React), backend (Express/Node), and JSON-like MongoDB documents lets us share mental models, validation logic, and rapid iteration without context-switching languages.

3. **How does React talk to Express?**  
   Via Axios (`client/src/services/api.js`) sending HTTP requests (`GET`, `POST`, `PATCH`, `DELETE`) to `/api/*`. In dev, Vite proxies `/api` to port `5000`; in production, Express serves `client/dist` on the same origin.

4. **Why serve React `client/dist` from Express in production?**  
   Single-origin deployment avoids CORS complexity, keeps `SameSite=Lax` HTTP-only cookies working seamlessly, and requires only one free Render service.

5. **What is MVC architecture in your project?**  
   **Models** (`server/models/*.js`) handle MongoDB schema/persistence, **Controllers** (`server/controllers/*.js`) coordinate business logic and HTTP responses, and **Views** are rendered by the React SPA (`client/src/pages/*.jsx`).

6. **Why separate `app.js` and `server.js`?**  
   `app.js` builds and exports the Express app without calling `.listen()`, so Supertest can test routes directly in memory without port conflicts.

7. **What is the purpose of `asyncHandler`?**  
   Express 4 does not automatically forward rejected promises from `async` route handlers. Wrapping them in `asyncHandler` catches rejections and passes them to `next(err)` so the centralized error handler responds cleanly.

8. **What happens on a direct browser refresh of `/scheduler` in production?**  
   Express's SPA fallback route (`app.get('*', ...)`) checks if the path starts with `/api/`. If not, it sends `client/dist/index.html`, letting React Router render `/scheduler`.

---

### B. MongoDB & Mongoose (9–18)

9. **How many collections does StudySync use?**  
   Ten: `users`, `userpreferences`, `subjects`, `topics`, `tasks`, `studysessions`, `schedules`, `assignments`, `exams`, and `notes`.

10. **When did you choose embedding vs referencing?**  
    *Embedded:* `Subject.modules` and `Schedule.slots` (bounded arrays always read with their parent). *Referenced:* `Topic`, `Task`, `Assignment`, `Exam`, `Note`, `StudySession` (queried/updated/aggregated independently and kept unbounded).

11. **What does `unique: true` on `{ userId: 1, code: 1 }` in `Subject` do?**  
    A compound unique index: two different students can both have `CS201`, but the same student cannot create duplicate `CS201` subjects.

12. **What is a sparse unique index? Where did you use it?**  
    On `StudySession`: `{ userId: 1, clientSessionId: 1 }` with `sparse: true`. The pair must be unique for each student. The API creates an ID when one is missing because userId alone can cause a sparse compound index to include the record.

13. **What happens if a user deletes a Subject?**  
    Child `Topic` records belonging to that subject are deleted, while `Task`, `Assignment`, `Exam`, `Note`, and `StudySession` records keep existing with `subjectId: null` so logged study history is never lost.

14. **Why use `select: false` on `passwordHash`?**  
    So Mongoose never returns `passwordHash` in normal `find()`/`findById()` queries unless explicitly requested with `.select('+passwordHash')` during login or password change.

15. **What is a MongoDB Aggregation Pipeline?**  
    A multi-stage data-processing pipeline inside MongoDB (`$match` → `$group` → `$sort` → `$unwind`). We use it for dashboard KPIs, daily/monthly study hours, subject time share, heatmap buckets, and note tag counts.

16. **How do you prevent NoSQL operator injection (like `{ "$ne": null }`)?**  
    Two layers: `sanitizeRequest` middleware recursively deletes keys starting with `$` or containing `.`, and Zod validation enforces strict primitive types and drops unknown keys.

17. **What is `mongoose.set('strictQuery', true)`?**  
    Ensures query filter keys not defined in the schema are stripped instead of allowing unintended broad queries.

18. **Why is `seed.js` standalone and never auto-run in production?**  
    Running demo seeds automatically on startup could pollute real user data or overwrite accounts. We even block `seed.js` when `NODE_ENV === 'production'`.

---

### C. Authentication & Security (19–28)

19. **How are passwords stored securely?**  
    Hashed with `bcryptjs` using cost factor `10` (salt automatically embedded in each hash). Plaintext passwords are never logged or stored.

20. **Why store JWT in an HTTP-only cookie instead of `localStorage`?**  
    `localStorage` is readable by any injected JS (vulnerable to XSS). `httpOnly: true` cookies cannot be accessed via `document.cookie`.

21. **What does a JWT contain in StudySync?**  
    Only `{ sub: userId }`, `iat`, and `exp` signed with `JWT_SECRET` (minimum 32 characters enforced at startup). No sensitive fields or passwords go in the payload.

22. **How did you defend against CSRF?**  
    `SameSite=Lax` cookie policy + Origin header verification + **double-submit CSRF token** (`studysync_csrf` cookie echoed by Axios in `X-CSRF-Token` header and verified using `crypto.timingSafeEqual`).

23. **Why use `crypto.timingSafeEqual` for CSRF comparison?**  
    Prevents timing side-channel attacks by comparing token buffers in constant time rather than stopping at the first mismatching byte.

24. **How do you enforce user data isolation?**  
    Every query includes `userId: req.user._id`, and `utils/ownership.js` confirms any referenced `subjectId`, `topicId`, or `taskId` also belongs to `req.user._id` (returning `404` otherwise).

25. **What is Helmet?**  
    Express middleware that sets security HTTP headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`, HSTS in HTTPS, etc.) to reduce common web vulnerabilities.

26. **How does rate limiting help?**  
    `express-rate-limit` caps global API traffic (`400 / 15 min`) and restricts `/login` and `/register` (`30 / 15 min`) to mitigate brute-force and abuse.

27. **Why use `rehype-sanitize` with `react-markdown`?**  
    Prevents stored XSS if a user pastes `<script>` tags, inline `onerror` handlers, or `javascript:` links inside a note.

28. **How is CSV export secured?**  
    `escapeCsvCell` escapes RFC-4180 quotes/commas/newlines and prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) to neutralize spreadsheet formula injection.

---

### D. Smart Scheduling Algorithm & DSA (29–39)

29. **Is your Smart Scheduler AI or Machine Learning?**  
    No. It is an honest, deterministic **rule-based algorithm** built with classic Data Structures and Algorithms — no training data, no black box, and no paid API.

30. **Why did you implement a Binary Max-Heap (`PriorityQueue`)?**  
    Extracting the highest-priority task repeatedly takes `O(log T)` time using a heap vs `O(T)` linear scan, keeping priority queue logic modular and reusable.

31. **Explain the heap operations `push()` and `pop()`.**  
    `push` appends at the end and calls `_siftUp` swapping with parent `(i-1)/2` while higher priority. `pop` saves root `heap[0]`, moves last element to root, and calls `_siftDown` swapping with the larger child (`2i+1` / `2i+2`).

32. **What factors enter the weighted priority score?**  
    Urgency (2–32), Exam Proximity (0–20), User Priority (4–18), Subject Difficulty (0–15), Remaining Syllabus Ratio (0–10), and Missed Task Penalty (0–10), capped at 100.

33. **How do you break ties when two tasks share the same score?**  
    Deterministic comparator order: higher score → earlier `dueDate` → shorter `estimatedMinutes` (quick win) → alphabetical `title`.

34. **How does interval overlap detection work?**  
    Two half-open intervals `[startA, endA)` and `[startB, endB)` overlap iff `startA < endB && startB < endA`.

35. **How does task splitting work?**  
    Use the smallest of the daily cap, available window and session limit. Divide the duration by that limit, round the number of blocks up and distribute spare minutes evenly. For 91 minutes and a 60-minute limit the blocks are 46 and 45 minutes.

36. **How are manually locked slots preserved on regeneration?**  
    Locked and already-completed slots are inserted into their day buckets *before* the greedy loop runs, and their durations are subtracted from remaining day capacity and remaining task minutes.

37. **What happens if total workload exceeds available study time?**  
    Unplaced chunks are recorded in `unscheduledTasks[]` with remaining minutes and a clear reason, and an overload warning banner is surfaced in the UI.

38. **What is the time and space complexity of the scheduler?**  
    Time: `O(S + T log T + C · D · L)` where `S`=subjects/topics/exams, `T`=tasks, `C`=chunks, `D`=days (default 7), `L`=slots/day. Space: `O(S + T + C + D · L)`.

39. **Why is it a greedy heuristic and not globally optimal?**  
    It commits the highest-priority task's chunks to the earliest open gap without backtracking. A later task may then lack a suitable gap. Moving and locking a block lets the student change the result.

---

### E. React, Frontend & Timer (40–48)

40. **Why Context API instead of Redux?**  
    StudySync has four small global concerns (Auth, Theme, Toast, Timer). Context API avoids Redux boilerplate while keeping the codebase easy to follow and explain.

41. **Why Vite instead of Create React App?**  
    CRA is deprecated; Vite uses native ES modules for near-instant dev startup, fast HMR, and optimized Rollup production builds.

42. **How does the Pomodoro timer survive page refreshes without drifting?**  
    Instead of relying only on `setInterval` decrementing a counter, it persists `endTimestamp = Date.now() + remainingSeconds * 1000` in `localStorage` and computes remaining time from wall-clock difference on every tick and reload.

43. **How do you make the Pomodoro completion sound work without external `.mp3` files?**  
    Using the browser's built-in **Web Audio API** (`AudioContext` + `OscillatorNode`) playing a soft three-note chime.

44. **Why use React Hook Form?**  
    Minimal re-renders using uncontrolled inputs with declarative validation rules and clean error messages.

45. **How is Dark Mode implemented?**  
    Tailwind CSS `darkMode: 'class'`. `ThemeContext` toggles the `dark` class on `<html>`, persists choice in `localStorage`, and syncs preference to MongoDB.

46. **What is the role of `ErrorBoundary`?**  
    Catches runtime JS errors inside child React trees so a component bug shows a graceful recovery card instead of a blank white screen.

47. **How does `ProtectedRoute` handle unauthenticated visits?**  
    While `/api/auth/me` is still hydrating it renders a loader; if unauthenticated it redirects to `/login` with `state={{ from: location.pathname }}` so login returns the user where they wanted to go.

48. **How is the GitHub-style productivity heatmap built?**  
    Backend returns 112 daily buckets (`level 0..4` from logged minutes); React renders 16 flex columns × 7 tiles styled for light and dark palettes with native hover tooltips showing exact date and minutes.

---

### F. Testing, Git & Deployment (49–55)

49. **What testing pyramid did you implement?**  
    Unit tests (scheduler Max-Heap, scoring, splitting, overlap, client formatters), Component tests (React Testing Library on Login/Register validation and safe Markdown XSS stripping), API Integration tests (Supertest against a real local MongoDB instance), and Playwright E2E workflow tests.

50. **How do your backend integration tests run without mocking MongoDB?**  
    `server/tests/testDb.js` connects to `MONGO_URI_TEST` in CI (GitHub Actions `mongo:7` service container) or automatically launches a temporary local `mongod.exe` process on an ephemeral port locally, wiping collections between tests.

51. **What are Conventional Commits and why use them?**  
    Structured commit messages (`feat:`, `fix:`, `test:`, `chore:`, `docs:`) that make Git history searchable, readable, and easy to review across milestones.

52. **What does your GitHub Actions CI workflow verify?**  
    On every push and PR to `main`, it installs dependencies (`npm ci`), spins up MongoDB 7, runs ESLint, runs backend tests, runs frontend tests, and builds `client/dist`.

53. **What does `GET /api/health` check?**  
    Returns HTTP `200` with `"database": "connected"` when MongoDB is ready, or `503` degraded otherwise — used by Render for health monitoring.

54. **What are the current limitations of StudySync?**  
    Greedy scheduler assumes one contiguous study window per day; no real-time WebSocket multi-tab sync or external Google Calendar integration yet; Render free tier sleeps after inactivity.

55. **What realistic future improvements would you add?**  
    Split morning/evening study windows, Google Calendar `.ics` export, password reset via email token, spaced-repetition revision intervals, and PWA offline support.
