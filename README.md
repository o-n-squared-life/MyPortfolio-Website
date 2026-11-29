# Portfolio Website | Ababil Mustaqim

A modern, responsive portfolio website built with [Astro](https://astro.build) to showcase my projects, skills, and experience as a Backend Developer from Bandung, Indonesia.

<div align="center">
  <img src="https://img.shields.io/badge/Astro-5-BC52EE?style=for-the-badge&logo=astro&logoColor=white" alt="Astro 5" />
  <img src="https://img.shields.io/badge/TailwindCSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</div>

![Portfolio Screenshot](screenshots/astro/home-desktop-light.png)

> [!NOTE]
> This site was originally built with [Nuxt 3](https://nuxt.com) (see the [old repository](https://github.com/zuckdorsey/MyPortfolio-Website)). It has been fully rewritten in Astro while keeping feature and visual parity with the Nuxt original.

## 🚀 Live Demo

Visit the live portfolio at: [https://ababil.is-not-a.dev](https://ababil.is-not-a.dev)

## ✨ Features

- **Responsive Design** - Optimized for mobile, tablet, and desktop
- **Dark Mode** - Toggle between light and dark themes
- **Project Showcase** - Project portfolio with dedicated detail pages and tech stack tags
- **Spotify Integration** - Real-time "now playing" widget via a serverless endpoint
- **Coding Stats** - Live WakaTime stats and GitHub contribution activity
- **Skills & Experience** - Organized display of technical skills, work history, education, and certifications
- **SEO Optimized** - Meta tags, JSON-LD structured data, and sitemap
- **JSON-Driven Content** - Typed Astro content collections for easy updates

## 🔨 Why the Rewrite from Nuxt?

The original Nuxt 3 site worked well, but most of its pages were static content. Moving to Astro brings:

- **Simpler architecture** - No Vue/Nitro runtime for pages that never needed it; the site is statically rendered, with only two small serverless endpoints left (`now-playing` and stats)
- **Faster builds and loads** - Zero-JS HTML by default, with islands only where interactivity is needed
- **Less dependencies** - Tailwind and hand-written components replace the Nuxt UI library
- **Same look and feel** - Visual and feature parity was a hard requirement, not a nice-to-have

## 🛠️ Tech Stack

- **[Astro 5](https://astro.build/)** - Static site generator with islands architecture
- **[Tailwind CSS 4](https://tailwindcss.com/)** - Utility-first CSS framework
- **[TypeScript](https://www.typescriptlang.org/)** - Typed JavaScript, including content schemas
- **[Astro Content Collections](https://docs.astro.build/en/guides/content-collections/)** - Typed JSON-driven content
- **[astro-icon](https://github.com/natemoo-re/astro-icon)** - Icon sets (Tabler, Devicon, Simple Icons, and more)
- **[@astrojs/vercel](https://docs.astro.build/en/guides/integrations-guide/vercel/)** - Vercel adapter for the runtime endpoints

## 📦 Project Structure

```
├── public/              # Static files (favicon, manifest, robots.txt)
├── scripts/             # Build and utility scripts
├── screenshots/         # Page screenshots (Astro + legacy Nuxt)
└── src/
    ├── components/      # Astro components (About, Skills, Projects, ...)
    ├── content/         # JSON content (projects, skills, experiences, ...)
    ├── data/            # Cached live data (WakaTime, GitHub)
    ├── layouts/         # Page layouts
    ├── lib/             # Helpers (github, wakatime, stats, seo, jsonld)
    ├── pages/           # Routes and API endpoints
    ├── schemas.ts       # Zod-style schemas for content collections
    └── styles/          # Global styles
```

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x
- Bun (or npm) package manager

### Setup

1. Clone the repository:

    ```bash
    git clone https://github.com/zuckdorsey/MyPortfolio-Website-astro.git
    cd MyPortfolio-Website-astro
    ```

2. Create a `.env` file in the project root (all variables are optional; the site degrades gracefully without them):

    ```env
    WAKATIME_API_KEY=your_wakatime_api_key
    SPOTIFY_CLIENT_ID=your_spotify_client_id
    SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
    SPOTIFY_REFRESH_TOKEN=your_spotify_refresh_token
    ```

3. Run the development server:

    ```bash
    bun run dev
    ```

Open [http://localhost:4321](http://localhost:4321) in your browser.

### Build

```bash
bun run build     # production build
bun run preview   # preview the production build locally
```

