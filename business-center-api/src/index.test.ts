import { test } from 'node:test';
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import http from 'node:http';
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

test('production without MOCK_PDP starts and serves HTTP', async () => {
  const proc = spawn(process.execPath, ['dist/index.js'], {
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: 'pipe'
  });

  try {
    // Wait for server to start listening (poll HTTP endpoint)
    let response: string | null = null;
    for (let i = 0; i < 50; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      try {
        response = await new Promise<string>((resolve, reject) => {
          http.get(`http://localhost:${PORT}`, (res) => {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => resolve(data));
            res.on('error', reject);
          }).on('error', reject);
        });
        break;
      } catch {
        // Server not ready yet, retry
      }
    }

    assert.ok(response !== null, 'Server did not start listening within 5 seconds');
    const body = JSON.parse(response);
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.env, 'production');
    assert.strictEqual(body.mockPdp, false);
  } finally {
    proc.kill();
  }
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
