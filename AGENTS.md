# Repository Guidelines

## Project Structure & Module Organization

AI Radar organizes AI news, tools, papers, repositories, and launches into actionable signals for builders. The repository is currently a starter: `README.md` defines the product and target stack, and `.gitignore` contains exclusions. No source, test, asset, or infrastructure directories exist yet.

As implementation begins, keep reusable JavaScript domain modules separate from the HTML/CSS/JavaScript interface, CLI, and automation scripts. Introduce directories only when needed and document their purpose in `README.md`. Start with local fixtures and snapshots before connecting external services.

## Build, Test, and Development Commands

There is no package manifest, build pipeline, development server, or runnable test suite yet. Do not assume `npm test`, `npm run build`, or `airadar` commands are available.

When adding tooling, document exact setup and execution commands alongside the change. Prefer Node.js scripts for local automation. The planned CLI is `airadar`; consider Dekk when commands need to serve both contributors and agents.

## Coding Style & Naming Conventions

For new HTML, CSS, and JavaScript, use two-space indentation. Prefer JavaScript modules, small functions, explicit exports, `camelCase` variables and functions, and `PascalCase` classes. Use descriptive `kebab-case` filenames, such as `normalize-signal.js`.

No formatter or linter is configured. Follow surrounding code as it develops; document any formatting tools you introduce.

## Testing Guidelines

Use the planned `node:test` framework for domain logic and Playwright when a visual interface exists. Name Node.js tests `*.test.js`; once tests exist, run them with `node --test` or a documented package script. Cover normalization, duplicate detection, and ranking with deterministic fixtures as those features are implemented. No coverage threshold is currently defined.

## Commit & Pull Request Guidelines

Existing commits use short, imperative summaries, such as `Add gitignore file`. Continue that style and keep commits focused.

Pull requests should explain the problem, resulting behavior, and validation performed. Link related issues when available; include screenshots for interface changes. Update documentation when introducing commands or architectural decisions.

## Agent & Security Guidelines

Distinguish product vision, implemented behavior, settled decisions, pending choices, and security boundaries. Never describe planned files, commands, or integrations as existing. Preserve unrelated working-tree changes. Keep credentials out of tracked files; document configuration requirements when introducing Vercel Functions, Supabase, or other external services.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
