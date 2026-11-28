# Ababil Mustaqim - Portfolio Website

A personal portfolio site built with Nuxt 3 and Vue 3. It presents projects, work history, education, certifications, skills, coding activity, and a way to get in touch. The site URL configured in the source is [ababil.is-not-a.dev](https://ababil.is-not-a.dev).

The front end uses Nuxt UI and Tailwind CSS, with Nuxt Image for optimized pictures and the sitemap module for SEO. Content is served from local JSON files, and runtime integrations are Nitro API routes under `server/api/`.

## Features

- A single-page home view assembled from sections for an introduction, projects, experience, education, certifications, skills, coding stats, music, and contact. The portrait launches a confetti effect, and a toggle switches between light and dark themes.
- Projects can be filtered by type and by technology. Each project opens a detail page at `/projects/:slug`, which loads the repository README from GitHub and falls back to local content when that request fails.
- A Spotify card shows the current track with progress, a GitHub calendar shows contributions, and a WakaTime panel shows recent coding time and language breakdowns.
- The contact form validates input with Zod and posts to Formspark. Social and email links are listed alongside it.
- Separate pages handle the resume, privacy notes, and a client-only `/closed` route. The resume page embeds a PDF from an environment variable and shows a fallback message when none is configured.
- SEO setup includes meta tags, canonical URLs, JSON-LD, Open Graph data, an Open Graph image, a generated sitemap, and cache rules for the home page, project pages, and several API routes.

> [!NOTE]
> Portfolio content comes from JSON files in `data/`. There is no CMS, admin panel, authentication, or database in the current code, so content changes are made by editing those files.

## Getting started

The project uses Bun. The lockfile, Dockerfile, and deployment workflow all use it.

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Command | Action |
| --- | --- |
| `bun run dev` | Start the Nuxt development server |
| `bun run build` | Build for production |
| `bun run generate` | Generate a static build |
| `bun run preview` | Preview the production build |
| `bun run postinstall` | Prepare Nuxt types and modules |

There are no lint or test scripts in `package.json`.

### Environment variables

The variables below enable public, read-only integrations. None are required to run the site locally.

| Variable | Used by |
| --- | --- |
| `GITHUB_TOKEN` | GitHub contributions endpoint |
| `SPOTIFY_CLIENT_ID` | Spotify now playing endpoint |
| `SPOTIFY_CLIENT_SECRET` | Spotify now playing endpoint |
| `SPOTIFY_REFRESH_TOKEN` | Spotify now playing endpoint |
| `NUXT_PUBLIC_RESUME_URL` | Public PDF URL shown on the resume page |

## Editing content

Projects, skills, experience, education, and certifications are stored as JSON in `data/`. Shared TypeScript shapes and label helpers live in `data/types.ts`. The API reads those files directly.

## API

All endpoints are GET requests, need no authentication, and are documented with full schemas in `API.md`.

| Endpoint | Data source | Cache |
| --- | --- | --- |
| `/api/projects` | `data/projects.json` | None |
| `/api/projects/:slug/readme` | GitHub API | 6 hours |
| `/api/skills` | `data/skills.json` | None |
| `/api/experiences` | `data/experiences.json` | None |
| `/api/education` | `data/education.json` | None |
| `/api/certifications` | `data/certifications.json` | None |
| `/api/stats` | Counts from `data/` | None |
| `/api/github-contributions` | GitHub GraphQL API | 1 hour |
| `/api/spotify` | Spotify API | 15 seconds |
| `/api/wakatime` | WakaTime API | 1 hour |
| `/api/tools/currency` | RapidAPI | None |

## Project layout

| Path | Contents |
| --- | --- |
| `app.vue` | Global head metadata, JSON-LD setup, layout and page outlet |
| `pages/` | Home, resume, privacy, closed, and project detail routes |
| `components/` | Section components and reusable UI |
| `composables/` | SEO, JSON-LD, confetti, and canonical URL helpers |
| `data/` | JSON content and TypeScript types |
| `server/api/` | Read-only Nitro endpoints |
| `assets/css/main.css` | Global styles |
| `public/` | Icons, images, robots.txt, and the site manifest |

Theme colors and fonts are defined in `tailwind.config.js` and `app.config.ts`. Module setup, image settings, and route cache rules are in `nuxt.config.ts`.

## Deployment

`vercel.json` configures a Vercel deployment with `bun run build` and `.output/public` as the output directory. A GitHub Actions workflow in `.github/workflows/github-pages.yaml` builds a GitHub Pages variant with `NUXT_APP_BASE_URL=/portfolio-v2/` and publishes `.output/public`. A multi-stage `Dockerfile` provides a Bun development stage and a non-root Node 20 runtime stage; `docker-compose.yml` maps it to port 3000.
