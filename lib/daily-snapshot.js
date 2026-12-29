import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import schema from '../schemas/daily-signals.schema.json' with { type: 'json' };

const ajv = new Ajv2020();
addFormats(ajv);
const matchesSchema = ajv.compile(schema);
const matchesDay = ajv.compile(schema.properties.date);
const mexicoCityDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: schema.properties.timezone.const,
  dateStyle: 'short',
});

export function today() {
  return mexicoCityDate.format(new Date());
}

export function validateDay(day) {
  if (!matchesDay(day)) throw new Error('day must be a valid YYYY-MM-DD date');
  return day;
}

export function validateSnapshot(snapshot) {
  if (!matchesSchema(snapshot)) {
    const { instancePath, message } = matchesSchema.errors[0];
    throw new Error(`${instancePath || 'snapshot'} ${message}`);
  }

  const signalIds = new Set();
  for (const [index, signal] of snapshot.signals.entries()) {
    const path = `/signals/${index}`;
    if (signalIds.has(signal.id)) throw new Error(`${path}/id duplicates a signal ID`);
    signalIds.add(signal.id);

    const sourceIds = new Set(signal.sources.map(source => source.id));
    if (sourceIds.size !== signal.sources.length) {
      throw new Error(`${path}/sources contains duplicate source IDs`);
    }

    for (const sourceId of signal.evidence.source_ids) {
      if (!sourceIds.has(sourceId)) {
        throw new Error(`${path}/evidence/source_ids refers to a missing source`);
      }
    }
  }
  return snapshot;
}

export function readSnapshot(path, day) {
  const bytes = readFileSync(path);
  const snapshot = validateSnapshot(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  if (snapshot.date !== day) throw new Error('snapshot date does not match the filename');
  return snapshot;
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value).sort().map(
      key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`,
    );
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

export function snapshotFingerprint({ saved_at, ...content }) {
  return createHash('sha256').update(canonicalJson(content)).digest('hex');
}
