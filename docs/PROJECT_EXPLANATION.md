# StudySync — Beginner-Friendly Project Explanation (English + Hinglish)

Yeh guide specially ek **2nd-year B.Tech CSE student** ke liye likhi gayi hai taaki aap poora **StudySync** project aasani se samajh sako aur college viva mein confidently explain kar sako!

---

## 1. Poora Project Kaise Kaam Karta Hai? (Big Picture)

Socho StudySync ek **smart digital study desk** hai jo teen layers mein bana hai:

1. **Frontend (`client/` — React + Vite + Tailwind CSS):**
   Yeh woh screen hai jo user browser mein dekhta hai — Dashboard, Subjects, Backlogs, Scheduler, Pomodoro Timer, Notes, Analytics.
2. **Backend (`server/` — Node.js + Express.js):**
   Yeh dimaag aur security guard hai. Jab user button dabata hai (e.g., "Add Subject" ya "Generate Schedule"), frontend Axios ke through backend ke REST API ko request bhejta hai. Backend check karta hai ki user logged in hai ya nahi, data valid hai ya nahi, aur phir database se baat karta hai.
3. **Database (MongoDB + Mongoose):**
   Yeh permanent storage (almirah) hai. Chahe laptop band ho ya page refresh ho, saare subjects, topics, backlogs, notes, exams, aur study sessions yahan safe rehte hain.

**Simple Flow:**
`User clicks button → React component → Axios (services/index.js) → Express Route → Middleware (Auth + CSRF + Zod) → Controller → Mongoose Model → MongoDB → JSON Response → React UI updates!`

---

## 2. Har Major Folder Ka Purpose

| Folder | Kaam (Simple Explanation) |
| --- | --- |
| `client/src/pages/` | Har URL page ek file hai (DashboardPage, SubjectsPage, SchedulerPage, etc.). |
| `client/src/components/ui/` | Reusable building blocks — `Modal`, `ConfirmDialog`, `Badge`, `Skeleton`, `EmptyState`, `ErrorBoundary`. Bar-bar same UI code nahi likhna padta (DRY principle). |
| `client/src/context/` | Global state: `AuthContext` (kaun login hai), `ThemeContext` (light/dark), `ToastContext` (success/error popups), `TimerContext` (Pomodoro jo page change karne pe bhi chalta rehta hai!). |
| `client/src/services/` | `api.js` (Axios setup + CSRF header) aur `index.js` (saari API call functions). |
| `client/src/layouts/` | `AppLayout` (sidebar + top header + bell notifications) aur `AuthLayout` (login/register screen). |
| `server/models/` | 10 Mongoose schemas — define karte hain database mein har document ka structure aur indexes. |
| `server/validators/` | Zod schemas — backend pe aane wale galat data ko controller se pehle hi rok dete hain. |
| `server/middleware/` | Guards: `auth.js` (JWT verify), `csrf.js` (CSRF token check), `sanitize.js` (NoSQL injection block), `rateLimiter.js` (spam requests block), `errorHandler.js` (central error response). |
| `server/controllers/` | Actual API logic (CRUD, response formatting). |
| `server/routes/` | URL paths ko sahi middleware aur controller se jodte hain. |
| `server/algorithms/` | Flagship DSA code: `priorityQueue.js` (Binary Max-Heap) aur `scheduler.js` (weighted priority + greedy slot allocator). |
| `server/services/` | Heavy MongoDB aggregation pipelines (`dashboardService.js`, `analyticsService.js`) taaki controllers clean rahein. |
| `server/tests/` | Vitest + Supertest automated tests. |
| `server/scripts/seed.js` | Standalone script jo demonstration ke liye fake student data insert karta hai (`npm run seed`). |

---

## 3. Authentication, Passwords & JWT Kaise Kaam Karte Hain?

- **Password Security (`bcryptjs`):**
  Hum plain password database mein **kabhi save nahi karte**. Register karte waqt `bcrypt.hash(password, 10)` ek one-way salted hash banaata hai (cost factor 10). Login pe `bcrypt.compare()` typed password ko hash se match karta hai.
- **JWT in HTTP-Only Cookie:**
  Login/Register success hone pe server ek signed **JWT token** (`{ sub: userId }`) banata hai aur browser ko **`httpOnly: true` cookie** (`studysync_token`) mein bhejta hai.
  - Fayda? Browser ka JavaScript (`document.cookie`) is cookie ko read nahi kar sakta, isliye XSS attack mein token chori nahi hota!
  - Har API request pe browser automatically yeh cookie server ko bhej deta hai.
