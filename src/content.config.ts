import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  lessons: defineCollection({
    loader: glob({
      base: './src/content/lessons',
      pattern: '*.md',
      generateId: ({ entry }) => entry.replace(/\.md$/, ''),
    }),
    schema: z.object({
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      chapter: z.number().int().positive(),
      order: z.number().int().positive(),
      difficulty: z.string().optional(),
    }),
  }),
};
