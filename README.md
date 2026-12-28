# StudySync

[![Automated checks](https://github.com/rishabh7565/StudySync/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rishabh7565/StudySync/actions/workflows/ci.yml) · [Contribute](CONTRIBUTING.md)

[**Open the live MERN app**](https://studysync-k3sg.onrender.com/) · [Try the demo without signing in](https://rishabh7565.github.io/studysync/) · [How scheduling works](docs/ALGORITHM_EXPLANATION.md) · [Run the MERN app](#keep-your-own-data)

StudySync turns a student's backlog into a weekly study plan. It uses deadlines, exams, syllabus progress, difficulty, user priority and missed sessions to decide what should come first. Each block shows how it earned its score.

![StudySync dashboard showing the weekly chart, study schedule and deadlines](docs/screenshots/dashboard-light.png)

## Mobile walkthrough

[<img src="docs/demo/preview.jpg" width="190" alt="Add a backlog task and generate a weekly plan on a phone">](https://raw.githubusercontent.com/rishabh7565/StudySync/main/docs/demo/walkthrough.mp4)

**[▶ Watch the 17-second demo](https://raw.githubusercontent.com/rishabh7565/StudySync/main/docs/demo/walkthrough.mp4)** · [Changelog](CHANGELOG.md)

Add a backlog task and generate a weekly plan on a phone. The recording uses sample data.

## Use the live app

[Create an account](https://studysync-k3sg.onrender.com/register) or [sign in](https://studysync-k3sg.onrender.com/login) to save work across devices. The free web service can take about a minute to wake up after inactivity. For a quick walkthrough, use the demo below.

## Try it in your browser

Open the [interactive demo](https://rishabh7565.github.io/studysync/), add a backlog item and choose **Smart Scheduler → Regenerate Plan**. Mark a study block complete, then check **Analytics**. Use **Reset demo** to restore the sample student.

The demo runs the React interface, scheduling algorithm and analytics on your device. It uses fictional records and keeps edits in local storage. Avoid sensitive notes. Demo edits stay separate from the live app. See the [standalone build instructions](client/demo/README.md).

## Host your own planner

For personal accounts, follow the [deployment guide](docs/DEPLOYMENT_GUIDE.md) to set up a MongoDB database, then [open the Render Blueprint](https://render.com/deploy?repo=https://github.com/rishabh7565/StudySync). Enter the database connection string only in Render's private `MONGO_URI` field. The Blueprint generates the signing secret and StudySync uses the HTTPS address Render assigns.

## Run a demo on Windows

Install Node.js with npm (24 recommended) and MongoDB Community Server. Extract the entire project. Double-click **START-DEMO.cmd** in the folder containing this README. The first start downloads dependencies, builds React, starts a temporary local MongoDB instance and opens a browser. If the browser stays closed, open the URL printed in the terminal.

| Demo email | Demo password |
| --- | --- |
| `demo@studysync.app` | `temporary password printed in the local demo terminal` |

The demo starts with fictional records for Aarav Sharma. Stop it with **Ctrl+C**. Changes in the temporary database disappear after the demo. For permanent records, use the development setup below.

You can also run the demo from a terminal.

```sh
npm run install:all
npm run demo
```

If MongoDB is installed outside the usual Windows Server 7.0, 8.0 or 9.0 folders, set `MONGOD_PATH` to the full executable path **in the terminal environment** before starting. In Command Prompt, for example, use `set "MONGOD_PATH=D:\MongoDB\bin\mongod.exe"` with your own path. On Linux or macOS the demo also searches PATH for `mongod`.

## Keep your own data

1. Start a local MongoDB service on port 27017. Open a terminal at the project root.
2. Run `npm run install:all` once. This installs the three lockfiles and refreshes their dependency folders.
3. Copy `.env.example` to `.env`. Keep existing credentials private. Generate a local secret with the command below and paste its output after `JWT_SECRET=` in `.env`.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

4. Run `npm run dev`. Open [localhost:5173](http://localhost:5173) and register a student. The [API health check](http://localhost:5000/api/health) should show a connected database.
5. Optional for a private development database only, `npm run seed` resets the demo account and its associated records. Leave it off on public services.

## Troubleshooting local startup

- If the API health check reports a disconnected database, confirm MongoDB is running and that the connection string in `.env` points to the intended local database. Restart the development server after changing environment variables.
- If the browser cannot open `localhost:5173`, check the Vite terminal for its actual listening URL; an occupied port may cause Vite to select another port.
- If the standalone demo and signed-in app show different records, this is expected: the demo uses browser-local storage and does not synchronize with MongoDB. Export or record important demo data before resetting it.

### Before reporting a scheduling issue

Record the selected week, daily study limit, task duration, deadline and any locked sessions. Regenerate the plan and compare scheduled minutes with the available capacity; include any overflow items in the report. Use fictional task names and omit account details or credentials from screenshots.

## Try a short workflow

1. Open **Subjects**. Add a course, then add a topic and mark it done to see the completion percentage change.
2. Add a 90-minute backlog item. Select an empty future week in **Smart Scheduler**, set the daily cap to 30 minutes and generate a plan. With enough free days, the item becomes three 30-minute blocks.
3. Open a block to inspect its score. Lock it, regenerate and check the time stayed fixed.
4. Start a focus timer and refresh. Check that the remaining time and goal return. Log a session, then view **Analytics** or export CSV.

[Schedule](docs/screenshots/scheduler.png) · [Analytics](docs/screenshots/analytics.png) · [Timer](docs/screenshots/timer.png) · [Dark mode](docs/screenshots/dashboard-dark.png) · [Mobile](docs/screenshots/dashboard-mobile.png) · [Home](docs/screenshots/landing.png)

## Architecture

```mermaid
flowchart TD
  UI["React pages and context"] --> AX["Axios API client"]
  AX --> MW["Express authentication and validation"]
  MW --> C["User-scoped controllers"]
  C --> Q["Priority queue and interval planner"]
  C --> M["Mongoose models"]
  Q --> C
  M --> DB[(MongoDB)]
```

React and Vite run separately from Express during development. In production Express serves both the compiled client and the API from one host. The planner uses a max-heap to take the highest-scoring task first, then searches for free intervals. A task that cannot fit stays visible in the overflow list. A greedy plan can leave gaps.

### Main relationships

```mermaid
erDiagram
  USER ||--o| PREFERENCES : configures
  USER ||--o{ SUBJECT : studies
  SUBJECT ||--o{ TOPIC : contains
  USER ||--o{ TASK : owns
  SUBJECT o|--o{ TASK : groups
  USER ||--o{ SCHEDULE : generates
  SCHEDULE ||--o{ SLOT : embeds
  TASK o|--o{ SLOT : supplies
  USER ||--o{ STUDY_SESSION : logs
```

The [database guide](docs/DATABASE_DESIGN.md) also covers assignments, exams and notes.

## Verification

| Command | What it checks |
| --- | --- |
| `npm run lint` | Server and React source |
| `npm test` | Backend API, scheduler, UI and helper tests |
| `npm run build` | Vite production build in `client/dist` |
| `npm run test:e2e` | Builds and runs the full browser workflow using a temporary database |
| `npm start` | Starts Express with the current environment and existing client build |

Tests clear the dedicated local test database. Reserve `studysync_test` and `studysync_ci_test` for tests only. For the browser test use installed Chrome or Edge on Windows, set `CHROME_PATH` to a Chromium executable, or run `npx playwright install chromium` first. Screenshots go into `test-results/screenshots`. Set `UPDATE_SCREENSHOTS=1` only when refreshing the documentation images.

[Testing report](docs/TESTING_REPORT.md) · [API reference](docs/API_DOCUMENTATION.md) · [Architecture](docs/SYSTEM_ARCHITECTURE.md) · [Algorithm](docs/ALGORITHM_EXPLANATION.md)

## College evaluation

[Project synopsis](docs/PROJECT_SYNOPSIS.md) · [Report](docs/PROJECT_REPORT.md) · [English and Hinglish walkthrough](docs/PROJECT_EXPLANATION.md) · [55 viva questions](docs/VIVA_QUESTIONS.md) · [Five-minute demo](docs/DEMO_SCRIPT.md)

Follow the [deployment guide](docs/DEPLOYMENT_GUIDE.md) and [submission checklist](docs/SUBMISSION_CHECKLIST.md). The first link in this README opens the server-backed app. The second link opens the standalone demo.

## Source history

This repository starts with a source import. The supplied archives omitted the original Git history. The first commit imports the original source and the next 14 apply the saved verification changes. The remaining 45 contain further fixes, tests, performance improvements, CI configuration and documentation. The commit log records this work on the saved copies. See [the development record](DEVELOPMENT_LOG.md) for the details.

## Security settings

Use Node 24. The demo runner generates a new password for its temporary local account on every run. For manual local seeding set STUDYSYNC_DEMO_PASSWORD privately (16 or more characters, at most 72 UTF-8 bytes). In Postman use a local, unshared demoPassword variable. Never use a demo account on a live database.

For production, use NODE_ENV=production, an exact HTTPS CLIENT_URL without a trailing slash, secure cookies, a private MONGO_URI and a randomly generated JWT_SECRET. Use one trusted reverse proxy as configured. Existing sessions must sign in again after this update. Password changes invalidate other sessions. Log out clears the current browser cookies.

## How the data moves

```mermaid
flowchart TD
  A[React planner] --> B{Build mode}
  B -->|Regular| C[Express API]
  C --> D[MongoDB]
  B -->|Demo| E[Local adapter]
  E --> F[Browser storage]
```

The guest build keeps edits in the current browser. The regular build uses the authenticated API.

## Automated checks

Open the [latest workflow](https://github.com/rishabh7565/StudySync/actions/workflows/ci.yml) and expand the test steps for coverage summaries. Coverage measures the code exercised by the tests. It does not guarantee correctness. Dependabot checks dependencies weekly. Review changes before merging.
