// Zod mirrors of the generated index contract (schemas/catalog.schema.json).
// A payload that fails here is a build defect, not a user error: the app shows the
// "Data contract error" workspace instead of rendering half-true numbers.
import { z } from 'zod';

export const coverSchema = z
  .object({
    path: z.string().min(1),
    alt: z.string().min(1),
    width: z.number().nullable().optional(),
    height: z.number().nullable().optional(),
    focal: z.string().optional(),
  })
  .nullable();

export const itemSchema = z.object({
  id: z.string().min(3),
  type: z.enum(['project', 'novel', 'character', 'world', 'story', 'music', 'motion', 'production']),
  slug: z.string().min(2),
  title: z.string().min(1),
  description: z.string().optional().default(''),
  project_id: z.string().nullable(),
  status: z.enum(['Draft', 'In Production', 'Review', 'Approved', 'Published', 'Archived']),
  visibility: z.enum(['Private', 'Public']),
  updated_at: z.string().min(4),
  cover: coverSchema,
  tags: z.array(z.string()).default([]),
  detail: z.string().min(1),
  published: z.boolean().optional(),
});

export const projectSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.string().nullable(),
  counts: z.record(z.string(), z.number()).default({}),
  works: z
    .array(z.object({ id: z.string(), type: z.string(), title: z.string(), role: z.string() }))
    .default([]),
});

export const catalogSchema = z.object({
  schema_version: z.number(),
  generated_at: z.string(),
  audience: z.enum(['public', 'internal']),
  source: z.object({
    repo: z.string(),
    branch: z.string(),
    commit: z.string(),
    generator: z.string().optional(),
  }),
  counts: z.object({
    total: z.number(),
    by_type: z.record(z.string(), z.number()),
    by_status: z.record(z.string(), z.number()),
  }),
  items: z.array(itemSchema),
  projects: z.array(projectSchema),
});

// A detail document carries the full content document (no index-only "detail" field).
export const contentDocSchema = z
  .object({
    id: z.string().min(3),
    type: z.enum(['project', 'novel', 'character', 'world', 'story', 'music', 'motion', 'production']),
    slug: z.string().min(2),
    title: z.string().min(1),
    description: z.string().optional().default(''),
    project_id: z.string().nullable(),
    status: z.enum(['Draft', 'In Production', 'Review', 'Approved', 'Published', 'Archived']),
    visibility: z.enum(['Private', 'Public']),
    updated_at: z.string().min(4),
    cover: coverSchema,
    tags: z.array(z.string()).default([]),
  })
  .passthrough();

export const detailSchema = z.object({
  schema_version: z.number(),
  audience: z.enum(['public', 'internal']),
  generated_at: z.string(),
  item: contentDocSchema,
  relations: z
    .array(
      z.object({
        rel: z.string(),
        target_id: z.string(),
        title: z.string().nullable(),
        type: z.string().nullable(),
        status: z.string().nullable(),
        cover: coverSchema,
        note: z.string().nullable(),
      }),
    )
    .default([]),
  backlinks: z
    .array(
      z.object({
        rel: z.string(),
        source_id: z.string(),
        title: z.string(),
        type: z.string(),
        status: z.string(),
      }),
    )
    .default([]),
  project: z.object({ id: z.string(), title: z.string(), kind: z.string().nullable() }).nullable(),
});
