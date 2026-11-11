import { SITE_URL, DEFAULT_DESCRIPTION } from './seo';

/**
 * JSON-LD structured data for the home page.
 * Mirrors the Nuxt source of truth: composables/useJsonLd.ts
 * Single <script type="application/ld+json"> with an @graph of three nodes.
 */
export function getPersonJsonLd(): string {
    return JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Person",
                "@id": `${SITE_URL}/#person`,
                name: "Ababil Mustaqim",
                jobTitle: "Backend Developer",
                description: DEFAULT_DESCRIPTION,
                url: SITE_URL,
                image: `${SITE_URL}/photo.jpeg`,
                sameAs: [
                    "https://github.com/birdfromhell",
                    "https://www.linkedin.com/in/ababil-mustaqim/",
                    "https://id.quora.com/profile/Ababil-Mustaqim-1",
                ],
                alumniOf: [
                    {
                        "@type": "EducationalOrganization",
                        name: "SMKN 13 Bandung",
                    },
                    {
                        "@type": "EducationalOrganization",
                        name: "State Polytechnic of Batam",
                    },
                ],
                address: {
                    "@type": "PostalAddress",
                    addressLocality: "Bandung",
                    addressCountry: "Indonesia",
                },
                knowsAbout: [
                    "Python",
                    "Django",
                    "Flask",
                    "Node.js",
                    "PostgreSQL",
                    "Vue.js",
                    "Nuxt.js",
                    "REST API",
                    "Backend Development",
                ],
            },
            {
                "@type": "WebSite",
                name: "Ababil Mustaqim",
                url: SITE_URL,
            },
            {
                "@type": "ProfilePage",
                mainEntity: { "@id": `${SITE_URL}/#person` },
            },
        ],
    });
}
