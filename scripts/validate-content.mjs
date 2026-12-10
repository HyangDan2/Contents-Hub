#!/usr/bin/env node
// validate-content.mjs — schema, identity, reference, asset and publication-boundary gate.
// Implements WO-CONTENTS-HUB-01 §6·§8·§9 rules C-1…C-8 (docs/CONTENT_SCHEMA.md §7).
import { existsSync } from 'node:fs';
import {
  createValidator, loadDocuments, referencedFiles, safeRepoPath, sha256File, publicationCheck,
  STATUSES, isHttpUrl, externalUrls, publicUrlProblem,
} from './lib/content.mjs';

const args = new Set(process.argv.slice(2));
const RELEASE = args.has('--release') || args.has('--strict');
const errors = [];
const warnings = [];
const notes = [];

const validator = createValidator();
const entries = loadDocuments();

if (entries.length === 0) {
  console.log('PASS — 0 document(s), 0 error(s). (content/ is empty)');
  process.exit(0);
}

const byId = new Map();
const slugByType = new Map();

for (const { type, path, doc } of entries) {
  const rel = path.replace(/^.*?repos\/Contents-Hub\//, '');
  // 1 · JSON Schema
  const schema = validator.doc(type, doc);
  if (!schema.ok) {
    for (const message of schema.errors) errors.push(`${doc.id ?? rel}: schema ${message}`);
  }
  if (doc.type !== type) errors.push(`${rel}: type "${doc.type}" does not match its folder "${type}"`);
  if (doc.source !== undefined) warnings.push(`${doc.id}: "source" is filled by the indexer; authors should leave it out`);
  // 2 · identity
  if (byId.has(doc.id)) errors.push(`C-5 duplicate id ${doc.id} (${byId.get(doc.id)}, ${rel})`);
  byId.set(doc.id, rel);
  const slugKey = `${doc.type}:${doc.slug}`;
  if (slugByType.has(slugKey)) errors.push(`C-5 duplicate slug ${doc.type}/${doc.slug}`);
  slugByType.set(slugKey, rel);
  // 3 · statuses & visibility
  if (!STATUSES.includes(doc.status)) errors.push(`${doc.id}: unknown status ${doc.status}`);
  if (doc.status === 'Published' && doc.visibility !== 'Public') errors.push(`C-2 ${doc.id}: Published but visibility=${doc.visibility}`);
  if (doc.fixture === true && RELEASE) errors.push(`C-4 ${doc.id}: fixture document present in a release build`);
  // 4 · assets on disk
  for (const ref of referencedFiles(doc)) {
    const abs = safeRepoPath(ref.path);
    if (!abs || !existsSync(abs)) {
      errors.push(`C-7 ${doc.id}: ${ref.label} path not found — ${ref.path}`);
      continue;
    }
    const asset = (doc.assets ?? []).find((a) => a.asset_id && ref.label === `asset:${a.asset_id}`);
    if (asset?.sha256 && sha256File(abs) !== asset.sha256) errors.push(`C-7 ${doc.id}: sha256 mismatch for ${asset.asset_id}`);
  }
  // 5 · external URLs
  for (const { url, label } of externalUrls(doc)) {
    const problem = publicUrlProblem(url);
    if (problem) errors.push(`P-4 ${doc.id}: ${label} ${problem} — ${url}`);
  }
  // 6 · production documents never publish
  if (doc.type === 'production' && doc.visibility !== 'Private') {
    errors.push(`P-6 ${doc.id}: production records must stay Private`);
  }
  // 7 · publication gate summary (soft)
  const gate = publicationCheck(doc, {});
  if (!gate.ok && doc.visibility === 'Public' && doc.status === 'Published') {
    errors.push(`P-1 ${doc.id}: marked public but not publishable — ${gate.reasons.join(', ')}`);
  } else if (!gate.ok) {
    notes.push(`${doc.id}: not in the public build (${gate.reasons.join(', ')})`);
  }
}

// C-6 / C-8 · references
for (const { doc } of entries) {
  for (const relation of doc.relations ?? []) {
    if (relation.target_id === doc.id) errors.push(`C-6 ${doc.id}: relation points at itself`);
    else if (!byId.has(relation.target_id)) errors.push(`C-6 ${doc.id}: relation target ${relation.target_id} not found`);
  }
  if (doc.project_id && !byId.has(doc.project_id)) errors.push(`C-8 ${doc.id}: project_id ${doc.project_id} not found`);
  for (const work of doc.works ?? []) {
    if (!byId.has(work.work_id)) errors.push(`C-6 ${doc.id}: work_id ${work.work_id} not found`);
  }
  for (const appear of doc.appears_in ?? []) {
    if (!byId.has(appear.work_id)) errors.push(`C-6 ${doc.id}: appears_in ${appear.work_id} not found`);
  }
  for (const chapter of doc.chapters ?? []) {
    if (chapter.published_url && !isHttpUrl(chapter.published_url)) errors.push(`${doc.id}: chapter ${chapter.number} published_url not https`);
  }
  if (doc.world_id && !byId.has(doc.world_id)) errors.push(`C-6 ${doc.id}: world_id ${doc.world_id} not found`);
  if (doc.project_id && !doc.project_id.startsWith('prj-')) errors.push(`${doc.id}: project_id must be prj-*`);
}

// report
const typeCounts = entries.reduce((acc, e) => ({ ...acc, [e.doc.type]: (acc[e.doc.type] ?? 0) + 1 }), {});
console.log(`documents: ${entries.length} (${Object.entries(typeCounts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
if (notes.length) {
  console.log(`not public (${notes.length}):`); 
  for (const note of notes) console.log(`  · ${note}`);
}
if (warnings.length) {
  console.log(`warnings (${warnings.length}):`);
  for (const warning of warnings) console.log(`  ! ${warning}`);
}
if (errors.length) {
  console.error(`FAIL — ${errors.length} error(s)`);
  for (const error of errors) console.error(`  ✗ ${error}`);
  process.exit(1);
}
console.log(`PASS — 0 error(s)${RELEASE ? ' (release mode)' : ''}`);
