# Publish StudySync

Deploy Express and the built React client together. This keeps the web interface, authentication cookies and API on one origin. A public deployment requires a GitHub repository, a hosted MongoDB database and a web service.

## 1. Verify the original Git folder

The prepared release includes its own Git repository. Keep the hidden `.git` folder and extract into a new location. The two earlier source archives omit the original Git history. Keep any separate Windows repository intact. Run the following checks inside the prepared StudySync folder.

```sh
git status --short
git branch --show-current
git remote -v
git rev-list --count HEAD
git log --oneline -60
```

Review changes, including untracked files. Keep passwords, connection strings and real environment files out of commits. Use `git add -p` for tracked changes and stage new files by name. Review `git diff --cached` before committing each coherent change. A planned commit count is separate from the number of commits actually made. If the history falls short, continue with substantive improvements, tests and documentation. Avoid artificial splits and empty commits.

If no remote exists, create an empty [GitHub repository](https://github.com/new), copy its HTTPS URL and use `git remote add origin YOUR_REPOSITORY_URL`. If origin already exists, verify it points to the intended repository. For a main branch use `git push -u origin main`. Wait for GitHub Actions to finish, inspect the results and verify the published history.

## 2. Connect MongoDB Atlas

Create a hosted cluster and a separate database user with read/write access limited to the `studysync` database. Save the driver URI privately with the database name and correctly escaped credentials. Configure Atlas network access for the outbound ranges of the actual web service. Keep the access list limited to the required addresses. If the first build starts before those addresses are known, update the Atlas list and redeploy.

[Atlas users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/) · [Atlas IP access](https://www.mongodb.com/docs/atlas/security/ip-access-list/) · [Render outbound addresses](https://render.com/docs/outbound-ip-addresses)

## 3. Deploy the repository on Render

Use the root [Blueprint](../render.yaml) or configure a Node web service using the same settings. Check plan and region availability before applying. The Blueprint uses a generated JWT secret. Supply the MongoDB URI and the final public HTTPS origin as private service configuration. If the URL is allocated during creation, correct CLIENT_URL afterwards and redeploy.

| Setting | Value |
| --- | --- |
| Build | `npm --prefix server ci --omit=dev && npm --prefix client ci --include=dev && npm run build` |
| Start | `npm start` |
| Health | `/api/health` |
| NODE_ENV | `production` |
| MONGO_URI | Private Atlas driver URI |
| CLIENT_URL | Exact HTTPS origin without a final slash or path |
| JWT_SECRET | Generated secret, at least 32 characters |
| COOKIE_SECURE / COOKIE_SAME_SITE | `true` / `lax` |

Keep the client API path at its default `/api`. Keep the temporary demo and seed commands out of production. See the [Render Blueprint reference](https://render.com/docs/blueprint-spec).

## 4. Verify and submit

- [ ] Open the public homepage in a private browser window and check that `/api/health` returns HTTP 200 and a connected database.
- [ ] Register a new account, add a subject and task, generate a schedule, reload the page, sign out and sign back in.
- [ ] Verify direct links such as `/scheduler` and check the mobile menu.
- [ ] Put the verified live URL and repository URL at the top of README.md and push that documentation change.
- [ ] Review the published commit count and history on the default branch, then submit both links to the evaluator.
