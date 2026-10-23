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

These are local artifacts; automated collection and runnable project commands are not implemented yet.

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
