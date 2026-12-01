import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imported = await import('../public/posture_snapshot.js');
const PS = imported.default || globalThis.PostureSnapshot;

test('populated posture renders counts, levels and hottest host', () => {
  const md = PS.snapshotMarkdown({ n: 4, mean: 62.5, levels: { CRITICAL: 1, HIGH: 2, LOW: 1 }, topIp: '203.0.113.7', topScore: 91, atIso: '2026-12-01T00:00:00Z' });
  assert.ok(md.includes('# Threat Posture Snapshot'));
  assert.ok(md.includes('- targets: 4'));
  assert.ok(md.includes('- mean score: 62.5'));
  assert.ok(md.includes('CRITICAL 1'));
  assert.ok(md.includes('203.0.113.7 (91)'));
});

test('empty and hostile inputs stay bounded and never throw', () => {
  const md = PS.snapshotMarkdown(null);
  assert.ok(typeof md === 'string' && md.includes('targets: 0'));
  const evil = PS.snapshotMarkdown({ n: 2, mean: NaN, levels: { '<img>': 9999999999 }, topIp: 'x'.repeat(500), topScore: 1e9, atIso: 'y' });
  assert.ok(evil.split('\n').every((l) => l.length <= 320));
  assert.ok(!evil.includes('<img>') || evil.length < 2000);
});

test('deck wires posture export with textContent-safe handlers', () => {
  for (const f of ['public/posture_snapshot.js', 'public/godseye_radar.js', 'public/index.html']) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), `missing ${f}`);
  }
  const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  for (const needle of ['posture_snapshot.js', 'btn-copy-posture', 'btn-download-posture', 'Copy Posture', 'Posture .md']) {
    assert.ok(html.includes(needle), `index.html missing: ${needle}`);
  }
  const js = fs.readFileSync(path.join(ROOT, 'public/godseye_radar.js'), 'utf8');
  for (const needle of ['buildPostureSnapshot', 'lastPosture', 'PostureSnapshot.snapshotMarkdown', 'posture-snapshot.md']) {
    assert.ok(js.includes(needle), `godseye_radar.js missing: ${needle}`);
  }
  const span = js.slice(js.indexOf('function buildPostureSnapshot'));
  assert.ok(!/\.innerHTML\s*=/.test(span.slice(0, 900)), 'snapshot path must not use innerHTML');
});
