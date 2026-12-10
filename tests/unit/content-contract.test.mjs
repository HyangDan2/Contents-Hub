// Unit / contract tests: schemas, publication gate, generated catalogue.
// Run with `npm test` (node --test tests/unit).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, createValidator, loadDocuments, publicationCheck, referencedFiles, sha256File,
} from '../../scripts/lib/content.mjs';

const validator = createValidator();
const docs = loadDocuments();

test('every content document matches its JSON Schema', () => {
  assert.ok(docs.length >= 10, `expected documents, found ${docs.length}`);
  for (const { type, doc } of docs) {
    const result = validator.doc(type, doc);
    assert.ok(result.ok, `${doc.id}: ${result.errors.join('; ')}`);
  }
});

test('ids and slugs are unique', () => {
  const ids = new Set();
  const slugs = new Set();
  for (const { doc } of docs) {
    assert.ok(!ids.has(doc.id), `duplicate id ${doc.id}`);
    ids.add(doc.id);
    const slug = `${doc.type}:${doc.slug}`;
    assert.ok(!slugs.has(slug), `duplicate slug ${slug}`);
    slugs.add(slug);
  }
});

test('every relation and project reference resolves', () => {
  const ids = new Set(docs.map(({ doc }) => doc.id));
  for (const { doc } of docs) {
    for (const relation of doc.relations ?? []) {
      assert.ok(ids.has(relation.target_id), `${doc.id} → missing ${relation.target_id}`);
      assert.notEqual(relation.target_id, doc.id, `${doc.id} → self reference`);
    }
    if (doc.project_id) assert.ok(ids.has(doc.project_id), `${doc.id} → missing project ${doc.project_id}`);
    for (const work of doc.works ?? []) assert.ok(ids.has(work.work_id), `${doc.id} → missing work ${work.work_id}`);
  }
});

test('every referenced file exists and approved assets match their sha256', () => {
  for (const { doc } of docs) {
    for (const ref of referencedFiles(doc)) {
      const abs = join(ROOT, ref.path);
      assert.ok(existsSync(abs), `${doc.id}: missing ${ref.path}`);
    }
    for (const asset of doc.assets ?? []) {
      if (!asset.sha256) continue;
      assert.equal(sha256File(join(ROOT, asset.path)), asset.sha256, `${doc.id}: sha mismatch ${asset.asset_id}`);
    }
  }
});

test('publication gate: Public ∧ Published ∧ fixture=false', () => {
  const published = {
    visibility: 'Public',
    status: 'Published',
    fixture: false,
    cover: { path: 'https://hyangdan2.github.io/og-image.png', alt: 'cover' },
    assets: [],
    relations: [],
    tags: [],
  };
  assert.equal(publicationCheck(published, {}).ok, true);

  const approved = { ...published, status: 'Approved' };
  assert.equal(publicationCheck(approved, {}).ok, false);

  const privateItem = { ...published, visibility: 'Private' };
  assert.equal(publicationCheck(privateItem, {}).ok, false);

  const fixture = { ...published, fixture: true };
  assert.equal(publicationCheck(fixture, {}).ok, false);

  const signedAsset = { ...published, assets: [{ asset_id: 'a', kind: 'cut', status: 'approved', external_url: 'https://example.com/a.webp?token=1' }] };
  assert.equal(publicationCheck(signedAsset, {}).ok, false);
});

test('private records stay out of the public index', () => {
  const indexFile = join(ROOT, 'web', 'public', 'data', 'index.json');
  if (!existsSync(indexFile)) {
    // the index is a build artifact; only assert when it is present
    return;
  }
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  for (const item of index.items) {
    assert.equal(item.visibility, 'Public', `${item.id} leaked into the public index`);
    assert.equal(item.status, 'Published', `${item.id} leaked into the public index`);
  }
  const privateIds = docs.filter(({ doc }) => !publicationCheck(doc, {}).ok).map(({ doc }) => doc.id);
  for (const id of privateIds) {
    assert.ok(!index.items.some((item) => item.id === id), `${id} must not be public`);
  }
});

test('catalog.json matches the catalogue schema', () => {
  const file = join(ROOT, 'catalog.json');
  assert.ok(existsSync(file), 'catalog.json missing');
  const catalog = JSON.parse(readFileSync(file, 'utf8'));
  const result = validator.catalog(catalog);
  assert.ok(result.ok, result.errors.join('; '));
  assert.equal(catalog.audience, 'public');
  assert.equal(catalog.counts.total, catalog.items.length);
});

test('test fixtures never claim to be release content', () => {
  const fixtureDir = join(ROOT, 'tests', 'fixtures', 'content');
  if (!existsSync(fixtureDir)) return;
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
  const files = walk(fixtureDir).filter((file) => file.endsWith('.json'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(doc.fixture, true, `${file} must set fixture:true`);
  }
});
