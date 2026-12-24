## Build

colima start
docker-buildx build . --platform linux/amd64 -t jareddjenkins/aspenleaf:latest --push

## Local Testing

Production-style local test:
`./scripts/docker-prod-build.sh`
`./scripts/docker-prod-up.sh`

Then open `http://localhost:8081`.

Angular dev server in Docker:
`./scripts/docker-dev-up.sh`

Then open `http://localhost:4200`.

That local dev flow now uses Firebase emulators, not production. The emulator ports are:
- Firestore: `http://localhost:8080`
- Storage: `http://localhost:9199`
- Emulator UI: `http://localhost:4000`

Local emulator data is persisted in `.firebase/emulator-data`. The emulator container imports from that directory on startup, and the down scripts run an explicit `firebase emulators:export` before stopping the emulator.

If you only want the emulators without the Angular dev server:
`./scripts/firebase-emulators-up.sh`

Stop either workflow with:
`./scripts/docker-prod-down.sh`
or
`./scripts/docker-dev-down.sh`
or
`./scripts/firebase-emulators-down.sh`

If you do have npm installed, the equivalent shortcuts in `package.json` still work too.

`environment.ts` is now intentionally pointed at a local-only demo Firebase project and connects to the Firestore and Storage emulators. `environment.prod.ts` remains pointed at the live `aspenleafshelties` project.

With the development emulators running and frontend dependencies installed, this command loads repeatable local data.

`./scripts/seed-prod-to-emulators.sh --fixtures`

This replaces local dogs, pages, and litters with a two-photo dog, an imported dog with unknown gender, an empty listing, and a litter with a photo update. The fixtures use bundled images and require no credentials. Add `--dry-run` to preview record counts. With Node 24, installed dependencies, and emulators listening on localhost, the standalone equivalent is `SEED_EMULATOR_HOST=127.0.0.1 node scripts/seed-prod-to-emulators.mjs --fixtures`.

To copy public production records into the same three local collections, pass a service account file.

`./scripts/seed-prod-to-emulators.sh /absolute/path/to/prod-service-account.json`

Preview the seed without writing:
`./scripts/seed-prod-to-emulators.sh /absolute/path/to/prod-service-account.json --dry-run`

The production-copy option mirrors Aspenleaf bucket images referenced by profile fields, gallery photos, pedigree photos, and litter updates. It preserves photo order, captions, object paths, and external image URLs. Both seed modes leave inquiries alone. Run the media mapping tests with `node --test scripts/seed-prod-to-emulators.test.mjs`.

## Firebase Hosting

The Firebase project is set to `aspenleafshelties` in [`.firebaserc`](/Users/jaredjenkins/repos/aspenleafshelties.com/.firebaserc).

One-time login with Dockerized Firebase CLI:
`./scripts/firebase-login.sh`

Build and deploy Hosting:
`./scripts/firebase-deploy.sh`

Deploy to a preview channel:
`./scripts/firebase-preview.sh my-preview`

GitHub Actions deploys automatically on pushes to `main`. The repo includes Terraform for Google OIDC in [infra/terraform/github-oidc/README.md](/Users/jaredjenkins/repos/aspenleafshelties.com/infra/terraform/github-oidc/README.md), but the current workflow uses the temporary secret `FIREBASE_SERVICE_ACCOUNT_ASPENLEAFSHELTIES` because `firebase-tools` deploy has been more reliable with a service-account key than WIF here. Remove that secret-based auth and switch the workflow back to OIDC when the Firebase CLI path is stable.

The GitHub Actions workflow also pins `firebase-tools` to a known-stable CI version for now because newer CLI builds have been unreliable with service-account-based Storage deploy checks. CI currently deploys only Hosting and Firestore. Deploy Storage rules manually when needed until that path is stable again.

Hosting now deploys the prerendered Angular output from `dist/aspenleafshelties/browser`. The deploy scripts and GitHub Actions build that bundle with `npm run build:hosting`, which currently maps to `npm run prerender`.

