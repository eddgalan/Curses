# Notion MCP for AI Radar

AI Radar uses the active rows in [AI Radar Resources](https://app.notion.com/p/43e7760b19598130abdffc2ba0af3cfa) to assign parallel research. Authorize the Notion workspace that contains the table and use an account with access to it.

## Authorize Codex

If your Codex session already has the Notion connector, authorize the workspace when prompted and retry the read. You can also configure the official Notion MCP server in the Codex CLI. Check whether a server named `notion` already exists with `codex mcp list`. Add it only if it is missing.

```sh
codex mcp add notion --url https://mcp.notion.com/mcp
codex mcp login notion
codex mcp list
```

Complete the OAuth consent flow, confirm that `notion` is enabled with OAuth, and open a new Codex session if the tool list does not update. If authorization is accepted but the connector still asks for it on retry, try the configured `notion` server in a fresh session and verify its read access below. [Official Notion MCP setup for Codex](https://developers.notion.com/guides/mcp/get-started-with-mcp#codex-chatgpt)

## Verify live access

In Codex, use the Notion MCP `fetch` tool on `collection://43e7760b-1959-81f8-940b-000ba3391d7b`. Confirm that the schema belongs to **AI Radar Resources** and includes `Fuente`, `Activa`, `Categoría`, and `userDefined:URL`. Then use the same server's `query_data_sources` tool, which can appear as `notion-query-data-sources`, with these read-only arguments.

```json
{
  "data": {
    "mode": "rows",
    "data_source_url": "collection://43e7760b-1959-81f8-940b-000ba3391d7b",
    "filter": {
      "type": "group",
      "operator": "and",
      "filters": [
        {
          "type": "property",
          "property": "Activa",
          "propertyType": "checkbox",
          "operator": "checkbox_is",
          "value": { "type": "exact", "value": true }
        }
      ]
    }
  }
}
```

A successful read returns the active rows in `results`, with `Activa` represented as `__YES__` and each source's site URL in `userDefined:URL`. Follow `next_cursor` using `start_cursor` until `has_more` is false. A successful empty result means there are no active rows. Ask Codex to run the parallel search and report which sources the live query returned and which it assigned to each group.

If the tool prompts for authentication again or cannot read the table, the [research skill](../skills/ai-radar-news/SKILL.md) keeps the existing cache. When it uses the cache, it reports the failed live read and the `synced_at` timestamp from `config/resources.json`. A complete successful live read refreshes that timestamp. If no usable cache is available after a failed live read, the skill uses open web discovery and reports that fallback.
