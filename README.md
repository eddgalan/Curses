# AI Radar

AI Radar is the project of the advanced course at Codex.

The product's objective is to organize AI news, tools, papers, repos, and launches to turn them into actionable signals
for builders: what happened, why it matters, how reliable it is, and what's worth trying.

Initial state: product definition, target stack, and initial rules. The implementation is built in layers during the
course with Codex.

## Problem

The pace of artificial intelligence generates too much noise:

- repeated launches across multiple sources,
- repos that seem important but have no adoption,
- demos without sufficient documentation,
- papers without practical examples,
- tools with real impact mixed with marketing.

AI Radar should help separate noise from useful signals.

## Target Product

By the end of the course, AI Radar should be able to:

- collect AI news from selected sources,
- normalize news, repos, papers, and products,
- detect duplicates and similar news,
- group signals by topic,
- rank by novelty, impact, evidence, and actionability,
- generate practical guides to decide what to try,
- expose results in a dashboard,
- save traces of decisions and validations,
- deploy with controlled infrastructure.

## Daily Research Snapshots

`data/daily/` holds local snapshots under the [daily contract](docs/daily-signals-contract.md).
The checked-in examples are dated 2026-10-22 and 2026-12-22. `lib/` contains the shared
Draft 2020-12 validator, daily persistence logic, and API handler. `scripts/` holds the local
commands, `app/api/` holds the Next.js route, `supabase/migrations/` holds the database
migration, and `tests/` holds the Node and Python checks.

Install dependencies with Node.js 24. The read-only query command also uses Python 3.9 or later.

```bash
npm ci
python3 scripts/query-signals.py --day 2026-10-22 --limit 3 --sort impact --order desc
npm run save-daily -- --day 2026-12-22
```

Both commands validate the snapshot against the full contract and check the filename against
its capture date. They default to today in `America/Mexico_City`. A missing date fails with a JSON
error. The query can read another directory via `--data-dir PATH`. It sorts before applying the
limit, preserving ties in file order. `--sort` accepts `news_date` (default), `impact`, `title`, or
`original`. `--order` accepts `asc` or `desc` (default). Impact ranks
`high > medium_high > medium > low`. The default limit is 5. The query outputs the complete
selected signals with totals and query parameters.

