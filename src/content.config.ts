import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import {
  experienceSchema,
  projectSchema,
  skillSchema,
  educationSchema,
  certificationSchema,
} from './schemas';

export type {
  Experience,
  Project,
  Skill,
  Education,
  Certification,
} from './schemas';

// Deviation from ARCHITECTURE §1/§2: src/content.config.ts (Astro 5 convention), not src/content/config.ts.
export const collections = {
  experiences: defineCollection({
    loader: file('src/content/experiences.json'),
    schema: experienceSchema,
  }),
  projects: defineCollection({
    loader: file('src/content/projects.json'),
    schema: projectSchema,
  }),
  skills: defineCollection({
    loader: file('src/content/skills.json'),
    schema: skillSchema,
  }),
  education: defineCollection({
    loader: file('src/content/education.json'),
    schema: educationSchema,
  }),
  // Index-keyed custom load (RESEARCH §6 option A): keeps the JSON byte-identical while
  // avoiding the file() loader's unique-id overwrite, which would silently drop the
  // duplicate id: 2 record (7 records → 6).
  certifications: defineCollection({
    loader: file('src/content/certifications.json', {
      parser: (text) =>
        Object.fromEntries(JSON.parse(text).map((r: unknown, i: number) => [String(i), r])),
    }),
    schema: certificationSchema,
  }),
};
