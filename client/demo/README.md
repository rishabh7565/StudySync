# Standalone StudySync demo

This is the opt-in, single-device build used by the portfolio. Run these commands from the repository root with Node 24.

```sh
npm --prefix client ci
npm --prefix client/demo ci
npm --prefix client run build:demo
cd client
npm run preview -- --outDir dist-demo
```

The generated directory is `client/dist-demo/`. Any static HTTPS host can serve its contents. Relative asset URLs and hash routing also work in a subdirectory.

## How it works

- The normal client build uses the HTTP API. The separate demo configuration resolves only the client transport and the required database models to local modules at build time.
- Demo requests run through an explicit list of study handlers. The controller logic, date helpers, scheduler, request validators and analytics come from the server source. The local adapter implements the subset of model operations these handlers need, using Mingo for in-memory queries.
- The fictional student and course records come from a copy of the development fixtures. They use relative dates. Changes persist in local storage on that browser and origin. Use **Reset demo** to discard the edited records and start again.
- This edition has no account registration, cloud backup, server database or access controls. Use sample data only. The regular MERN build retains its own authentication and storage. See the [deployment guide](../../docs/DEPLOYMENT_GUIDE.md) for that configuration.

## Release checks

1. Open the demo from a new browser profile. Confirm that the sample dashboard opens without credentials.
2. Add an item in Backlogs. Reload and verify that it is still there.
3. Generate a study plan, complete a slot, and export the CSV from Analytics.
4. Check the timer, notes, subjects and preferences. Verify that no password field appears in Settings.
5. Reset the demo. Confirm the new item is gone, open the mobile menu and navigate to another screen.
6. Build the normal client and verify that the regular login flow is still available.
