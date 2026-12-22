# StudySync — Smart Study Scheduling Algorithm

> **Note:** StudySync uses a transparent, deterministic, rule-based scheduling algorithm built with fundamental Data Structures and Algorithms (Binary Max-Heap, Hash Maps, Sorted Interval Lists, and Greedy Allocation). It is **not** machine learning and does not rely on any paid external AI API.

Source files:
- `server/algorithms/priorityQueue.js` — Custom Binary Max-Heap
- `server/algorithms/scheduler.js` — Priority scoring, chunk splitting, overlap detection, greedy allocator

---

## 1. Weighted Priority Scoring Formula

Each non-completed task receives a score clamped to **`[0, 100]`**:

$$
\text{Score} = \min\Big(100,\; U + E + P + D + R + M\Big)
$$

| Symbol | Factor | Range | Rule |
| --- | --- | --- | --- |
| `U` | Deadline Urgency | `2 – 32` | Overdue `<0d`: 32, Today `0d`: 30, Tomorrow `1d`: 26, `2–3d`: 22, `4–7d`: 16, `8–14d`: 10, `15–30d`: 5, `>30d`: 2. Uses `min(daysToTaskDue, daysToNearestExam)` when an upcoming exam exists. |
| `E` | Exam Proximity Bonus | `0 – 20` | Linked subject exam in `≤2d`: 20, `3–5d`: 15, `6–10d`: 10, `11–14d`: 5, else 0. |
| `P` | User Priority | `4 – 18` | `low`: 4, `medium`: 9, `high`: 14, `critical`: 18. |
| `D` | Subject Difficulty | `0 – 15` | `round((difficulty / 5) * 15)` where `difficulty ∈ {1..5}` (default 3 → 9). |
| `R` | Remaining Syllabus Ratio | `0 – 10` | `round((pendingTopics / totalTopics) * 10)`. `0` if subject has no topics. |
| `M` | Missed Task Penalty | `0 – 10` | `min(missedCount * 5, 10)`. |

Every scheduled slot stores both `scoreBreakdown` and plain-English `explanation[]` strings (e.g., `"Overdue by 1 day (+32)"`, `"Linked exam in 5 days (+15)"`, `"Missed 2 times previously (+10)"`).

---

## 2. Data Structures Used

1. **Binary Max-Heap (`PriorityQueue`):**
   - Array-backed complete binary tree.
   - `push()` / `pop()` run in **`O(log T)`** time.
   - Deterministic tie-breaking comparator: higher `priorityScore` → earlier `dueDate` → shorter `estimatedMinutes` → alphabetical `title`.
2. **Hash Maps (`Map`):**
   - `subjectMap`: `O(1)` lookup of subject metadata and difficulty.
   - `topicStatsMap`: `O(1)` lookup of `{ total, pending }` topics per subject.
   - `nearestExamMap`: `O(1)` lookup of earliest upcoming exam per subject.
   - `dayBuckets`: `O(1)` access to each day's sorted slot list and used minutes.
3. **Sorted Interval Lists:**
   - Each day keeps its slots sorted ascending by `startMinutes` (minutes from midnight `0..1440`).
   - `intervalsOverlap(a, b, c, d)` checks `a < d && c < b` in `O(1)` time.
   - `findNextFreeInterval(...)` scans gaps in linear time while preserving configurable `breakMinutes` buffers.

---

## 3. Step-by-Step Algorithm

1. **Initialize Day Buckets:** Create `D` daily buckets starting at `weekStartDate` (default 7 days).
2. **Lock Preservation:** Insert all manually locked (and completed) slots into their day buckets first and subtract their durations from the remaining capacity of their tasks and days.
3. **Score & Heapify:** Compute weighted priority scores for every incomplete task with remaining minutes > 0 and push into the `PriorityQueue`.
4. **Greedy Allocation Loop:** While the heap is non-empty:
   - Pop highest-priority task.
   - Split total remaining duration into balanced chunks (`splitDurationIntoChunks`) that preserve the exact total and fit the smaller of the daily cap, study window and session limit.
   - For each chunk, scan days from earliest available day onward:
     - Check remaining `dailyCapMinutes`.
     - Find earliest conflict-free interval inside `[preferredStartHour * 60, preferredEndHour * 60]` respecting `breakMinutes`.
     - Insert slot and keep day list sorted.
   - Record deadline warnings if a task is overdue or placed after its `dueDate`.
   - Record unschedulable minutes into `unscheduledTasks[]` with a human-readable reason.
5. **Overload Notice:** If any minutes remain unscheduled, prepend a summary overload warning.

---

## 4. Complexity Analysis

Let:
- `S` = total subjects + topics + exams
- `T` = number of incomplete tasks
- `C` = total split chunks across all tasks (`C ≥ T`)
- `D` = planning horizon in days (default `7`, capped `1..14`)
- `L` = maximum slots on a single day

| Step | Time Complexity | Space Complexity |
| --- | --- | --- |
| Build lookup maps (`subjectMap`, `topicStatsMap`, `nearestExamMap`) | `O(S)` | `O(S)` |
| Pre-load locked slots and sort per day | `O(K log L)` where `K` = locked slots | `O(K)` |
| Score & push `T` tasks into Binary Max-Heap | `O(T log T)` | `O(T)` |
| Extract & greedily allocate `C` chunks across `D` days | `O(T log T + C · D · L)` | `O(C + D)` |
| **Overall** | **`O(S + T log T + C · D · L)`** | **`O(S + T + C + D · L)`** |

Sorting K pre-existing blocks adds up to O(K log K) work. The workload and available gaps determine runtime.

---

## 5. Assumptions & Limitations

- Study time is allocated inside one contiguous daily window (`preferredStartHour` to `preferredEndHour`).
- A short task may use a block below 25 minutes. After manual edits a remainder below five minutes is shown as overflow. New work skips earlier dates. The planner can use earlier hours on the current date.
- Past exams are ignored when calculating exam proximity.
- This is a greedy heuristic, not a global ILP solver; locking key sessions lets students override edge cases manually.
