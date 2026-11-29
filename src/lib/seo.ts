export const SITE_URL = "https://ababil.is-not-a.dev";

export const DEFAULT_TITLE = "Ababil Mustaqim - Backend Developer From Bandung";

export const DEFAULT_DESCRIPTION =
    "Ababil Mustaqim is a professional backend developer from Bandung, experienced in building scalable, secure, and efficient backend systems. Explore projects, skills, and experience here.";

export const DEFAULT_KEYWORDS =
    "backend developer, python, django, flask, nodejs, postgresql, vue, nuxt, rest api, bandung, indonesia";

export const AUTHOR = "Ababil Mustaqim";

export const OG_IMAGE = {
    url: `${SITE_URL}/og-image.png`,
    width: 1200,
    height: 630,
    alt: "Ababil Mustaqim - Backend Developer Portfolio",
} as const;

export const OG_SITE_NAME = "Ababil Mustaqim Portfolio";

/**
 * Build a canonical URL for a route path.
 * "/" maps to the bare site URL (no trailing slash), matching the Nuxt
 * app.vue canonical semantics.
 */
export function buildCanonical(path: string): string {
    return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}
