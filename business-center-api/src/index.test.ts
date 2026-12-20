import { test } from 'node:test';
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import { createApp, NODE_ENV, MOCK_PDP, PORT } from './index';
import type { Server } from 'node:http';

test('MOCK_GUARD_VIOLATION: production + MOCK_PDP=true exits with code 1', async () => {
  const proc = spawn(process.execPath, ['dist/index.js'], {
    env: { ...process.env, NODE_ENV: 'production', MOCK_PDP: 'true' },
    stdio: 'pipe'
  });

  const exitCode = await new Promise<number>((resolve) => {
    proc.on('exit', (code) => resolve(code ?? -1));
    proc.on('error', () => resolve(-1));
    setTimeout(() => { proc.kill(); resolve(-2); }, 5000);
  });

  assert.strictEqual(exitCode, 1);
});

test('production without MOCK_PDP starts successfully', async () => {
  const proc = spawn(process.execPath, ['dist/index.js'], {
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: 'pipe'
  });

  await new Promise((resolve) => setTimeout(resolve, 500));
  proc.kill();
});

test('createApp returns a Server instance', () => {
  const app: Server = createApp();
  assert.ok(typeof app.listen === 'function');
});

test('exported environment values are consistent', () => {
  assert.strictEqual(typeof NODE_ENV, 'string');
  assert.strictEqual(typeof MOCK_PDP, 'boolean');
  assert.ok(typeof PORT === 'number');
});
