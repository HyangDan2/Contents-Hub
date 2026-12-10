#!/usr/bin/env node
// build-content-index.mjs — content/ → web/public/data (+ public content copies) + catalog.json.
// The publication decision happens here and only here (PUBLICATION_POLICY P-2).
import {
  existsSync, mkdirSync, rmSync, copyFileSync, writeFileSync, readFileSync, statSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import {
  ROOT, PUBLIC_DATA, PUBLIC_CONTENT, loadDocuments, createValidator, publicationCheck,
  referencedFiles, safeRepoPath,
} from './lib/content.mjs';

const args = new Set(process.argv.slice(2));
const PUBLIC_ONLY = args.has('--public-only');
const RELEASE = PUBLIC_ONLY || args.has('--release');
const NOW = new Date().toISOString().replace(/\.\d{3}Z$/, '+00:00');

function gitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim();
  } catch {
    return '0000000';
  }
}

const validator = createValidator();
const entries = loadDocuments();
const byId = new Map(entries.map((e) => [e.doc.id, e]));

const warnings = [];
for (const entry of entries) {
  const schema = validator.doc(entry.doc.type, entry.doc);
  if (!schema.ok) {
    // The indexer refuses to build from documents that violate the contract.
    console.error(`FAIL — ${entry.doc.id} violates schemas/${entry.doc.type}.schema.json`);
    for (const error of schema.errors) console.error(`  ✗ ${error}`);
    process.exit(1);
  }
  if (entry.doc.fixture === true && RELEASE) {
    console.error(`FAIL — fixture document ${entry.doc.id} present in a release build`);
    process.exit(1);
  }
}

// 1 · decide publication for every document (single decision point)
const gate = new Map();
for (const entry of entries) {
  gate.set(entry.doc.id, publicationCheck(entry.doc, {}));
}
const publicIds = new Set([...gate].filter(([, g]) => g.ok).map(([id]) => id));

// 2 · build records
function record(doc, audience) {
  const published = publicIds.has(doc.id);
  const projectOk = doc.project_id ? (audience === 'internal' || publicIds.has(doc.project_id)) : false;
  const cover = doc.cover
    ? { path: doc.cover.path, alt: doc.cover.alt, width: doc.cover.width ?? null, height: doc.cover.height ?? null }
    : null;
  const base = {
    id: doc.id,
    type: doc.type,
    slug: doc.slug,
    title: doc.title,
    description: doc.description,
    project_id: projectOk ? doc.project_id : null,
    status: doc.status,
    visibility: doc.visibility,
    updated_at: doc.updated_at,
    cover,
    tags: doc.tags ?? [],
    detail: `data/items/${doc.id}.json`,
  };
  if (!published) base.published = false;
  return base;
}

/** Card-level numbers (not part of schemas/catalog.schema.json, which is closed). */
function summaryOf(doc) {
  if (doc.type === 'novel') return { chapters: (doc.chapters ?? []).length };
  if (doc.type === 'story') return { episodes: (doc.episodes ?? []).length, format: doc.format };
  if (doc.type === 'music') return { duration_sec: doc.duration_sec, album: doc.album, track_number: doc.track_number ?? null };
  if (doc.type === 'motion') return { duration_sec: doc.duration_sec, resolution: doc.resolution ?? null };
  if (doc.type === 'character') return { approved_version: doc.approved_version ?? '' };
  if (doc.type === 'world') return { places: (doc.places ?? []).length, cast: (doc.cast ?? []).length };
  if (doc.type === 'production') return { doc_type: doc.doc_type, phase: doc.phase, result: doc.result ?? null };
  return {};
}

/**
 * Public detail documents must not carry the identifier of a private record (P-1 §3.1):
 * a filtered relation list is not enough when the document's own fields point at it.
 */
