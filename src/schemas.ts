// Zod schemas for the five content collections, transcribed from the actual
// src/content/*.json (RESEARCH §1/§2), not Nuxt data/types.ts.
// Pure-zod module (no astro:content) so both the Astro content config and the
// temporary validation script can import the same instances.
import { z } from 'astro/zod';

export const experienceSchema = z.object({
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

// content_id is nullable: the linux-on-web record has null (RESEARCH §4 loose-field 2).
// type is an array of strings: the data contains the typo "destkop" outside the declared
// projectTypes union; Nuxt passes unknown keys through silently via getProjectTypeLabel
// fallback (RESEARCH §4 loose-field 5).
export const projectSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  link: z.string(),
  repo_link: z.string(),
  date: z.string(),
  image: z.string(),
  image_ext: z.string(),
  technos: z.array(z.string()),
  type: z.array(z.string()),
  content_en: z.string(),
  content_id: z.string().nullable(),
});

// type stays z.string() for consistency (observed values happen to match technoTypes
// exactly, but the union belongs to the Phase 3 label maps, not the schema).
export const skillSchema = z.object({
  id: z.number(),
  title: z.string(),
  type: z.string(),
  url: z.string(),
  icon: z.string(),
});

export const educationSchema = z.object({
  id: z.number(),
  institution: z.string(),
  website: z.string(),
  degree: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  location: z.string(),
  content_en: z.string(),
  content_id: z.string(),
});

export const certificationSchema = z.object({
  id: z.number(),
  title: z.string(),
  website: z.string(),
  date: z.string(),
  icon: z.string(),
  badge_alt: z.string(),
  description: z.string(),
  skills: z.string(), // pipe-separated string, NOT an array (RESEARCH §1)
});

export type Experience = z.infer<typeof experienceSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Skill = z.infer<typeof skillSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Certification = z.infer<typeof certificationSchema>;
