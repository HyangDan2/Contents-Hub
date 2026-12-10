// Shared content-pipeline helpers for HD²LAB Contents Hub.
// Reads content/, loads the JSON Schema contract and applies the WO-CONTENTS-HUB-01 rules.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CONTENT_DIR = join(ROOT, 'content');
export const SCHEMA_DIR = join(ROOT, 'schemas');
export const PUBLIC_DATA = join(ROOT, 'web', 'public', 'data');
export const PUBLIC_CONTENT = join(ROOT, 'web', 'public', 'content');

export const TYPES = ['project', 'novel', 'character', 'world', 'story', 'music', 'motion', 'production'];
export const TYPE_DIR = {
  project: 'projects', novel: 'novels', character: 'characters', world: 'worlds',
  story: 'stories', music: 'music', motion: 'motion', production: 'production',
};
export const FILE_NAME = {
  project: 'project.json', novel: 'novel.json', character: 'character.json', world: 'world.json',
  story: 'story.json', music: 'music.json', motion: 'motion.json', production: 'production.json',
};
export const STATUSES = ['Draft', 'In Production', 'Review', 'Approved', 'Published', 'Archived'];

/** Build one Ajv instance over schemas/*.schema.json (2020-12, cross-file $ref). */
export function createValidator() {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: true });
  addFormats(ajv);
  const files = readdirSync(SCHEMA_DIR).filter((f) => f.endsWith('.schema.json'));
  for (const file of files) {
    ajv.addSchema(JSON.parse(readFileSync(join(SCHEMA_DIR, file), 'utf8')));
  }
  const base = 'https://contents.hd2lab.local/schemas';
  return {
    doc(type, value) {
      const validate = ajv.getSchema(`${base}/${type}.schema.json`);
      const ok = validate(value);
      return { ok, errors: ok ? [] : (validate.errors ?? []).map(formatAjvError) };
    },
    catalog(value) {
      const validate = ajv.getSchema(`${base}/catalog.schema.json`);
      const ok = validate(value);
      return { ok, errors: ok ? [] : (validate.errors ?? []).map(formatAjvError) };
    },
  };
}

function formatAjvError(e) {
  const where = e.instancePath || '/';
  return `${where} ${e.message}${e.params && Object.keys(e.params).length ? ` (${JSON.stringify(e.params)})` : ''}`;
}

export function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** Load every content document from content/<type>/<id>/<type>.json (plus content/production/*.json). */
export function loadDocuments() {
  const docs = [];
  for (const type of TYPES) {
    const root = join(CONTENT_DIR, TYPE_DIR[type]);
    if (!existsSync(root)) continue;
    if (type === 'production') {
      for (const entry of readdirSync(root, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
        const path = join(root, entry.name);
        docs.push({ type, path, doc: JSON.parse(readFileSync(path, 'utf8')) });
      }
      continue;
    }
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = join(root, entry.name);
      const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
      const expected = FILE_NAME[type];
      const file = files.includes(expected) ? expected : files[0];
      if (!file) continue;
      const path = join(dir, file);
      docs.push({ type, path, doc: JSON.parse(readFileSync(path, 'utf8')) });
    }
  }
  return docs.sort((a, b) => (a.doc.type === b.doc.type ? a.doc.id.localeCompare(b.doc.id) : a.doc.type.localeCompare(b.doc.type)));
}

export function sha256File(path) {
  const h = createHash('sha256');
  h.update(readFileSync(path));
  return h.digest('hex');
}

export function byteSize(path) {
  try {
    return statSync(path).size;
  } catch {
    return null;
  }
}

export function isHttpUrl(value) {
  return typeof value === 'string' && /^https:\/\//i.test(value);
}

/** A public URL must be plain https: no signed query, no credentials, no fragments with tokens. */
export function publicUrlProblem(url) {
  if (!isHttpUrl(url)) return 'not https';
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return 'unparsable url';
  }
  if (parsed.username || parsed.password) return 'credentials in url';
  const bad = ['token', 'signature', 'sig', 'expires', 'x-amz-signature', 'key', 'auth'];
  for (const [key] of parsed.searchParams) {
    if (bad.includes(key.toLowerCase())) return `signed parameter "${key}"`;
  }
  return null;
}

