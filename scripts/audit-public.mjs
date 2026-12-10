#!/usr/bin/env node
// audit-public.mjs — artifact-level leak scan (PUBLICATION_POLICY §4, checks A-1…A-9).
// Runs against a built dist/ and against what the public index claims.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import {
  ROOT, loadDocuments, publicationCheck, walk,
} from './lib/content.mjs';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const distArg = args.indexOf('--dist');
const DIST = distArg >= 0 ? join(ROOT, args[distArg + 1]) : join(ROOT, 'web', 'dist');

const TEXT_EXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.map', '.webmanifest', '.lrc', '.md']);
const ALLOWED_HOSTS = ['hyangdan2.github.io', 'hd2lab.duckdns.org', 'gc.zgo.at', 'github.com', 'www.w3.org', 'schema.org'];

const findings = [];
const add = (code, file, detail, severity) => findings.push({ code, file, detail, severity });

if (!existsSync(DIST)) {
  console.error(`FAIL — dist not found: ${relative(ROOT, DIST)} (run the build first)`);
  process.exit(1);
}

const files = walk(DIST);
const textFiles = files.filter((f) => TEXT_EXT.has(extname(f)));

const A1 = [/\bghp_[A-Za-z0-9]{20,}/, /\bgithub_pat_[A-Za-z0-9_]{20,}/, /\bgho_[A-Za-z0-9]{20,}/, /\bghu_[A-Za-z0-9]{20,}/, /Authorization:\s*Bearer/i, /Bearer\s+[A-Za-z0-9._-]{20,}/];
// Host-shaped matches only: bundlers legitimately contain strings like 'http://localhost' as a
// URL base and identifiers such as `.local` — those are not internal hosts the artifact reaches.
// A bare "http://localhost" appears inside bundled libraries as a URL base; a reachable internal
// endpoint always carries a port or a path, so only those forms are treated as findings.
const A2 = [/\/\/localhost[:/]/, /\/\/127\.0\.0\.1[:/]/, /\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}[:/]/, /\/\/192\.168\.\d{1,3}\.\d{1,3}[:/]/, /\/\/[a-z0-9-]+\.local[:/]/];
const A3 = [/file:\/\//, /\/home\/[a-z]/i, /\/mnt\//, /[A-Z]:\\\\/, /\/workspace\//];
const A4 = [/\.env\b/, /BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY/, /private_key/i, /"password"\s*:/i, /password=/i];
const A5 = [/production\/workorders/, /production\/prompts/, /production\/storyboards/, /production\/qa\b/, /production\/releases/, /WO-CONTENTS-HUB/];

for (const file of textFiles) {
  const rel = relative(DIST, file);
  const text = readFileSync(file, 'utf8');
  const scan = (patterns, code, severity) => {
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) add(code, rel, `matched ${pattern} → "${match[0].slice(0, 60)}"`, severity);
    }
  };
  scan(A1, 'A-1', 'fail');
  scan(A3, 'A-3', 'fail');
  scan(A5, 'A-5', 'fail');
  scan(A2, 'A-2', 'strict');
  scan(A4, 'A-4', 'strict');

  // A-2 refinement: duckdns is allowed only for the two public services
  if (text.includes('duckdns')) {
    for (const m of text.matchAll(/https?:\/\/[A-Za-z0-9.-]*duckdns\.org[^\s"'<>)]*/g)) {
      if (!/^https:\/\/hd2lab\.duckdns\.org\/(stories|sona)\//.test(m[0])) {
        add('A-2', rel, `duckdns host outside /stories|/sona → ${m[0]}`, 'strict');
      }
    }
  }

  // A-9 external hosts (HTML and JSON only: the JS bundle also carries framework URLs)
  if (extname(file) === '.html' || extname(file) === '.json') {
    for (const m of text.matchAll(/https?:\/\/([A-Za-z0-9.-]+)[^\s"'<>)]*/g)) {
      const host = m[1];
      if (!ALLOWED_HOSTS.includes(host)) add('A-9', rel, `external host not allow-listed → ${m[0].slice(0, 90)}`, 'strict');
    }
  }
}

// A-8 sourcemaps
for (const file of files) {
  if (file.endsWith('.map')) add('A-8', relative(DIST, file), 'source map shipped in the artifact', 'strict');
}

// A-6 / A-7 — the shipped index itself
const indexFile = join(DIST, 'data', 'index.json');
let publicIds = new Set();
if (!existsSync(indexFile)) {
  add('A-6', 'data/index.json', 'public index missing from the artifact', 'fail');
} else {
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  for (const item of index.items ?? []) {
    publicIds.add(item.id);
    if (item.visibility !== 'Public') add('A-6', 'data/index.json', `${item.id} has visibility=${item.visibility}`, 'fail');
    if (item.status !== 'Published') add('A-6', 'data/index.json', `${item.id} has status=${item.status}`, 'fail');
  }
  if ((index.source?.commit ?? '').length < 7) add('A-6', 'data/index.json', 'source.commit is not a real commit', 'strict');
  // item detail files must agree with the index
  const itemsDir = join(DIST, 'data', 'items');
  if (existsSync(itemsDir)) {
    for (const file of readdirSync(itemsDir)) {
      if (!file.endsWith('.json')) continue;
      const detail = JSON.parse(readFileSync(join(itemsDir, file), 'utf8'));
      const doc = detail.item ?? {};
      if (doc.fixture === true) add('A-7', `data/items/${file}`, 'fixture document in the public build', 'fail');
      if (doc.visibility !== 'Public' || doc.status !== 'Published') {
        add('A-6', `data/items/${file}`, `detail leaks ${doc.id} (${doc.visibility}/${doc.status})`, 'fail');
      }
    }
  }
}

// Private identifiers must not appear anywhere in the artifact
const entries = loadDocuments();
const privateIds = entries.filter((e) => !publicationCheck(e.doc, {}).ok).map((e) => e.doc.id);
for (const id of privateIds) {
  for (const file of textFiles) {
    const rel = relative(DIST, file);
    if (readFileSync(file, 'utf8').includes(id)) add('A-6', rel, `private item id "${id}" appears in the public artifact`, 'fail');
  }
}
if (existsSync(join(DIST, 'data', '_private'))) add('A-6', 'data/_private', 'internal preview index shipped in the public artifact', 'fail');

// report
const failed = findings.filter((f) => f.severity === 'fail');
const strictOnly = findings.filter((f) => f.severity === 'strict');
const date = new Date().toISOString().slice(0, 10);
const report = [
  '# Public artifact audit',
  '',
  `- date: ${date}`,
  `- artifact: \`${relative(ROOT, DIST)}\``,
  `- files scanned: ${textFiles.length} text / ${files.length} total`,
  `- public items: ${publicIds.size}`,
  `- mode: ${strict ? 'strict' : 'default'}`,
  '',
  `## Result: ${failed.length ? 'FAIL' : 'PASS'}`,
  '',
  `- fail findings: ${failed.length}`,
  `- strict findings: ${strictOnly.length}`,
  `- private ids checked: ${privateIds.length ? privateIds.map((i) => `\`${i}\``).join(', ') : 'none'}`,
  '',
  '## Checks',
  '',
  '| code | check | outcome |',
  '| --- | --- | --- |',
  ...[
    ['A-1', 'tokens / bearer headers', 'A-1'],
    ['A-2', 'internal hosts', 'A-2'],
    ['A-3', 'absolute file paths', 'A-3'],
    ['A-4', 'secret words', 'A-4'],
    ['A-5', 'production/ paths', 'A-5'],
    ['A-6', 'private / non-published items', 'A-6'],
    ['A-7', 'fixtures', 'A-7'],
    ['A-8', 'source maps', 'A-8'],
    ['A-9', 'external hosts', 'A-9'],
  ].map(([code, label, key]) => {
    const hits = findings.filter((f) => f.code === key);
    return `| ${code} | ${label} | ${hits.length ? `${hits.length} hit(s)` : 'clean'} |`;
  }),
  '',
  findings.length ? '## Findings' : '## Findings\n\n- none',
  '',
  ...findings.map((f) => `- [${f.code}/${f.severity}] \`${f.file}\` — ${f.detail}`),
  '',
].join('\n');
mkdirSync(join(ROOT, 'docs', 'qa'), { recursive: true });
writeFileSync(join(ROOT, 'docs', 'qa', `audit-${date}.md`), report);

console.log(`audit: ${files.length} files, public items ${publicIds.size}, ${failed.length} fail / ${strictOnly.length} strict finding(s)`);
for (const f of findings) console.log(`  ${f.severity === 'fail' ? '✗' : '!'} [${f.code}] ${f.file} — ${f.detail}`);

if (failed.length || (strict && strictOnly.length)) {
  console.error(`FAIL — public artifact audit (${strict ? 'strict' : 'default'} mode)`);
  process.exit(1);
}
console.log('PASS — public artifact audit');
