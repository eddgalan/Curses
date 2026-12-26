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

## Initial State

The starter contains:

- `README.md`
- `.gitignore`

The first class uses this state to show how `AGENTS.md` changes the way Codex understands a project before writing code.

## Daily Research Snapshots

The repository now includes a local data contract and the first daily research snapshot:

- `schemas/daily-signals.schema.json`: version 1.0.0 JSON Schema for daily signals.
- `docs/daily-signals-contract.md`: field definitions, evidence rules, and validation requirements.
- `data/daily/2026-10-22.json`: five researched signals, including sources, evidence, impact, recommended actions, and verification status.

Automated collection is not implemented. Query saved signals with Python 3.9+ (standard library only):

```bash
python3 scripts/query-signals.py --day 2026-10-22 --limit 3 --sort impact --order desc
```

`--day` (alias `--date`) defaults to today in `America/Mexico_City`; `--limit` (alias `-n`) defaults to 5.
`--sort` accepts `news_date` (default), `impact`, `title`, or `original`; `--order` accepts `asc` or `desc` (default).
Impact ranks `high > medium_high > medium > low`; equal values preserve file order. For `original`, `asc`
preserves file order and `desc` reverses it. Sorting happens before limiting. If fewer than N signals exist,
all available signals are returned. `--data-dir PATH` overrides the default repository `data/daily/` directory.

Success writes JSON to stdout, including `total`, `returned`, `query`, and complete `signals`. Errors write JSON
to stderr with a nonzero exit code; a missing date never falls back to another day. The command does not modify files.
Query output is a selection envelope, not a daily snapshot; the tool checks version, dates, sortable fields,
and unique IDs, but does not perform full JSON Schema validation.

`scripts/` contains the local query tool; `tests/` contains its Python CLI tests. Run them with:

```bash
python3 -m unittest discover -s tests -p 'test_*.py'
```

The `skills/ai-radar-query/` skill runs this tool for saved-signal requests. The `skills/ai-radar-news/` skill
handles fresh web research and daily collection. It reads active sources from the
[AI Radar Resources](https://app.notion.com/p/43e7760b19598130abdffc2ba0af3cfa) table in Notion before searching the web.
`config/resources.json` stores the last complete read, grouped by source category for the research subagents.
If Notion is unavailable, the skill reports whether it used the cache or continued with open web discovery.

## Weekly Persistence

Weekly collections use the saved daily snapshots. They group by capture date, Monday through Sunday in
`America/Mexico_City`, and preserve the original news date. When the same signal ID appears on multiple
days, the latest capture supplies its payload. The collection records included and missing days and preserves
each included day's methodology, including any Notion fallback.

With Node.js 24, install the pinned dependencies and preview a closed week from the repository root.

```bash
npm ci
npm run save-weekly -- --week-start 2026-10-19
npm test
```

Omit `--week-start` to use the latest closed week. A preview needs no credentials and makes no network request.
After reviewing its coverage, use `npm run save-weekly -- --week-start YYYY-MM-DD --apply` to write through the API.
Add `--allow-partial` only when the missing dates are accepted. The `guardar-semanales-airadar` skill follows the
same workflow. The news skill hands off only when weekly persistence was requested.

### Development setup

1. In the Supabase plugin, select the approved organization and development project and verify `SELECT 1`.
   Apply the versioned migration in `supabase/migrations/` to that project. The migration installs a private
   `ai_radar` schema with `weekly_snapshots` and `weekly_signals`. Keep this schema outside the Supabase Data API.
2. In an approved Postgres admin session, provision the runtime login separately. For example, in `psql` run
   `CREATE ROLE ai_radar_api LOGIN INHERIT IN ROLE ai_radar_writer;` and then `\password ai_radar_api` to set a
   generated password interactively. Use the login in the project's shared transaction pooler URL, with the
   username `ai_radar_api.<project-ref>`. The API uses a single connection per warm instance, validates TLS
   certificates, and disables prepared statements. The runtime role can read and insert weekly rows.
3. Configure `SUPABASE_DATABASE_URL` and a generated `AIRADAR_WRITE_TOKEN` for the approved Vercel Preview
   deployment backed by `ai-radar-dev`. Set `AIRADAR_API_URL` to that deployment's base URL and the same `AIRADAR_WRITE_TOKEN` for the
   caller. The caller does not need the Postgres URL. See `.env.example` for variable names and keep values
   in local untracked environment files or your secret store.
4. Verify a synthetic write in development before importing historical data. Verify the resulting rows with the
   Supabase plugin. Repeat the request and check it returns the same ID without adding rows.

`POST /api/weekly-snapshots` requires `Authorization: Bearer <token>` and a JSON body with `week_start`,
`snapshots` (complete daily contract 1.0.0 objects), and optional `allow_partial`. Its response contains the
collection `id`, `created`, `week_start`, `included_days`, `missing_days`, and `signal_count`. A new collection
returns `201`, an identical retry `200`, a partial week awaiting approval `409`, and a storage outage `503`.
Changed collection content creates a new immutable version. Use the same input after an unconfirmed write.

Creating cloud resources, applying the migration or provisioning a login remotely, setting Vercel secrets and
deploying, importing history, enabling a schedule, and promoting to production each require their applicable
approval. Verify the target project before any remote write.

## Target Stack

The stack should be kept simple so the course focus is Codex, not the framework.

- Frontend: HTML, CSS, and JavaScript.
- Domain: reusable JavaScript modules.
- CLI: `airadar` for internal project commands.
- Local automation: Node.js scripts.
- Agent-friendly project: Dekk when there are commands that both humans and agents should use.
- API: Vercel Functions when endpoints are needed.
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