/** Repo-relative path -> absolute, refusing escapes outside the repository. */
export function safeRepoPath(relPath) {
  const abs = resolve(ROOT, relPath);
  if (!abs.startsWith(ROOT)) return null;
  return abs;
}

/** Every file a document points at (assets, chapters, lyrics, summary, cover). */
export function referencedFiles(doc) {
  const refs = [];
  const push = (path, label) => {
    if (typeof path === 'string' && path && !isHttpUrl(path)) refs.push({ path, label });
  };
  if (doc.cover) push(doc.cover.path, 'cover');
  for (const asset of doc.assets ?? []) push(asset.path, `asset:${asset.asset_id}`);
  for (const chapter of doc.chapters ?? []) push(chapter.path, `chapter:${chapter.number}`);
  if (doc.summary_path) push(doc.summary_path, 'summary_path');
  if (doc.lyrics) {
    push(doc.lyrics.path, 'lyrics.path');
    push(doc.lyrics.lrc_path, 'lyrics.lrc_path');
  }
  if (doc.captions_path) push(doc.captions_path, 'captions_path');
  return refs;
}

export function externalUrls(doc) {
  const urls = [];
  const push = (url, label) => {
    if (typeof url === 'string' && url) urls.push({ url, label });
  };
  if (doc.cover && isHttpUrl(doc.cover.path)) push(doc.cover.path, 'cover');
  for (const asset of doc.assets ?? []) push(asset.external_url, `asset:${asset.asset_id}`);
  for (const chapter of doc.chapters ?? []) push(chapter.published_url, `chapter:${chapter.number}`);
  for (const episode of doc.episodes ?? []) push(episode.published_url, `episode:${episode.number}`);
  if (doc.external) {
    push(doc.external.work_url, 'external.work_url');
    push(doc.external.audio_url, 'external.audio_url');
    push(doc.external.cover_url, 'external.cover_url');
    push(doc.external.lyrics_url, 'external.lyrics_url');
    push(doc.external.player_url, 'external.player_url');
  }
  if (doc.video) push(doc.video.url, 'video.url');
  if (doc.places) for (const place of doc.places) push(place.map_url, `place:${place.id}`);
  return urls.filter((u) => u.url);
}

/** Publication gate: Public ∧ Published ∧ fixture=false ∧ every public asset valid. */
export function publicationCheck(doc, ctx) {
  const reasons = [];
  if (doc.fixture === true) reasons.push('fixture:true');
  if (doc.visibility !== 'Public') reasons.push(`visibility:${doc.visibility}`);
  if (doc.status !== 'Published') reasons.push(`status:${doc.status}`);
  for (const ref of referencedFiles(doc)) {
    const abs = safeRepoPath(ref.path);
    if (!abs || !existsSync(abs)) reasons.push(`missing file ${ref.path} (${ref.label})`);
  }
  for (const asset of doc.assets ?? []) {
    if (asset.status === 'deprecated') reasons.push(`deprecated asset ${asset.asset_id}`);
    if (asset.external_url) {
      const problem = publicUrlProblem(asset.external_url);
      if (problem) reasons.push(`asset ${asset.asset_id}: ${problem}`);
    }
  }
  for (const { url, label } of externalUrls(doc)) {
    const problem = publicUrlProblem(url);
    if (problem) reasons.push(`${label}: ${problem}`);
  }
  if (doc.cover && isHttpUrl(doc.cover.path)) {
    const problem = publicUrlProblem(doc.cover.path);
    if (problem) reasons.push(`cover: ${problem}`);
  }
  // C-3: a Published record must point at a real public surface (URL or local asset).
  if (doc.status === 'Published') {
    const hasUrl = externalUrls(doc).length > 0;
    const hasLocal = referencedFiles(doc).some((ref) => existsSync(safeRepoPath(ref.path) ?? ''));
    if (!hasUrl && !hasLocal) reasons.push('published without public url or asset');
  }
  void ctx;
  return { ok: reasons.length === 0, reasons };
}

export const TYPE_LABEL = {
  project: 'Project', novel: 'Novel', character: 'Character', world: 'World',
  story: 'Story', music: 'Music', motion: 'Motion', production: 'Production',
};

export { relative };
