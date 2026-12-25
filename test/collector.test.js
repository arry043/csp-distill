import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Distiller } from '../src/distill.js';

// Uses `php` from PATH, or the binary named by PHP_BINARY. Only talks to 127.0.0.1.
const php = process.env.PHP_BINARY || 'php';
const skip = spawnSync(php, ['-v']).status === 0 ? false : 'no php binary';
const script = fileURLToPath(new URL('../collector/csp-report.php', import.meta.url));

const freePort = () => new Promise((resolve) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});

test('collector passes php -l', { skip }, () => {
  assert.equal(spawnSync(php, ['-l', script]).status, 0);
});

test('collector writes lines that csp-distill reads', { skip }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'csp-distill-'));
  const log = join(dir, 'reports.ndjson');
  const port = await freePort();
  const url = `http://127.0.0.1:${port}/`;
  const server = spawn(php, ['-S', `127.0.0.1:${port}`, script], { env: { ...process.env, CSP_REPORT_LOG: log }, stdio: 'ignore' });
  t.after(() => {
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  });
  for (let i = 0; ; i++) {
    try {
      assert.equal((await fetch(url)).status, 405);
      break;
    } catch (e) {
      if (e.code === 'ERR_ASSERTION' || i > 50) throw e;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const post = async (type, body) => (await fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body })).status;
  const legacy = { 'csp-report': { 'document-uri': 'https://a.test/?token=secret', 'effective-directive': 'img-src', 'blocked-uri': 'https://x.test/a.png?k=secret' } };
  const modern = [{ type: 'csp-violation', url: 'https://a.test/', body: { documentURL: 'https://a.test/#secret', effectiveDirective: 'img-src', blockedURL: 'https://x.test/b' } }];

  assert.equal(await post('application/csp-report', JSON.stringify(legacy, null, 2)), 204);
  assert.equal(await post('application/reports+json', JSON.stringify(modern)), 204);
  assert.equal(await post('text/plain', '{}'), 415);
  assert.equal(await post('application/csp-report', '{nope'), 400);
  assert.equal(await post('application/csp-report', JSON.stringify('x'.repeat(70000))), 413);

  const written = readFileSync(log, 'utf8');
  assert.equal(written.trim().split('\n').length, 2);
  assert.doesNotMatch(written, /secret/);
  const d = new Distiller();
  written.trim().split('\n').forEach((l) => d.line(l));
  assert.equal(d.result().added[0].count, 2);
});