- **CSRF Protection (Double-Submit Token):**
  Cookies automatically jaati hain, isliye ek aur security layer lagayi: server ek normal cookie `studysync_csrf` set karta hai, aur frontend ka Axios interceptor (`api.js`) us value ko read karke **`X-CSRF-Token` header** mein bhejta hai. Server `crypto.timingSafeEqual` se dono compare karta hai. Attackers ki alag website yeh cookie read nahi kar sakti!
- **User Data Isolation:**
  Har MongoDB query mein hum `userId: req.user._id` lagate hain — kabhi frontend se `userId` trust nahi karte! Plus `ownership.js` check karta hai ki task create karte waqt diya gaya `subjectId` bhi usi user ka ho.

---

## 4. Smart Study Scheduler (Viva ka Star Topic!)

Agar examiner puche: *"Isme AI/ML hai kya?"*
Boldly aur honestly bolna:
> "Sir/Ma'am, yeh paid AI wrapper nahi hai. Yeh ek **original, deterministic, rule-based scheduling algorithm** hai jo **Binary Max-Heap Priority Queue**, **Hash Maps**, **Sorted Interval Lists**, aur **Greedy Allocation** use karta hai — isliye iska har decision 100% explainable aur repeatable hai!"

**Formula yaad rakho (Total capped at 100):**
`Score = Urgency(2–32) + ExamProximity(0–20) + UserPriority(4–18) + Difficulty(0–15) + RemainingSyllabus(0–10) + MissedPenalty(0–10)`

**Key Features to Demo:**
1. Large task (> 90 min) automatically balanced chunks mein split hota hai (e.g., `Part 1/2`, `Part 2/2`).
2. Manually locked slots regeneration pe **kabhi overwrite nahi hote**.
3. Agar user kisi slot ko overlapping time pe move kare, backend **409 Conflict** deta hai.
4. Agar capacity kam ho, system fake time nahi banata — **Workload Overload warning** aur `unscheduledTasks` table dikhata hai!

---

## 5. Pomodoro Timer Refresh Recovery Kaise Karta Hai?

Timer start hote hi hum `remainingSeconds` decrements se drift nahi hone dete. Hum **`endTimestamp = Date.now() + remainingSeconds * 1000`** ko `localStorage` mein save karte hain. Page refresh hone pe timer `endTimestamp - Date.now()` se exact bacha hua time recover kar leta hai! Aur MongoDB save mein `clientSessionId` (unique sparse index) lagaya hai taaki double-click ya retry pe duplicate session na bane.

---

## 6. Analytics & Safe Markdown

- **Analytics:** Frontend JS mein thousands of rows fetch karne ki jagah hum **MongoDB Aggregation Pipelines** (`$match`, `$group`, `$dateToString`, `$unwind`) use karte hain. Computation database pe hi hoti hai!
- **CSV Injection Protection:** Agar koi student note mein `=SUM(A1:A2)` likh de, Excel use formula samajh kar run kar sakta hai. Humari `escapeCsvCell()` utility `=`, `+`, `-`, `@` se shuru hone wale cells ke aage `'` (apostrophe) laga deti hai.
- **Safe Markdown:** `react-markdown` + `rehype-sanitize` `<script>` tags aur `javascript:` URLs ko render hone se pehle strip kar dete hain (`dangerouslySetInnerHTML` bilkul use nahi kiya!).

---

## 7. Common Errors & Quick Troubleshooting

| Error | Reason | Fix |
| --- | --- | --- |
| `ECONNREFUSED 127.0.0.1:27017` | Local MongoDB service band hai | `mongod` start karo ya `.env` mein MongoDB Atlas URI daalo. |
| `403 Invalid or missing CSRF token` | Postman/curl se PATCH/POST bina `X-CSRF-Token` header ke bheja | Cookie `studysync_csrf` ki value ko header `X-CSRF-Token` mein copy karo. |
| `401 Session expired` | Cookie clear ho gayi ya `JWT_SECRET` badal gaya | Dobara `/login` karo. |
| `409 Subject code already exists` | Same user ne same subject code dubara daala | Different code use karo (e.g., `CS202`). |
| Dark mode CSS build error | Tailwind custom color shade missing | `tailwind.config.js` mein shade range check karo. |
| Render free tier slow first load | Free tier inactivity ke baad sleep ho jaata hai | Pehle request pe 30–50 sec wait karo; `/api/health` confirm karo. |
