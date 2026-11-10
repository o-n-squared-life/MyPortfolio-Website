// Temporary validation script (deleted in Plan 02 Task 2.6 before phase hand-off).
// Asserts collection lengths + verbatim parity against the Nuxt source JSON.
// Note: `getCollection` itself is exercised via the build (Task 1.4), not here;
// this script asserts against the same JSON the loader reads.
// Slug parity: experiences has no `slug` field; we assert the `id` set instead.
// Project-slug parity is asserted in Plan 02 Task 2.5 (projects has slugs).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const NUXT_SOURCE = '/home/zuckdorsey/Programming/Javascript/MyPortfolio-Website/data/experiences.json';
const LOCAL = resolve(import.meta.dirname, '../src/content/experiences.json');

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const a = JSON.stringify(actual, null, 2);
  const e = JSON.stringify(expected, null, 2);
  if (a !== e) {
    console.error(`experiences: FAIL — ${label} mismatch`);
    console.error('--- expected ---');
    console.error(e);
    console.error('--- actual ---');
    console.error(a);
    process.exit(1);
  }
}

// --- experiences ---
const experiences = JSON.parse(readFileSync(LOCAL, 'utf-8'));

// Length assertion
assertEqual(experiences.length, 2, 'length');

// ID set assertion (slug parity: experiences has no slug field)
assertEqual(
  [...new Set(experiences.map((r: { id: number }) => r.id))].sort((a: number, b: number) => a - b),
  [1, 2],
  'id set'
);

// Verbatim parity: normalized JSON diff (sort_keys, indent 2) against Nuxt source
const nuxtExperiences = JSON.parse(readFileSync(NUXT_SOURCE, 'utf-8'));
assertEqual(
  JSON.stringify(experiences, null, 2),
  JSON.stringify(nuxtExperiences, null, 2),
  'normalized JSON parity'
);

console.log('experiences: OK (2)');
