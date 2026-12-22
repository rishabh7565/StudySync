# StudySync — Database Design

StudySync uses **MongoDB** via **Mongoose 8** with 10 structured collections. All student-owned collections enforce a required `userId` reference and compound indexes tuned for the app's actual read/write patterns.

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  USER ||--|| USER_PREFERENCE : has
  USER ||--o{ SUBJECT : owns
  USER ||--o{ TOPIC : owns
  USER ||--o{ TASK : owns
  USER ||--o{ STUDY_SESSION : logs
  USER ||--o{ SCHEDULE : generates
  USER ||--o{ ASSIGNMENT : tracks
  USER ||--o{ EXAM : schedules
  USER ||--o{ NOTE : writes

  SUBJECT ||--o{ TOPIC : contains
  SUBJECT ||--o{ TASK : categorizes
  SUBJECT ||--o{ STUDY_SESSION : tracks
  SUBJECT ||--o{ ASSIGNMENT : groups
  SUBJECT ||--o{ EXAM : schedules
  SUBJECT ||--o{ NOTE : tags
  TOPIC ||--o{ TASK : links
  TASK ||--o{ STUDY_SESSION : records
```

## 2. Embedding vs Referencing Rationale

| Relationship | Strategy | Why |
| --- | --- | --- |
| `Subject` → `modules` | **Embedded array** | Small bounded list (~3–10 module names per subject), always loaded with the subject. |
| `Subject` → `Topic` | **Referenced collection** | Topics are toggled/updated independently and aggregated for progress; referencing keeps `Subject` docs small and enables fast indexed updates. |
| `Schedule` → `slots` | **Embedded array** | A single week contains ~10–40 study slots always rendered together as one atomic planner document. |
| `User` → `UserPreference` | **1:1 separate collection** | Keeps auth profile queries lean while allowing flexible study/notification/Pomodoro settings. |
| `Task` / `Assignment` / `Exam` / `Note` / `StudySession` → `Subject` | **Optional reference** | Allows "General Study" items and safe detachment (`subjectId: null`) when a subject is deleted. |

## 3. Collection Summaries & Indexes

1. **`users`**: `name`, `email` (**unique**, lowercase), `passwordHash` (`select: false`), `role`, `bio`, `university`, `semester`, `lastLoginAt`, timestamps.
2. **`userpreferences`**: `userId` (**unique**), `dailyGoalMinutes`, `preferredStartHour`, `preferredEndHour`, `maxSessionMinutes`, `breakMinutes`, `theme`, `notifications`, `pomodoro`, timestamps.
3. **`subjects`**: `userId`, `name`, `code` (uppercase), `description`, `difficulty` (1–5), `credits`, `color` (hex), `targetDate`, `modules[]`.  
   Indexes: `{ userId: 1, code: 1 }` (**unique**), `{ userId: 1, targetDate: 1 }`.
4. **`topics`**: `userId`, `subjectId`, `moduleName`, `title`, `estimatedMinutes`, `completed`, `completedAt`, `order`.  
   Indexes: `{ userId: 1, subjectId: 1, moduleName: 1, order: 1 }`, `{ userId: 1, completed: 1, completedAt: -1 }`.
5. **`tasks`**: `userId`, `subjectId`, `topicId`, `title`, `description`, `type`, `priority`, `estimatedMinutes`, `dueDate`, `status`, `missedCount`, `completedAt`.  
   Indexes: `{ userId: 1, status: 1, dueDate: 1 }`, `{ userId: 1, priority: 1, status: 1 }`, `{ userId: 1, completedAt: -1 }`.
6. **`studysessions`**: `userId`, `subjectId`, `taskId`, `scheduleSlotId`, `mode`, `durationMinutes`, `startedAt`, `endedAt`, `notes`, `clientSessionId`.  
   Indexes: `{ userId: 1, endedAt: -1 }`, `{ userId: 1, subjectId: 1, endedAt: -1 }`, `{ userId: 1, clientSessionId: 1 }` (**unique + sparse** for idempotent duplicate prevention).
7. **`schedules`**: `userId`, `weekStartDate` (`YYYY-MM-DD`), `dailyCapMinutes`, `generatedAt`, `slots[]`, `warnings[]`, `unscheduledTasks[]`.  
   Index: `{ userId: 1, weekStartDate: 1 }` (**unique**).
8. **`assignments`**: `userId`, `subjectId`, `title`, `description`, `dueDate`, `priority`, `status`, `maxMarks`, `weightage`, `submissionUrl`, `submittedAt`.  
   Indexes: `{ userId: 1, dueDate: 1 }`, `{ userId: 1, status: 1, dueDate: 1 }`.
9. **`exams`**: `userId`, `subjectId`, `title`, `examType`, `examDate`, `startTime`, `durationMinutes`, `venue`, `syllabusNotes`.  
   Index: `{ userId: 1, examDate: 1 }`.
10. **`notes`**: `userId`, `subjectId`, `title`, `content`, `tags[]` (lowercased, deduplicated, max 12), `pinned`.  
    Indexes: `{ userId: 1, pinned: -1, updatedAt: -1 }`, `{ userId: 1, subjectId: 1, updatedAt: -1 }`, `{ userId: 1, tags: 1 }`.

## 4. Safe Deletion Handling

- **Deleting a Subject:** Deletes its child `Topic` records and sets `subjectId: null` on related `Task`, `Assignment`, `Exam`, `Note`, and `StudySession` records so logged study history and work items are preserved safely.
- **Deleting a Topic:** Sets `topicId: null` on linked `Task` records.
- **Deleting a Module:** Moves topics in that module to `"General"` instead of silently dropping them.
- **Deleting a User Account:** Requires current password + literal `"DELETE"` confirmation, then deletes all documents owned by `userId` across all 10 collections.

## 5. Aggregation Pipelines

- **Subject Progress (`subjectController.listSubjects`):** `$match` + `$group` counts total and completed topics, total logged minutes, and pending task counts.
- **Dashboard Summary (`dashboardService.js`):** Aggregates 7-day daily productivity (`$dateToString`), total study hours, today's minutes, and per-subject completion.
- **Analytics (`analyticsService.js`):** Aggregates daily study hours, 6-month monthly trends, subject-wise time distribution, 112-day productivity heatmap, and completed task trends.
