<!-- prettier-ignore -->
<div align="center">

<img src="public/favicon.svg" alt="" width="64" height="64" align="center" />

# MyPortfolio-Website

Personal portfolio of Ababil Mustaqim, a backend developer from Bandung, Indonesia.

[![Astro 5](https://img.shields.io/badge/Astro-5-BC52EE?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build)
[![Tailwind CSS 4](https://img.shields.io/badge/TailwindCSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

[Live site](https://ababil.is-not-a.dev)

</div>

A responsive portfolio site built with [Astro](https://astro.build). It shows projects with dedicated detail pages, technical skills, work history, education, and certifications. Content lives in typed JSON collections, so updating the site means editing JSON.

> [!NOTE]
> This site was originally built with [Nuxt 3](https://nuxt.com) (see the [old repository](https://github.com/zuckdorsey/MyPortfolio-Website)). It has been rewritten in Astro while keeping feature and visual parity with the original.

## Features

- Responsive layout for mobile, tablet, and desktop
- Light and dark themes with a toggle
- Project showcase with detail pages, tech stack tags, and live/source links
- Project detail pages render the upstream repository README (fetched at build time, sanitized) or fall back to local content
- Spotify "now playing" widget backed by a serverless endpoint
- Coding stats: last-30-days WakaTime totals and per-language breakdown, fetched at build time with an on-disk cache
- Skills, experience, education, and certifications sections
- SEO: meta tags, Open Graph, JSON-LD structured data, sitemap, `robots.txt`
- JSON-driven content in Astro content collections with Zod schemas

## Why Astro instead of Nuxt?

Most pages are static. The original Nuxt 3 site worked, but it shipped a Vue/Nitro runtime for content that never changes between builds. The rewrite uses Astro's static output with islands only where interactivity is needed:

- Zero JavaScript by default; small client scripts only for the theme toggle, Spotify widget, confetti, and settings
- One serverless endpoint left: `GET /api/now-playing`. WakaTime and GitHub data moved from runtime API routes to build-time pipelines (`src/lib/wakatime.ts`, `src/lib/github.ts`)
- Tailwind CSS 4 and hand-written components replace the Nuxt UI library; fewer dependencies
- Same look and feel; visual parity was a hard requirement. `scripts/parity/` contains a Playwright screenshot/style comparison harness

## Tech stack

- [Astro 5](https://astro.build/): static site generator with islands architecture
- [Tailwind CSS 4](https://tailwindcss.com/): utility-first CSS via `@tailwindcss/vite`
- [TypeScript](https://www.typescriptlang.org/): including typed content schemas (`src/schemas.ts`, Zod)
- [Astro content collections](https://docs.astro.build/en/guides/content-collections/): typed JSON data (`src/content.config.ts`)
- [astro-icon](https://github.com/natemoo-re/astro-icon): Tabler, Devicon, Simple Icons, Skill Icons, Logos, Material Icon Theme, Font Awesome brands
- [@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/): sitemap generation
- [@astrojs/vercel](https://docs.astro.build/en/guides/integrations-guide/vercel/): Vercel adapter for the runtime endpoint
- Build-time extras: `marked` + `isomorphic-dompurify` for sanitized README rendering, `js-confetti`

## Project structure

```
public/                 Static assets (favicon, manifest, robots.txt, og-image)
scripts/parity/         Visual parity harness (Playwright screenshots, error sweep)
src/
  components/           Astro components (About, Skills, Projects, CodingStats, NowPlaying, ...)
  content/              JSON content: projects, skills, experiences, education, certifications
  data/                 Build-fetched caches (WakaTime, GitHub, READMEs); generated, git-ignored
  layouts/              BaseLayout.astro
  lib/                  Helpers: github, wakatime, readme, stats, seo, jsonld
  pages/                Routes: index, projects/[slug], resume, privacy, closed, 404 + api/now-playing
  styles/               global.css
  content.config.ts     Content collection definitions
  schemas.ts            Zod schemas for the five collections
astro.config.mjs        Astro config, env schema, integrations, site URL
```

## Getting started

### Prerequisites

- Node.js 22.x
- Bun (recommended; npm also works). `bun.lock` is the committed lockfile

### Setup

1. Clone the repository:

    ```bash
    git clone https://github.com/zuckdorsey/MyPortfolio-Website-astro.git
    cd MyPortfolio-Website-astro
    ```

2. Install dependencies:

    ```bash
    bun install
    ```

3. Optional: create a `.env` file in the project root. Every variable is optional; the site builds and runs without any of them (see [Environment variables](#environment-variables)):

    ```env
    WAKATIME_OAUTH_TOKEN=your_wakatime_oauth_token
    SPOTIFY_CLIENT_ID=your_spotify_client_id
    SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
    SPOTIFY_REFRESH_TOKEN=your_spotify_refresh_token
    GITHUB_TOKEN=your_github_token
    ```

    `.env` and `.env.local` are git-ignored.

4. Start the dev server:

    ```bash
    bun run dev
    ```

    Open [http://localhost:4321](http://localhost:4321).

### Build

```bash
bun run build     # production build to dist/
bun run preview   # serve the production build locally
```

> [!TIP]
> WakaTime and GitHub data are fetched at build time and cached under `src/data/`; failures fall back to the stale cache or render empty, never fail the build. Re-run the build to refresh.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `WAKATIME_API_KEY` | No | WakaTime API key, tried as a fallback after `WAKATIME_OAUTH_TOKEN`. Note: WakaTime's stats endpoint rejects write-only plugin keys (`waka_...`) with HTTP 403. |
| `WAKATIME_OAUTH_TOKEN` | No | WakaTime personal OAuth token (`waka_tok_...` from [wakatime.com/oauth](https://wakatime.com/oauth)) for last-30-days stats; tried first. |
| `SPOTIFY_CLIENT_ID` | No | Spotify app client ID for the now-playing widget. |
| `SPOTIFY_CLIENT_SECRET` | No | Spotify app client secret. |
| `SPOTIFY_REFRESH_TOKEN` | No | Spotify refresh token with the `user-read-currently-playing` scope. |
| `GITHUB_TOKEN` | No | GitHub token for the contributions GraphQL query and README fetching on project pages. |

Without Spotify credentials, `/api/now-playing` returns `{ "isPlaying": false, "error": "Spotify credentials not configured" }`. Without WakaTime credentials, the coding-stats section renders zeros. Variables are declared in `astro.config.mjs` (`astro/env` schema) or read via `process.env`.
