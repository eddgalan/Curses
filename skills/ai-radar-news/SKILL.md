---
name: ai-radar-news
description: Find recent artificial intelligence news, verify sources, and turn it into AI Radar signals with source, evidence, impact, action, and status. Use when asked for AI news, AI Radar signals, or a daily research JSON file.
---

# AI Radar News and Signals

Turn recent information into useful decisions for people building AI products. Respond in the user's language; default to Spanish. Provide five signals unless a different number is requested.

## Context and Scope

In the AI Radar repository, read local instructions and consult `README.md`, `docs/daily-signals-contract.md`, and `schemas/daily-signals.schema.json` when available. Distinguish the product vision from implemented components. The repository contract is the source of truth: do not copy an outdated schema from this skill or invent available commands.

The usual AI Radar workflow includes presenting signals and saving a local daily JSON file. Respect requests that limit the task to research or presentation. Outside the repository, present the signals; save files only in a location specified or established by context. Do not install tools, deploy services, or execute recommended actions as part of collecting news.

## Load and Assign Sources

Before any web search for a fresh collection, query the Notion table [AI Radar Resources](https://app.notion.com/p/43e7760b19598130abdffc2ba0af3cfa). Use the Notion connector's `query_data_sources` in `rows` mode with `data_source_url: collection://43e7760b-1959-81f8-940b-000ba3391d7b`. Filter `Activa` with `propertyType: checkbox`, `operator: checkbox_is`, and `value: {"type":"exact","value":true}` inside an `and` filter group. Follow `next_cursor` with `start_cursor` until all pages are read.

For OAuth setup, a read-only connection check, and recovery from repeated authentication prompts, see the [Notion MCP guide](../../docs/notion-mcp.md).

Normalize each active row using `Fuente` for `name`, `userDefined:URL` for `url` (the URL column, not the row's Notion link), and `Categoría` for the group. Accept nonempty names and valid HTTPS URLs. Deduplicate URLs within each group and report invalid rows by name when possible. In the repository, refresh `config/resources.json` after a complete successful read. Its shape is `{"notion_data_source":"collection://…","synced_at":"<UTC ISO 8601 timestamp>","sources_by_category":{"fuentes_oficial":[],"repo_tecnico":[],"comunidad":[],"medio_secundario":[]}}`, with `{ "name": "…", "url": "https://…" }` entries. Keep all four groups and reflect removals and deactivations, including a successful response with zero active rows. Write the complete cache in one replacement. If the refresh cannot be written, use the live data and report the cache write failure.

When the connector is unavailable or the query fails, times out, or returns an incomplete result, preserve the existing cache. Use it if it has the expected data source, a valid `synced_at`, and valid groups and entries. State in the final response and the saved snapshot's `methodology` that Notion was unavailable, why if known, and the cache's `synced_at` if used. If the cache is missing, invalid, or empty, continue with open web discovery and report that fallback. If Notion successfully returns no usable sources, report that and use open web discovery without reviving old cached entries.

Assign one nonempty group to each research subagent when delegation is available. Pass only that group's sources, the search interval, and the expected output of candidate events with direct evidence links and limitations. If delegation is unavailable, research the same groups in separate passes. Search the assigned sources first, and expand on the web for coverage or corroboration when needed.

| Group | Research focus |
| --- | --- |
| `fuentes_oficial` | Announcements, documentation, and research from the publisher or provider |
| `repo_tecnico` | Releases, changelogs, and technical artifacts in repositories |
| `comunidad` | Community launches, discussions, and practitioner reports |
| `medio_secundario` | Independent reporting and coverage from specialist media |

Combine candidate events across groups before selecting signals. The group identifies where discovery started. Classify each signal's evidence as primary or secondary based on who originated the claim.

## Search and Select

1. Obtain the current date and time zone from context; use `America/Mexico_City` for AI Radar snapshots. Never reuse the date of a previous example as today's date.
2. Search the web for each new collection. Start with the last seven days, adjust to the requested interval, and distinguish event, publication, and access dates. If there are too few verifiable stories, expand the interval and disclose it, or return fewer signals and explain why.
3. Group coverage of the same event to avoid duplicates. Prioritize novelty, impact, evidence, and practical usefulness for builders; include research, tools, infrastructure, or regulation when relevant. The ordering is editorial, not a measured ranking.
4. Open sources supporting the main facts. Prioritize official announcements, documentation, papers, and repositories; use reporting for context and corroboration. Do not treat a search snippet as full verification or invent links when a page is inaccessible.

## Build Each Signal

Include a title, news date, and these five fields:

- **Source:** name, direct link, and primary or secondary classification. A press release distributed by a newswire remains a company claim, not independent validation.
- **Evidence:** specific supported facts, source references, and limitations. Attribute benchmarks and promises to the provider; state when they have not been reproduced. Do not invent dates, metrics, or availability.
- **Impact:** who is affected and what could change. Identify this as an editorial assessment; avoid confusing potential with demonstrated results.
- **Action:** a concrete, bounded next step, with observable criteria when helpful. This is a recommendation, not an executed task.
- **Status:** separate source confirmation, availability, and technical validation. Confirming an announcement exists does not establish that the product performs as promised. If only secondary coverage is available, leave primary confirmation pending.

## Save the Daily Snapshot

When saving is in scope, inspect the contract and existing files first. If no contract exists, create a versioned JSON Schema and brief documentation explaining fields, dates, statuses, and additional validation requirements. Keep the schema minimal and specific to signals; do not invent integrations.

For the current `1.0.0` contract, use `data/daily/YYYY-MM-DD.json`. Include `schema_version`, `date`, `timezone`, `saved_at`, `language`, `methodology`, and `signals`. Within each signal, follow the schema's fields and enumerated values exactly. Use the actual UTC time when saving and the actual local access date for sources. Keep stable kebab-case identifiers for the same event.

Actions use `execution_status: not_executed`; technical validation uses `not_independently_tested`. Source confirmation uses `primary_source_confirmed` or `secondary_sources_only`. If independent tests were performed, do not hide them under these statuses: document the evidence and explicitly adapt the contract before recording them.

Do not silently overwrite a file from the same day. Preserve existing signals, deduplicate by event, and merge new signals with traceability when an update is requested; if intent is ambiguous, preserve the original and ask for direction before replacing it. Keep historical research identified as historical, and do not change its date to make it appear current.

After saving and validating a daily snapshot, keep it local for routine research. If the user explicitly requests Supabase persistence, follow `../guardar-senales-airadar/SKILL.md` with the date from the validated local snapshot and report the API receipt.

## Verify and Deliver

Run `npm run save-daily -- --day YYYY-MM-DD` from the repository root after saving. This validates the full daily contract, including dates, IDs, and evidence references, without making a network request.

Present signals with a cutoff date and links next to supported facts. If files were saved, link the JSON and any new contract, and state what was checked. Disclose material limitations without turning announcements into recommendations for automatic adoption.
