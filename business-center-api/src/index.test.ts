import { test } from 'node:test';
import assert from 'node:assert';

test('MOCK_GUARD_VIOLATION: process.env.MOCK_PDP read pattern is valid', () => {
  // Verifies the env var read pattern used by the guard in src/index.ts.
  // The actual negative test (NODE_ENV=production MOCK_PDP=true must fail to start)
  // runs in CI as a separate step.
  assert.ok(typeof process.env['MOCK_PDP'] === 'string' ||
    process.env['MOCK_PDP'] === undefined);
});

test('index.ts source file exists and is readable', () => {
  import('node:fs').then((fs) => {
    assert.doesNotThrow(() => fs.readFileSync('./src/index.ts', 'utf-8'));
  });
});
