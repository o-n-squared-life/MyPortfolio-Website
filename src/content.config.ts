import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

// Schema transcribed from the actual data/experiences.json (RESEARCH §1), not Nuxt data/types.ts.
const experienceSchema = z.object({
  id: z.number(),
  company: z.string(),
  // Nullable: the freelance record has company_url: null (RESEARCH §4 loose-field 2).
  company_url: z.string().nullable(),
  position: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  type: z.string(),
  technologies: z.array(z.string()),
  content_en: z.string(),
  content_id: z.string(),
});

// Deviation from ARCHITECTURE §1/§2: src/content.config.ts (Astro 5 convention), not src/content/config.ts.
export type Experience = z.infer<typeof experienceSchema>;

export const collections = {
  experiences: defineCollection({
    loader: file('src/content/experiences.json'),
    schema: experienceSchema,
  }),
};
