import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import UserPreference from '../models/UserPreference.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import StudySession from '../models/StudySession.js';
import Schedule from '../models/Schedule.js';
import Assignment from '../models/Assignment.js';
import Exam from '../models/Exam.js';
import Note from '../models/Note.js';
import { generateStudySchedule } from '../algorithms/scheduler.js';
import { addDays, startOfWeekMonday, toDateKey } from '../utils/dates.js';

const DEMO_EMAIL = 'demo@studysync.app';
const DEMO_PASSWORD = process.env.STUDYSYNC_DEMO_PASSWORD;

async function seed() {
  if (env.isProduction || !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/studysync(_test)?$/.test(env.MONGO_URI)) {
    throw new Error('Seed only a local development or temporary test database.');
  }

  if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 16 || Buffer.byteLength(DEMO_PASSWORD) > 72) {
    throw new Error('Set STUDYSYNC_DEMO_PASSWORD locally (16 to 72 bytes).');
  }
  await connectDB(env.MONGO_URI);
  console.log('[Seed] Connected to MongoDB');

  // Remove any previous demo user records cleanly without touching other users
  const existingUser = await User.findOne({ email: DEMO_EMAIL });
  if (existingUser) {
    const uid = existingUser._id;
    await Promise.all([
      Topic.deleteMany({ userId: uid }),
      Task.deleteMany({ userId: uid }),
      StudySession.deleteMany({ userId: uid }),
      Schedule.deleteMany({ userId: uid }),
      Assignment.deleteMany({ userId: uid }),
      Exam.deleteMany({ userId: uid }),
      Note.deleteMany({ userId: uid }),
      Subject.deleteMany({ userId: uid }),
      UserPreference.deleteMany({ userId: uid }),
      User.deleteOne({ _id: uid }),
    ]);
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await User.create({
    name: 'Aarav Sharma',
    email: DEMO_EMAIL,
    passwordHash,
    university: 'Demo Engineering College',
    semester: 'Semester 4 · B.Tech CSE',
    bio: 'Balancing algorithms, OS labs, and semester exam prep with structured daily blocks.',
    lastLoginAt: new Date(),
  });

  const prefs = await UserPreference.create({
    userId: user._id,
    dailyGoalMinutes: 270,
    preferredStartHour: 9,
    preferredEndHour: 22,
    maxSessionMinutes: 90,
    breakMinutes: 15,
    theme: 'light',
    notifications: { deadlines: true, dailySummary: true, sound: true },
    pomodoro: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 },
  });

  const today = new Date();
  const subjects = await Subject.insertMany([
    {
      userId: user._id,
      name: 'Data Structures & Algorithms',
      code: 'CS201',
      description: 'Core trees, graphs, dynamic programming, greedy algorithms, and complexity.',
      difficulty: 5,
      credits: 4,
      color: '#4F46E5',
      targetDate: addDays(today, 22),
      modules: [
        { name: 'Trees & Heaps', order: 0 },
        { name: 'Graph Algorithms', order: 1 },
        { name: 'Dynamic Programming', order: 2 },
      ],
    },
    {
      userId: user._id,
      name: 'Database Management Systems',
      code: 'CS204',
      description: 'Relational algebra, SQL, normalization, indexing, and transactions.',
      difficulty: 4,
      credits: 4,
      color: '#14B8A6',
      targetDate: addDays(today, 18),
      modules: [
        { name: 'SQL & Relational Algebra', order: 0 },
        { name: 'Normalization', order: 1 },
        { name: 'Transactions & Indexing', order: 2 },
      ],
    },
    {
      userId: user._id,
      name: 'Operating Systems',
      code: 'CS206',
      description: 'Processes, CPU scheduling, deadlocks, memory management, and file systems.',
      difficulty: 4,
      credits: 4,
      color: '#F59E0B',
      targetDate: addDays(today, 26),
      modules: [
        { name: 'Processes & Scheduling', order: 0 },
        { name: 'Synchronization', order: 1 },
        { name: 'Virtual Memory', order: 2 },
      ],
    },
    {
      userId: user._id,
      name: 'Computer Networks',
      code: 'CS208',
      description: 'OSI/TCP-IP layers, routing, congestion control, DNS, and HTTP.',
      difficulty: 3,
      credits: 3,
      color: '#0EA5E9',
      targetDate: addDays(today, 30),
      modules: [
        { name: 'Transport Layer', order: 0 },
        { name: 'Network Layer', order: 1 },
      ],
    },
  ]);

  const [dsa, dbms, os, cn] = subjects;

  const topicDocs = [
    // DSA
    { subjectId: dsa._id, moduleName: 'Trees & Heaps', title: 'Binary Search Trees & Traversals', completed: true, estimatedMinutes: 45 },
    { subjectId: dsa._id, moduleName: 'Trees & Heaps', title: 'AVL Tree Rotations', completed: true, estimatedMinutes: 60 },
    { subjectId: dsa._id, moduleName: 'Trees & Heaps', title: 'Binary Heap & Heapify Analysis', completed: true, estimatedMinutes: 50 },
    { subjectId: dsa._id, moduleName: 'Graph Algorithms', title: 'BFS, DFS & Topological Sort', completed: true, estimatedMinutes: 60 },
    { subjectId: dsa._id, moduleName: 'Graph Algorithms', title: 'Dijkstra & Bellman-Ford', completed: false, estimatedMinutes: 75 },
    { subjectId: dsa._id, moduleName: 'Dynamic Programming', title: '0/1 Knapsack & Memoization', completed: false, estimatedMinutes: 90 },
    { subjectId: dsa._id, moduleName: 'Dynamic Programming', title: 'Longest Common Subsequence', completed: false, estimatedMinutes: 60 },
    // DBMS
    { subjectId: dbms._id, moduleName: 'SQL & Relational Algebra', title: 'Joins, Subqueries & Views', completed: true, estimatedMinutes: 50 },
    { subjectId: dbms._id, moduleName: 'Normalization', title: '1NF, 2NF, 3NF Decomposition', completed: true, estimatedMinutes: 60 },
    { subjectId: dbms._id, moduleName: 'Normalization', title: 'BCNF & Lossless Join Test', completed: false, estimatedMinutes: 60 },
    { subjectId: dbms._id, moduleName: 'Transactions & Indexing', title: 'ACID & Conflict Serializability', completed: false, estimatedMinutes: 75 },
    { subjectId: dbms._id, moduleName: 'Transactions & Indexing', title: 'B+ Tree Indexing Basics', completed: false, estimatedMinutes: 60 },
    // OS
    { subjectId: os._id, moduleName: 'Processes & Scheduling', title: 'FCFS, SJF & Round Robin', completed: true, estimatedMinutes: 50 },
    { subjectId: os._id, moduleName: 'Synchronization', title: 'Mutexes & Semaphores', completed: true, estimatedMinutes: 60 },
    { subjectId: os._id, moduleName: 'Synchronization', title: 'Banker’s Algorithm & Deadlocks', completed: false, estimatedMinutes: 75 },
    { subjectId: os._id, moduleName: 'Virtual Memory', title: 'Paging, TLB & Page Replacement', completed: false, estimatedMinutes: 90 },
    // CN
    { subjectId: cn._id, moduleName: 'Transport Layer', title: 'TCP Handshake & Flow Control', completed: true, estimatedMinutes: 45 },
    { subjectId: cn._id, moduleName: 'Transport Layer', title: 'TCP Congestion Control (AIMD)', completed: false, estimatedMinutes: 60 },
    { subjectId: cn._id, moduleName: 'Network Layer', title: 'CIDR Subnetting Practice', completed: true, estimatedMinutes: 45 },
    { subjectId: cn._id, moduleName: 'Network Layer', title: 'Distance Vector vs Link State', completed: false, estimatedMinutes: 60 },
  ].map((t, index) => ({
    ...t,
    userId: user._id,
    order: index,
    completedAt: t.completed ? addDays(today, -Math.max(1, 14 - index)) : null,
  }));

  const topics = await Topic.insertMany(topicDocs);

  const tasks = await Task.insertMany([
    {
      userId: user._id,
      subjectId: dsa._id,
      title: 'Revise Dijkstra & Bellman-Ford edge cases',
      description: 'Compare time complexity and negative weight cycle detection.',
      type: 'chapter',
      priority: 'critical',
      estimatedMinutes: 120,
      dueDate: addDays(today, 2),
      status: 'in-progress',
      missedCount: 1,
    },
    {
      userId: user._id,
      subjectId: dbms._id,
      title: 'Clear Lecture 9 backlog: BCNF decomposition',
      description: 'Re-watch recorded lecture and solve 5 FD cover problems.',
      type: 'lecture',
      priority: 'high',
      estimatedMinutes: 90,
      dueDate: addDays(today, -1),
      status: 'pending',
      missedCount: 2,
    },
    {
      userId: user._id,
      subjectId: os._id,
      title: 'Virtual Memory numericals & LRU trace',
      description: 'Practice Belady’s anomaly and effective memory access time.',
      type: 'revision',
      priority: 'high',
      estimatedMinutes: 150,
      dueDate: addDays(today, 4),
      status: 'pending',
      missedCount: 0,
    },
    {
      userId: user._id,
      subjectId: cn._id,
      title: 'Complete Wireshark TCP Lab Report',
      description: 'Annotate SYN/ACK sequence numbers and window scaling screenshots.',
      type: 'practical',
      priority: 'medium',
      estimatedMinutes: 75,
      dueDate: addDays(today, 6),
      status: 'pending',
      missedCount: 0,
    },
    {
      userId: user._id,
      subjectId: dsa._id,
      title: '0/1 Knapsack tabulation practice set',
      description: 'Implement space-optimized 1D DP array version.',
      type: 'assignment',
      priority: 'high',
      estimatedMinutes: 180,
      dueDate: addDays(today, 5),
      status: 'pending',
      missedCount: 0,
    },
    {
      userId: user._id,
      subjectId: dbms._id,
      title: 'Solve SQL Joins Worksheet #3',
      description: 'Completed earlier this week.',
      type: 'assignment',
      priority: 'medium',
      estimatedMinutes: 60,
      dueDate: addDays(today, -3),
      status: 'completed',
      completedAt: addDays(today, -3),
    },
    {
      userId: user._id,
      subjectId: os._id,
      title: 'CPU Scheduling Gantt chart practice',
      description: 'Completed turnaround & waiting time calculations.',
      type: 'revision',
      priority: 'medium',
      estimatedMinutes: 45,
      dueDate: addDays(today, -5),
      status: 'completed',
      completedAt: addDays(today, -5),
    },
  ]);

  const exams = await Exam.insertMany([
    {
      userId: user._id,
      subjectId: dsa._id,
      title: 'DSA Mid-Semester Exam',
      examType: 'midsem',
      examDate: addDays(today, 5),
      startTime: '09:30',
      durationMinutes: 120,
      venue: 'Academic Block LH-3',
      syllabusNotes: 'Trees, Heaps, Graphs, Greedy & Intro DP.',
    },
    {
      userId: user._id,
      subjectId: dbms._id,
      title: 'DBMS Quiz 2',
      examType: 'quiz',
      examDate: addDays(today, 8),
      startTime: '14:00',
      durationMinutes: 45,
      venue: 'Room CS-108',
      syllabusNotes: 'Normalization (1NF to BCNF) & Conflict Serializability.',
    },
    {
      userId: user._id,
      subjectId: os._id,
      title: 'OS Practical Viva',
      examType: 'viva',
      examDate: addDays(today, 14),
      startTime: '10:30',
      durationMinutes: 60,
      venue: 'Systems Lab 2',
      syllabusNotes: 'Pthreads, semaphores, and paging simulation.',
    },
  ]);

  await Assignment.insertMany([
    {
      userId: user._id,
      subjectId: dsa._id,
      title: 'Problem Set 4 — Shortest Paths & MST',
      description: 'Submit written proofs and C++/JS implementations.',
      dueDate: addDays(today, 3),
      priority: 'high',
      status: 'in-progress',
      maxMarks: 20,
      weightage: 10,
    },
    {
      userId: user._id,
      subjectId: dbms._id,
      title: 'ER-to-Relational Schema Mini Design',
      description: 'Design normalized tables for a library management system.',
      dueDate: addDays(today, -1),
      priority: 'critical',
      status: 'pending',
      maxMarks: 25,
      weightage: 12,
    },
    {
      userId: user._id,
      subjectId: cn._id,
      title: 'Subnetting & CIDR Calculation Sheet',
      description: 'Classless addressing allocation exercise.',
      dueDate: addDays(today, 9),
      priority: 'medium',
      status: 'pending',
      maxMarks: 15,
      weightage: 8,
    },
    {
      userId: user._id,
      subjectId: os._id,
      title: 'Process Scheduling Simulator Lab',
      description: 'Compare FCFS, SJF, and Round Robin averages.',
      dueDate: addDays(today, -4),
      priority: 'medium',
      status: 'submitted',
      maxMarks: 20,
      weightage: 10,
      submittedAt: addDays(today, -5),
    },
  ]);

  await Note.insertMany([
    {
      userId: user._id,
      subjectId: dsa._id,
      title: 'Graph Algorithms Quick Cheat Sheet',
      content: `# Graph Traversals & Shortest Paths

## Complexity Summary
| Algorithm | Time | Negative Weights? |
| --- | --- | --- |
| BFS / DFS | O(V + E) | Unweighted |
| Dijkstra (Binary Heap) | O((V + E) log V) | No |
| Bellman-Ford | O(V * E) | Yes (detects cycles) |

- Always verify whether the graph is **directed** or **undirected**.
- Remember to maintain a \`visited\` or \`dist\` array to avoid infinite loops.`,
      tags: ['graphs', 'midsem', 'cheatsheet'],
      pinned: true,
    },
    {
      userId: user._id,
      subjectId: dbms._id,
      title: 'BCNF vs 3NF Rules',
      content: `# Normalization Comparison

- **3NF:** For every non-trivial functional dependency \`X -> Y\`, either \`X\` is a superkey **or** \`Y\` is a prime attribute.
- **BCNF:** For every non-trivial functional dependency \`X -> Y\`, \`X\` **must** be a superkey.

> Every BCNF relation is in 3NF, though BCNF decomposition may not always preserve all functional dependencies.`,
      tags: ['normalization', 'quiz'],
      pinned: true,
    },
    {
      userId: user._id,
      subjectId: os._id,
      title: 'Deadlock Coffman Conditions',
      content: `Four necessary conditions for deadlock:
1. Mutual Exclusion
2. Hold and Wait
3. No Preemption
4. Circular Wait

Breaking **any one** condition prevents deadlocks (e.g., imposing a global lock ordering breaks Circular Wait).`,
      tags: ['deadlocks', 'synchronization'],
      pinned: false,
    },
  ]);

  // Seed realistic 45-day study session history for charts & heatmap
  const sessionBatch = [];
  const subjCycle = [dsa, dbms, os, cn];
  for (let daysAgo = 44; daysAgo >= 0; daysAgo -= 1) {
    // Realistic occasional rest days while maintaining a recent streak
    if (daysAgo > 6 && daysAgo % 6 === 0) continue;

    const sessionsCount = daysAgo <= 5 ? 2 : daysAgo % 3 === 0 ? 2 : 1;
    for (let s = 0; s < sessionsCount; s += 1) {
      const subject = subjCycle[(daysAgo + s) % subjCycle.length];
      const duration = s === 0 ? 50 + ((daysAgo * 15) % 45) : 25 + ((daysAgo * 10) % 35);
      const endedAt = new Date(today.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      endedAt.setHours(10 + s * 4, 30, 0, 0);
      const startedAt = new Date(endedAt.getTime() - duration * 60 * 1000);

      sessionBatch.push({
        userId: user._id,
        subjectId: subject._id,
        mode: s === 0 ? 'scheduled' : 'pomodoro',
        durationMinutes: duration,
        startedAt,
        endedAt,
        notes: `${subject.code} focused practice block`,
        clientSessionId: `seed_${daysAgo}_${s}`,
      });
    }
  }
  await StudySession.insertMany(sessionBatch);

  // Generate an initial weekly schedule for the current week
  const weekStartDate = toDateKey(startOfWeekMonday(today));
  const generated = generateStudySchedule({
    tasks: tasks.filter((t) => t.status !== 'completed'),
    subjects,
    topics,
    exams,
    startDate: weekStartDate,
    days: 7,
    dailyCapMinutes: prefs.dailyGoalMinutes,
    preferredStartHour: prefs.preferredStartHour,
    preferredEndHour: prefs.preferredEndHour,
    maxSessionMinutes: prefs.maxSessionMinutes,
    breakMinutes: prefs.breakMinutes,
    referenceDate: today,
  });

  await Schedule.create({
    userId: user._id,
    weekStartDate,
    dailyCapMinutes: prefs.dailyGoalMinutes,
    slots: generated.slots,
    warnings: generated.warnings,
    unscheduledTasks: generated.unscheduledTasks,
  });

  console.log('[Seed] Demo student account ready:');
  console.log(`  Email:    ${DEMO_EMAIL}`);
  console.log(`  Subjects: ${subjects.length}, Topics: ${topics.length}, Tasks: ${tasks.length}, Sessions: ${sessionBatch.length}`);
  await disconnectDB();
}

seed().catch(() => {
  console.error('[Seed] Check local database and STUDYSYNC_DEMO_PASSWORD configuration.');
  process.exit(1);
});
