import { readSnapshot } from '../lib/daily-snapshot.js';

try {
  const [path, day] = process.argv.slice(2);
  console.log(JSON.stringify(readSnapshot(path, day)));
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Malformed snapshot JSON' : error.message);
  process.exitCode = 1;
}