Firebase Storage rules now live in [storage.rules](/Users/jaredjenkins/repos/aspenleafshelties.com/storage.rules). The current rule set is intentionally open as a temporary migration step so image uploads work while the site moves to the new bucket. `./scripts/firebase-deploy.sh` deploys Hosting, Storage rules, and Firestore rules.

Direct dog and litter links use the `profilePage` HTTPS function. It reads the requested public Firestore record and uses the current Hosting release’s `index.original.html` for the Angular scripts and styles. Each new request sees saved profile changes. Social platforms control their own preview caches.

For the initial rollout, the owner deploys `profilePage` from the reviewed revision before merging its Hosting rewrite. With the locked root and Functions dependencies installed, run `node_modules/.bin/firebase deploy --only functions:profilePage --project aspenleafshelties`. The existing Actions function picker currently covers the two targets listed below.

## Firebase Functions releases

After merging, the repository owner opens **Actions → Deploy Firebase function → Run workflow**, selects `main`, and chooses one function. Start a fresh run to retry. Every release runs the Functions tests, deploys the selected export, and verifies its active state and runtime.

| Target | Function-specific release checks |
| --- | --- |
| `sendInquiryNotification` | Legacy picker entry. Retired by the questionnaire cutover. Use the scoped `submitInquiry` release described below. |
| `previewPedigree` | Checks that the deployed callable accepts the production website’s browser preflight. |

To add a function that uses this release process, add its exported name to the workflow’s target choices and job allowlist. Add any function-specific checks under a matching target condition. The existing workflow filename and environment are referenced by the Google trust condition below.

The inquiry function reads a JSON object with `host`, `port`, `secure`, `user`, `pass`, `from` and `to` from the `INQUIRY_EMAIL_CONFIG` secret in Secret Manager. Keep its value out of source control, pull requests and chat. The questionnaire function uses this configuration to email the owner.

### Questionnaire email and retention

The questionnaire calls `submitInquiry` in `us-central1`. It validates the form, emails the configured mailbox, and stores only operational metadata in `inquiryReceipts`. Nothing in the form body, the Reply-To address, SMTP response, or recipient address is copied into Firestore or logged by application code. The mailbox and mail provider handle the email itself. Platform request logs can separately contain network metadata.

An `accepted` receipt means the SMTP service accepted the message. A repeated submission using the same ID cannot send a second copy after acceptance or an uncertain handoff. A definite rejection permits another attempt. An interrupted function can leave `sending`; treat that as unconfirmed. The form keeps the same random ID for retries while it is open. Enable Firestore TTL for `inquiryReceipts.expiresAt` to expire receipts after their proposed 30-day lifetime. TTL configuration is a separate owner operation and deletion is asynchronous.

**Owner rollout.** Deploy the new callable from the reviewed revision before merging the form and Firestore rules. With locked dependencies installed, run `node_modules/.bin/firebase deploy --only functions:submitInquiry --project aspenleafshelties` using the authorized Functions release identity. Verify the callable is active. Release Hosting and Firestore rules together. Verify clients can no longer write `inquiries` or `inquiryReceipts`. Old open forms will need a refresh. Allow outstanding legacy notification events to settle, then retire the deployed `sendInquiryNotification` trigger. Do not redeploy the legacy writer. Use local synthetic submissions for delivery tests.

**Historical cleanup.** From the repository root, use an authorized owner's Application Default Credentials and run `node scripts/retire-inquiries.mjs --project aspenleafshelties`. It reports aggregate counts only. Review any unconfirmed inquiries privately before deletion. Adding `--apply` permanently removes the old documents and converts recent confirmed sends to receipts. It never sends mail. Each batch commits its receipts and deletes together, and a rerun skips completed documents. Run the dry run again to confirm zero remaining. Existing backups, exports, point-in-time recovery, logs and mailbox copies have separate retention. Review them privately and clean any restored legacy data before making a restore available.

