import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const books = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/books',
  }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = {
  books,
};
