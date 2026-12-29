---
name: ai-radar-query
description: Query saved AI Radar signals by day, count, and order using the repository Python tool. Use when asked to consult, list, retrieve, or show stored signals, including requests such as consultar señales. This skill reads local snapshots; collecting fresh news belongs to ai-radar-news.
---

# Query AI Radar Signals

Execute the Python tool for requests to consult saved signals. Respond in the user's language; default to Spanish. Do not substitute remembered signals or a web search for the tool result.

## Locate the Tool

Read repository instructions. Locate the AI Radar repository from the current working directory or its parents, checking for both `scripts/query-signals.py` and `schemas/daily-signals.schema.json`. If the user specifies a repository, use that location. If neither context nor the working directory identifies the repository, ask for its path. Do not hardcode a particular user's home directory.

The executable tool is `scripts/query-signals.py` in that repository. Run it through the available shell tool with Python 3.9 or newer and Node.js 24. Run `npm ci` in the repository first if dependencies are missing. Resolve its absolute path when running outside the repository root. This is a local CLI, not a registered MCP endpoint.

## Map the Request to Arguments

- Day: `--day YYYY-MM-DD` (alias `--date`). Resolve relative dates such as yesterday in `America/Mexico_City`. Omit it for today; never silently substitute the latest available day. For an explicit request for the latest saved day, inspect valid dated filenames in `data/daily/` and pass the most recent date.
- Count: `--limit N` or `-n N`, positive integer; default 5. For all signals, inspect the selected snapshot's count and pass it (or report that it is empty).
- Sort: `--sort news_date|impact|title|original`; default `news_date`. Map newest to `news_date desc`, oldest to `news_date asc`, highest impact to `impact desc`, alphabetical to `title asc`, and editorial/file order to `original asc`.
- Direction: `--order asc|desc`; default `desc`. For `original`, ascending preserves file order and descending reverses it. Ties preserve file order.
- Data location: `--data-dir PATH` only when the user requests another daily snapshot directory; by default the script uses its repository's `data/daily/` regardless of shell working directory.

Examples, run from the repository root:

```bash
python3 scripts/query-signals.py --day 2026-10-22 -n 3 --sort impact --order desc
python3 scripts/query-signals.py -n 5 --sort news_date --order desc
```

The date in the first example is illustrative; use the actual requested day. Properly quote shell paths and arguments.

## Return the Result

Execute the command and parse its JSON stdout. The result contains the selected day, total available, returned count, query parameters, and complete signals. It is a query response, not a daily snapshot to save against the snapshot schema.

If JSON is requested, return the JSON without surrounding prose. Otherwise summarize the returned signals with source links, evidence, impact, recommended action, and verification status, identifying the day and ordering. Distinguish a stored snapshot's date from the dates of its news items and from current availability.

When N exceeds the available count, return the available signals and disclose the count. On nonzero exit, read the JSON error from stderr and explain the issue. A missing day is not permission to collect news, change dates, create files, or overwrite snapshots. This workflow reads data only.
