# Daily signals contract

Version: `1.0.0`. Machine-readable contract: [daily-signals.schema.json](../schemas/daily-signals.schema.json), using JSON Schema Draft 2020-12.

## Files and dates

Store one snapshot per research day in `data/daily/YYYY-MM-DD.json`. The filename must match `date`, interpreted in `America/Mexico_City`. `saved_at` is the UTC serialization timestamp; `news_date` is the event or announcement date. Source `accessed_on` records the local consultation date. Preserve existing snapshots; review changes explicitly before replacing one.

The capture date and serialization timestamp use four-digit years from `0001` to `9999`.

## Signal fields

- `id`: stable kebab-case identifier, unique within the snapshot; reuse it when tracking the same event on later days.
- `title`, `news_date`: identify the news item.
- `tags`: optional unique lowercase kebab-case labels for exact filtering in the Radar API.
- `sources` include identifiers, names, parseable HTTPS URLs with a host, primary/secondary classification, and consultation dates. Source identifiers must be unique within each signal. The ranking skips unusable URLs in existing captures when counting and filtering references.
- `evidence`: factual summary, references to that signal's source identifiers, and explicit limitations.
- `impact`: editorial assessment and level: `low`, `medium`, `medium_high`, or `high`. This is not a measured performance score.
- `action`: recommended next step. This snapshot contract records recommendations only, so `execution_status` is `not_executed`.
- `status.verification` uses `primary_source_confirmed` when at least one primary source is cited in `evidence.source_ids`. Use `secondary_sources_only` when primary confirmation remains pending. Record availability separately. Set `validation` to `not_independently_tested` for this contract and attribute vendor claims to the vendor.

## Validation and evolution

Validate files against the schema using a Draft 2020-12 validator with date, date-time, and URI format checks enabled. Also check filename/date agreement, unique signal/source identifiers, and that evidence references resolve within each signal; JSON Schema alone does not enforce these relationships.

Run `npm run save-daily -- --day YYYY-MM-DD` to validate a local snapshot and print its date and signal count. Future incompatible changes require a new contract version. The first snapshot preserves the five signals researched in the conversation; it does not represent an automated collector or exhaustive ranking.
