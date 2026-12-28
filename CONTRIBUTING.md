# Contributing to StudySync

Search existing issues first. For a large change, describe the use case before starting. Fork the project and create a branch from main.

Include the selected week, time zone, available hours and any locked slots. Use the local sample planner for reproduction.

## Check your change

Use Node.js 24 and a local MongoDB test instance. Run from the project root.

```sh
npm ci && npm --prefix server ci && npm --prefix client ci && npm --prefix client/demo ci
npm run lint
npm --prefix server test && npm --prefix client test
npm --prefix client run build:demo
npx playwright install chromium
npx playwright test --config playwright.demo.config.js
```

Keep the pull request focused. Include a regression test for a bug, the checks you ran and a screenshot for visible changes. Use synthetic examples only. Leave secrets, local databases and coverage output out of Git.