### Owner setup before enabling releases

1. Protect `main` against direct pushes and unreviewed merges. Exclude the agent from bypass permissions. Restrict the GitHub environment `inquiry-production` to the `main` branch and require owner approval. Configure these protections in GitHub settings before enabling the deployment identity. Referencing an environment in YAML alone does not configure protection rules.
2. Use a dedicated Google Workload Identity Federation pool and deployer for the function. Keep the existing Hosting identity and its permissions separate. Restrict trust on the Google side to this repository, owner, environment and workflow. The condition below uses the numeric IDs for this repository and its owner.
3. Set `INQUIRY_WIF_PROVIDER` (full provider resource name) and `INQUIRY_DEPLOYER_EMAIL` (service account email) as environment variables in GitHub's `inquiry-production` settings. Neither value is a private key. Leave both unset until the trust and approval rules are in place.

```cel
assertion.repository_id == '74190548' &&
assertion.repository_owner_id == '17838657' &&
assertion.actor_id == '17838657' &&
assertion.event_name == 'workflow_dispatch' &&
assertion.ref == 'refs/heads/main' &&
assertion.workflow_ref == 'jareddjenkins/aspenleafshelties.com/.github/workflows/deploy-inquiry.yml@refs/heads/main' &&
assertion.environment == 'inquiry-production' &&
assertion.run_attempt == '1'
```

See [GitHub environment protections](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) and [Google Cloud's guidance on deployment federation](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines).

## Firestore data

The site reads public profiles and listings from Firestore. See the [current data model](docs/firestore-model.md) for stored fields, ordered listings, and compatibility with older profiles. The [migration history](docs/migrations/README.md) records the original REST import and the later document ID conversion.

## Repeatable Lighthouse checks

From the repository root, run a mobile audit of Our Shelties or specify a URL and device.

```sh
sh scripts/run-lighthouse.sh
sh scripts/run-lighthouse.sh https://aspenleafshelties.com/our-shelties/ desktop
sh scripts/run-lighthouse.sh https://aspenleafshelties.com/ mobile
```

The script prefers Podman and falls back to Docker. Set `CONTAINER_RUNTIME=docker`
to select Docker explicitly. No Compose provider is needed. Each run installs
Chromium in a disposable Node 24 container and uses Lighthouse 13.0.3.
With Node 24 and Chrome installed, set `LIGHTHOUSE_LOCAL=1` to skip the container.
Use only trusted URLs because containerized Chromium runs without its browser sandbox.

Open the timestamped HTML file in `reports/lighthouse/` and check that the screenshot
shows the intended content. JSON is saved alongside it. A changed path or Angular
NG04002 error fails the check. Use `/our-shelties/` for the listing because
legacy `/dogs/boys` and `/dogs/girls` links redirect there.

For before-and-after comparisons, run three times per device on the same host
and URL under similar load. Compare the median of each metric and record the
browser version from the report. Git ignores new .report.html and .report.json files in reports/lighthouse/.

## Public page smoke tests

Use Node 24 and run the following from the repository root.

```sh
npm ci
npx playwright install --with-deps --only-shell chromium
NG_BUILD_MAX_WORKERS=2 npm run build:hosting
npm run test:smoke
```

The last command starts the Firebase Hosting emulator on 127.0.0.1:5000
and tests the existing production build. Rebuild after changing application code.
To use an existing Chrome installation, set `CHROME_PATH` to its executable
and skip the browser install. The emulator serves the local files. The build
and browser still need network access to read public listing data from Firestore.

The Public pages workflow runs on pull requests. It checks prerendered HTML,
browser navigation, dog listing tabs, contact links, invalid email handling
and legacy redirects. It never submits the questionnaire or deploys the site.
To investigate a local failure, open its trace with
`npx playwright show-trace path/to/trace.zip` from the test output.
