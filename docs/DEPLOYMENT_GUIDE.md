# Host StudySync with sign-in and sync

The [public demo](https://rishabh7565.github.io/studysync/) saves sample data in one browser. For accounts that work across devices, deploy React and the Express API on a single Render web service backed by MongoDB. Each installation has its own accounts. Changes made in the demo stay there.

## 1. Prepare a database

Use a dedicated Atlas project for StudySync. Create a database user with `readWrite` limited to the `studysync` database and restrict that user to the intended cluster. Save the driver connection string privately. Include the database name in the path before the query string and URL-encode any special characters in the credentials. Never add the string to GitHub, screenshots or client-side variables.

[Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/) · [Atlas network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/)

## 2. Deploy the web service

[Open the StudySync Blueprint on Render](https://render.com/deploy?repo=https://github.com/rishabh7565/StudySync) and review the repository, branch, region and plan before applying. The [Blueprint](../render.yaml) requests a free web service in Singapore. Check plan availability and costs in your workspace. If you already have a service, update it instead of creating a duplicate.

For a new Blueprint, enter the connection string in the private `MONGO_URI` field. Render generates `JWT_SECRET` and provides the service address in [RENDER_EXTERNAL_URL](https://render.com/docs/environment-variables). Leave `CLIENT_URL` unset for the default Render address. If you use a custom domain, set `CLIENT_URL` to that exact HTTPS origin without a path or trailing slash. This overrides the default. For existing services, check the current environment values in the dashboard.

## 3. Allow the service to reach Atlas

Find the service's [outbound IP ranges](https://render.com/docs/outbound-ip-addresses) on Render. Add those ranges to the Atlas project access list. Regional ranges are shared, and the list applies to every cluster in the project. Avoid opening access to all IPs. If the first launch failed while access was pending, redeploy after the entries take effect.

### Manual configuration

For a manual deployment, use the same build and start commands as the Blueprint. Keep the React API path at `/api`. Never run the demo or seed commands on a public service.

| Setting | Value |
| --- | --- |
| Build | `npm --prefix server ci --omit=dev && npm --prefix client ci --include=dev && npm run build` |
| Start | `npm start` |
| Health | `/api/health` |
| NODE_ENV | `production` |
| MONGO_URI | Private Atlas driver URI |
| CLIENT_URL | Exact HTTPS origin for a custom domain or non-Render host |
| JWT_SECRET | Generated secret, at least 32 characters |
| COOKIE_SECURE / COOKIE_SAME_SITE | `true` / `lax` |

## 4. Check the live app

- Visit `/api/health` on the deployed service. Look for HTTP 200 and a connected database.
- Register a test account and add a subject and a task. Generate a schedule and refresh the page.
- Sign in to the same account from a separate browser profile and confirm that the saved task is visible. Sign out and check that the dashboard requires sign-in again.
- Test a direct link to `/scheduler` and check the mobile menu. Only share the full app link once these checks pass.

If the health check fails, check database permissions, the database name, the network access list and the service environment. Avoid printing credentials in logs.
