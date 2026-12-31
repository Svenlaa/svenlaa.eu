import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
    loader: glob({
        pattern: '**/*.{md,mdx}',
        base: './src/content/blog',
        generateId: ({ entry }) =>
            entry
                .replace(/^.*\//, '')
                .replace(/^\d{4}-\d{2}-\d{2}-/, '')
                .replace(/\.(md|mdx)$/, ''),
    }),
    schema: z.object({
        title: z.string(),
        description: z.string().optional(),
        pubDate: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        tags: z.array(z.string()).default([]),
        draft: z.boolean().default(false),
        /**
         * Optional per-post visual theme accent (preserves bespoke moods like
         * 'warm-lights', 'pink', or 'mistral').
         */
        mood: z.enum(['default', 'warm', 'pink', 'mistral']).default('default'),
        interactive: z.boolean().default(false),
        legacySlug: z.string().optional(),
        /**
         * Optional Bluesky post URL (any client) or AT-URI for live comments (new posts).
         * Links are rewritten to the default client configured in `src/data/site.ts`.
         */
        bskyPost: z.string().optional(),
        /**
         * Optional site.standard.document rkey on your ATProto PDS.
         * When set, emits <link rel="site.standard.document" href="at://..."> in <head>.
         */
        standardRkey: z.string().optional(),
    }),
});

export const collections = { blog };