The `ai-radar-query` skill reads local snapshots. The `ai-radar-news` skill collects fresh
research and saves it locally. It reads the active sources in Notion and caches the last complete
read in `config/resources.json`. The skill reports which sources it used when Notion is unavailable.
[AI Radar Resources](https://app.notion.com/p/43e7760b19598130abdffc2ba0af3cfa)

See the [Notion MCP setup and verification guide](docs/notion-mcp.md) to authorize Codex,
check live source access, or troubleshoot an authentication loop.

## Daily Persistence

`npm run save-daily -- --day YYYY-MM-DD` prints the capture date and signal count without network
access. For an explicitly requested Supabase save, add `--apply` to submit that snapshot through the
API. The [guardar-senales-airadar skill](skills/guardar-senales-airadar/SKILL.md) follows this
workflow. If the API receipt is missing, keep the local snapshot and retry with the same file and
date.

`POST /api/daily-snapshots` accepts a complete daily snapshot and requires
`Authorization: Bearer <token>`. It returns `{ id, created, date, signal_count }` with `201` for a
new revision or `200` for an identical retry. The fingerprint ignores `saved_at` and object key
order, and preserves signal order. A change in content or signal order creates a new revision.
Each revision is stored in `ai_radar.runs`, its ordered signals in `ai_radar.signals`, and
each signal's sources in `ai_radar.sources`. The transaction commits all three together.
Errors return `401` for invalid
credentials, `400` for malformed JSON, `422` for contract violations, or `503` when storage fails.

### Radar API

All three routes use the same `Authorization: Bearer <AIRADAR_WRITE_TOKEN>` header as the
snapshot write endpoint.

- `POST /api/radar/import-daily` takes `{"date":"2026-12-22"}`. It validates the deployed
  `data/daily/YYYY-MM-DD.json` file and returns the same receipt and `201` or `200` status as
  the snapshot write endpoint. A missing file returns `404` and an invalid file returns `422`.
  A deployment can import files that were included in its build.
- `GET /api/radar/signals?date=2026-12-22&count=5&corder=desc&status=primary_source_confirmed&tag=models`
  returns `{ signals }`, with `run_id`, capture `date`, `position`, and the full `signal` in each
  result. Filters are optional. The query uses the revision with the latest `saved_at` for each
  capture date. `count` defaults to 5 and accepts 1 to 100. `corder` accepts `asc` or `desc`
  (default) for news date. `status` filters verification and `tag` matches an optional tag exactly.
- `GET /api/radar/runs?date=2026-12-22` returns `{ runs }` with metadata and signal counts for
  every revision on that date. Omit `date` to list all revisions, newest capture date first.

### Ranking dashboard

The Spanish-language dashboard is available at `/`. The Next.js page in `app/` reads the
latest saved revision for each capture date from `ai_radar.runs`, `ai_radar.signals`, and
`ai_radar.sources` on the server. The browser receives the ranking fields used by the dashboard.
Search matches signal titles and tags. Filters use the capture date and the reference URL's
domain. The capture count and summary reflect all filtered results before pagination. The default order is impact descending,
then news date descending, with eight signals per page.

Use Node.js 24 and run the dashboard locally from the repository root.

```bash
npm ci
AIRADAR_RANKING_MODE=fixtures npm run dev
```

Open `http://localhost:3000/`. Fixture mode reads and validates the dated files in
`data/daily/` and is labeled in the dashboard. To use Supabase, run `npm run dev` with
`SUPABASE_DATABASE_URL` and `SUPABASE_DATABASE_CA` set as described below and leave
`AIRADAR_RANKING_MODE` unset or set it to `supabase`. The dashboard shows an error with a retry
action if the configured source fails.

The development and build scripts use Next.js with webpack to process Tailwind CSS through
PostCSS.

### Development setup

1. Use the existing Supabase project `My Org / ai-radar` (ref `vxfjwkmbihmvzenjjbfq`).
   Verify the project ref and run `SELECT 1` with the Supabase plugin before changing the database.
   Check the database history and apply pending migrations in `supabase/migrations/` in order.
   Keep `ai_radar` outside the Supabase Data API's exposed schemas.
2. In an approved Postgres admin session, create the API login with
   `CREATE ROLE ai_radar_api LOGIN INHERIT IN ROLE ai_radar_writer;` and set its generated
   password interactively with `\password ai_radar_api` in `psql`. The inherited role grants
   select and insert on the three daily tables.
3. Set `SUPABASE_DATABASE_URL` to the shared transaction pooler's URL (port 6543) with username
   `ai_radar_api.<project-ref>`. Set `SUPABASE_DATABASE_CA` to the PEM certificate from Supabase
   Database Settings. It also accepts a single line with literal `\n` separators. The server
   validates TLS and disables prepared statements. Set `AIRADAR_WRITE_TOKEN` to a generated secret.
   Run `npm run dev` to start
   the local server. Set `AIRADAR_API_URL=http://localhost:3000` and the same
   `AIRADAR_WRITE_TOKEN` for the local caller. Remote API URLs use HTTPS. See
   [the environment template](.env.example). Use environment variables or a local `.env.local`
   file for values. Vercel Preview and its secrets require separate approval.
   For Data API checks, use the project URL in `SUPABASE_URL` and its publishable key in
   `SUPABASE_API_KEY`. The Next.js write route connects through `SUPABASE_DATABASE_URL`.
4. After approval for a remote test, submit a synthetic snapshot through the API and verify the
   revision and signal count in Supabase. Retry in parallel to verify the UUID and row count.
   Send changed content to verify a second revision, then simulate a signal insertion failure
   and check that the transaction leaves no partial rows.

Run the local checks from the repository root.

```bash
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
npm run build
```

### Vercel configuration

Use the **Next.js** preset, the repository root, and **Node.js 24.x**. Set the install command
to `npm ci` and the build command to `npm run build` (`next build --webpack`). Leave the output
directory on the framework default. For a Git deployment, use the `codex` branch or the branch
that contains the reviewed AI Radar commit.

Set these server-side variables in the Vercel project's **Production** environment.

| Variable | Value |
| --- | --- |
| `SUPABASE_DATABASE_URL` | Secret. Supabase transaction pooler URL on port `6543` with the restricted `ai_radar_api.<project-ref>` login described above. |
| `SUPABASE_DATABASE_CA` | Supabase database CA in PEM format. Vercel can store it with real line breaks or as one line with literal `\n` separators. |
| `AIRADAR_WRITE_TOKEN` | Secret. Generated bearer token for all four API routes, including the two GET routes. Give the same environment-specific token to authorized callers. |
| `AIRADAR_RANKING_MODE` | Optional. Leave unset or set to `supabase` for live data. Use `fixtures` to display the snapshots included in the build. |

Keep credentials out of Git and `NEXT_PUBLIC_` variables. Use separate database credentials and
tokens for any Preview environment that needs API access. Set `AIRADAR_API_URL` in the calling
script or automation. `SUPABASE_URL` and `SUPABASE_API_KEY` are for separate Data API checks.

The dashboard at `/` serves ranking fields without authentication, so confirm those fields are
intended for public access. Verify both Supabase migrations and the restricted login before
releasing. Once an authorized deployment is available, check that `/` displays live data and
that the API rejects unauthenticated requests and accepts an authenticated read. Snapshots in
`data/daily/` are packaged with the build. Loading them into Supabase is a separate import.

## Pending Work

Weekly collections remain planned. Historical imports, scheduled writes, and production promotion
require separate approval.

## Target Stack

The stack should be kept simple so the course focus is Codex, not the framework.

- Frontend: HTML, CSS, TailwindCSS and JavaScript.
- Domain: reusable JavaScript modules.
- CLI: `airadar` for internal project commands.
- Local automation: Node.js scripts.
- Agent-friendly project: Dekk when there are commands that both humans and agents should use.
- API: Next.js App Router on the Node.js runtime, with Vercel Preview planned.
- Local data: fixtures and snapshots before connecting external services.
- Database: Supabase when the local contract is already working.
- QA: `node:test` for domain and Playwright when there's a visual interface.
- Final demo: programmatic video with project evidence.

## Initial Rules For Codex

Before implementing, Codex must distinguish:

- product vision,
- current state of the repository,
- technical decisions made,
- pending decisions,
- security boundaries.

Codex must not invent files, commands, services, or integrations as if they already existed.