function sanitizeForPublic(doc) {
  const clone = structuredClone(doc);
  clone.relations = (clone.relations ?? []).filter((relation) => publicIds.has(relation.target_id));
  if (clone.project_id && !publicIds.has(clone.project_id)) clone.project_id = null;
  if (clone.world_id && !publicIds.has(clone.world_id)) delete clone.world_id;
  if (Array.isArray(clone.leads)) clone.leads = clone.leads.filter((id) => publicIds.has(id));
  if (Array.isArray(clone.works)) clone.works = clone.works.filter((work) => publicIds.has(work.work_id));
  if (Array.isArray(clone.appears_in)) clone.appears_in = clone.appears_in.filter((entry) => publicIds.has(entry.work_id));
  if (Array.isArray(clone.cast)) clone.cast = clone.cast.filter((entry) => publicIds.has(entry.character_id));
  if (Array.isArray(clone.timeline)) {
    clone.timeline = clone.timeline.map((entry) => {
      if (entry.work_id && !publicIds.has(entry.work_id)) {
        const { work_id: _drop, ...rest } = entry;
        return rest;
      }
      return entry;
    });
  }
  return clone;
}

function detailRecord(doc, audience) {
  const visibleRelations = (doc.relations ?? []).filter((r) => audience === 'internal' || publicIds.has(r.target_id));
  const relations = visibleRelations.map((r) => {
    const target = byId.get(r.target_id);
    return {
      rel: r.rel,
      target_id: r.target_id,
      title: target?.doc.title ?? null,
      type: target?.doc.type ?? null,
      status: target?.doc.status ?? null,
      cover: target?.doc.cover ?? null,
      note: r.note ?? null,
    };
  });
  const backlinks = entries
    .filter((e) => audience === 'internal' || publicIds.has(e.doc.id))
    .flatMap((e) => (e.doc.relations ?? []).filter((r) => r.target_id === doc.id).map((r) => ({
      rel: r.rel, source_id: e.doc.id, title: e.doc.title, type: e.doc.type, status: e.doc.status,
    })));
  const project = doc.project_id && byId.get(doc.project_id) && (audience === 'internal' || publicIds.has(doc.project_id))
    ? { id: doc.project_id, title: byId.get(doc.project_id).doc.title, kind: byId.get(doc.project_id).doc.kind ?? null }
    : null;
  return {
    schema_version: 1,
    audience,
    generated_at: NOW,
    item: audience === 'public' ? sanitizeForPublic(doc) : doc,
    relations,
    backlinks,
    project,
  };
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

function copyReferenced(doc) {
  for (const ref of referencedFiles(doc)) {
    const src = safeRepoPath(ref.path);
    if (!src || !existsSync(src)) continue;
    const dest = join(ROOT, 'web', 'public', ref.path);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(src, dest);
  }
}

function buildIndex(audience) {
  const included = entries.filter((e) => audience === 'internal' || publicIds.has(e.doc.id));
  const items = included.map((e) => record(e.doc, audience))
    .sort((a, b) => (a.type === b.type ? a.title.localeCompare(b.title, 'ko') : a.type.localeCompare(b.type)));
  const byType = {};
  const byStatus = {};
  for (const item of items) {
    byType[item.type] = (byType[item.type] ?? 0) + 1;
    byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;
  }
  const projectMap = new Map();
  for (const e of included) {
    if (e.doc.type !== 'project') continue;
    projectMap.set(e.doc.id, {
      id: e.doc.id,
      title: e.doc.title,
      kind: e.doc.kind ?? null,
      counts: {},
      works: [],
    });
  }
  for (const item of items) {
    if (!item.project_id || !projectMap.has(item.project_id)) continue;
    projectMap.get(item.project_id).counts[item.type] = (projectMap.get(item.project_id).counts[item.type] ?? 0) + 1;
  }
  for (const e of included) {
    if (e.doc.type !== 'project') continue;
    const project = projectMap.get(e.doc.id);
    for (const work of e.doc.works ?? []) {
      const target = byId.get(work.work_id);
      const visible = target && (audience === 'internal' || publicIds.has(target.doc.id));
      if (!visible) continue;
      project.works.push({ id: target.doc.id, type: target.doc.type, title: target.doc.title, role: work.role });
    }
  }
  const projects = [...projectMap.values()].sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return {
    schema_version: 1,
    generated_at: NOW,
    audience,
    source: {
      repo: 'HyangDan2/Contents-Hub',
      branch: 'main',
      commit: gitCommit(),
      generator: 'build-content-index/1',
    },
    counts: { total: items.length, by_type: byType, by_status: byStatus },
    items,
    projects,
  };
}

// 3 · clean outputs (no stale private files can survive a public build)
rmSync(PUBLIC_DATA, { recursive: true, force: true });
rmSync(PUBLIC_CONTENT, { recursive: true, force: true });
mkdirSync(PUBLIC_DATA, { recursive: true });

const publicIndex = buildIndex('public');
const check = validator.catalog(publicIndex);
if (!check.ok) {
  console.error('FAIL — generated index does not match schemas/catalog.schema.json');
  for (const error of check.errors) console.error(`  ✗ ${error}`);
  process.exit(1);
}
writeJson(join(PUBLIC_DATA, 'index.json'), publicIndex);
const publicSummaries = {};
for (const entry of entries) if (publicIds.has(entry.doc.id)) publicSummaries[entry.doc.id] = summaryOf(entry.doc);
writeJson(join(PUBLIC_DATA, 'summaries.json'), publicSummaries);
for (const entry of entries) {
  if (!publicIds.has(entry.doc.id)) continue;
  writeJson(join(PUBLIC_DATA, 'items', `${entry.doc.id}.json`), detailRecord(entry.doc, 'public'));
  copyReferenced(entry.doc);
}
writeJson(join(ROOT, 'catalog.json'), publicIndex);

let internalCount = 0;
if (!PUBLIC_ONLY) {
  const internalIndex = buildIndex('internal');
  writeJson(join(PUBLIC_DATA, '_private', 'index.json'), internalIndex);
  const internalSummaries = {};
  for (const entry of entries) internalSummaries[entry.doc.id] = summaryOf(entry.doc);
  writeJson(join(PUBLIC_DATA, '_private', 'summaries.json'), internalSummaries);
  for (const entry of entries) {
    writeJson(join(PUBLIC_DATA, '_private', 'items', `${entry.doc.id}.json`), detailRecord(entry.doc, 'internal'));
    copyReferenced(entry.doc);
  }
  internalCount = internalIndex.counts.total;
}

// 4 · gate report
const excluded = entries.filter((e) => !publicIds.has(e.doc.id));
const report = [
  '# Content index report',
  '',
  `- generated_at: ${NOW}`,
  `- commit: ${gitCommit()}`,
  `- audience: ${PUBLIC_ONLY ? 'public (release)' : 'public + internal preview'}`,
  `- documents: ${entries.length}`,
  `- public items: ${publicIndex.counts.total}`,
  `- internal items: ${PUBLIC_ONLY ? 'not generated' : internalCount}`,
  '',
  '## Public counts',
  '',
  `- by_type: ${JSON.stringify(publicIndex.counts.by_type)}`,
  `- by_status: ${JSON.stringify(publicIndex.counts.by_status)}`,
  '',
  '## Excluded from the public build',
  '',
  '| id | type | status | visibility | reason |',
  '| --- | --- | --- | --- | --- |',
  ...excluded.map((e) => `| \`${e.doc.id}\` | ${e.doc.type} | ${e.doc.status} | ${e.doc.visibility} | ${(gate.get(e.doc.id)?.reasons ?? []).join(', ') || 'not public'} |`),
  '',
  warnings.length ? `## Warnings\n\n${warnings.map((w) => `- ${w}`).join('\n')}` : '## Warnings\n\n- none',
  '',
].join('\n');
mkdirSync(join(ROOT, 'docs', 'qa'), { recursive: true });
writeFileSync(join(ROOT, 'docs', 'qa', 'index-report.md'), report);

const bytes = (p) => {
  try {
    return statSync(p).size;
  } catch {
    return 0;
  }
};
console.log(`index: public ${publicIndex.counts.total} items / ${publicIndex.projects.length} projects, ` +
  `${PUBLIC_ONLY ? 'internal preview skipped' : `internal ${internalCount} items`}`);
console.log(`catalog.json ${bytes(join(ROOT, 'catalog.json'))} B · web/public/data ${bytes(join(PUBLIC_DATA, 'index.json'))} B`);
console.log(`public by_type ${JSON.stringify(publicIndex.counts.by_type)}`);

