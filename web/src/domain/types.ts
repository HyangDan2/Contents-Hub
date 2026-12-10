// Domain types mirrored from docs/CONTENT_SCHEMA.md and schemas/*.schema.json.
// The web app reads only generated JSON; it never talks to GitHub.

export type ContentType =
  | 'project'
  | 'novel'
  | 'character'
  | 'world'
  | 'story'
  | 'music'
  | 'motion'
  | 'production';

export type Status = 'Draft' | 'In Production' | 'Review' | 'Approved' | 'Published' | 'Archived';

export interface Cover {
  path: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  focal?: string;
}

export interface Asset {
  asset_id: string;
  kind: string;
  path?: string;
  external_url?: string;
  mime?: string;
  width?: number;
  height?: number;
  duration_sec?: number;
  bytes?: number;
  sha256?: string;
  status: 'approved' | 'experimental' | 'deprecated';
  version?: string;
  alt?: string;
  caption?: string;
}

export interface Relation {
  rel: string;
  target_id: string;
  version?: string;
  note?: string;
}

export interface Item {
  id: string;
  type: ContentType;
  slug: string;
  title: string;
  description: string;
  project_id: string | null;
  status: Status;
  visibility: 'Private' | 'Public';
  updated_at: string;
  cover: Cover | null;
  tags: string[];
  detail: string;
  published?: boolean;
}

export interface ProjectRecord {
  id: string;
  title: string;
  kind: string | null;
  counts: Record<string, number>;
  works: { id: string; type: ContentType; title: string; role: string }[];
}

export interface Catalog {
  schema_version: number;
  generated_at: string;
  audience: 'public' | 'internal';
  source: { repo: string; branch: string; commit: string; generator?: string };
  counts: { total: number; by_type: Record<string, number>; by_status: Record<string, number> };
  items: Item[];
  projects: ProjectRecord[];
}

export interface Summary {
  chapters?: number;
  episodes?: number;
  format?: string;
  duration_sec?: number;
  album?: string;
  track_number?: number | null;
  resolution?: { width: number; height: number } | null;
  approved_version?: string;
  places?: number;
  cast?: number;
  doc_type?: string;
  phase?: string;
  result?: string | null;
}

export interface ChapterRef {
  number: number;
  title: string;
  path: string;
  words?: number;
  status: Status;
  published_at?: string;
  published_url?: string;
}

export interface EpisodeRef {
  number: number;
  title: string;
  status: Status;
  cut_count?: number;
  cuts?: string[];
  published_url?: string;
  published_at?: string;
  storyboard_ref?: string;
  qa_ref?: string;
  prompt_refs?: string[];
}

export interface ContentDoc extends Omit<Item, 'detail'> {
  detail?: string;
  version: string;
  created_at: string;
  assets: Asset[];
  relations: Relation[];
  language?: string;
  authors?: { name: string; role: string; handle?: string }[];
  // type-specific extensions
  kind?: string;
  synopsis?: string;
  works?: { work_id: string; role: string; note?: string }[];
  leads?: string[];
  world_id?: string;
  roadmap?: { phase: string; status: string; note?: string }[];
  genre?: string[];
  word_count?: number;
  reader?: { mode: string; font_scale: number };
  serialization?: { state: string; started_at?: string; completed_at?: string };
  canon?: { pov?: string; timeline_note?: string; canonical_version?: string };
  chapters?: ChapterRef[];
  profile?: {
    name: string;
    name_en?: string;
    role: string;
    age?: string;
    gender?: string;
    height_cm?: number;
    affiliation?: string;
    appearance?: string;
    personality?: string;
    speech_style?: string;
  };
  appears_in?: { work_id: string; billing?: string; note?: string }[];
  sheets?: Record<string, string[]>;
  approved_version?: string;
  approved_asset_ids?: string[];
  prompt_ref?: string;
  consistency_rules?: string[];
  summary_path?: string;
  era?: string;
  rules?: string[];
  places?: { id: string; name: string; description?: string; asset_id?: string; map_url?: string }[];
  timeline?: { at: string; order?: number; event: string; work_id?: string }[];
  cast?: { character_id: string; relation?: string }[];
  format?: string;
  production_spec?: Record<string, number | string>;
  episodes?: EpisodeRef[];
  external?: Record<string, string | undefined>;
  publishing_cadence?: string;
  album?: string;
  album_id?: string;
  track_number?: number;
  duration_sec?: number;
  bpm?: number;
  musical_key?: string;
  lyrics?: { path?: string; lrc_path?: string; language?: string };
  credits?: { name: string; role: string }[];
  tools?: string[];
  fps?: number;
  resolution?: { width: number; height: number };
  video?: { provider: string; asset_id?: string; url?: string; project_ref?: string };
  poster_asset_id?: string;
  captions_path?: string;
  doc_type?: string;
  phase?: string;
  result?: string;
  gate?: string;
  evidence?: { label: string; path?: string; url?: string; sha256?: string }[];
  approvals?: { by: string; at: string; decision: string; note?: string }[];
  unverified?: string[];
}

export interface RelationView {
  rel: string;
  target_id: string;
  title: string | null;
  type: ContentType | null;
  status: Status | null;
  cover: Cover | null;
  note: string | null;
}

export interface Backlink {
  rel: string;
  source_id: string;
  title: string;
  type: ContentType;
  status: Status;
}

export interface Detail {
  schema_version: number;
  audience: 'public' | 'internal';
  generated_at: string;
  item: ContentDoc;
  relations: RelationView[];
  backlinks: Backlink[];
  project: { id: string; title: string; kind: string | null } | null;
}
