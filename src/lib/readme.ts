import { promises as fs } from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

/**
 * Build-time README fetch pipeline (replaces the Nuxt runtime
 * `/api/projects/:slug/readme` endpoint). Fetch failures are ALWAYS non-fatal —
 * callers fall back to the local `content_en` copy.
 */

/** Git-ignored markdown cache directory (one file per project slug). */
const CACHE_DIR = path.join(process.cwd(), 'src', 'data', 'readme');

const RETRY_DELAY_MS = 1000;


/**
 * Parse an "owner/repo" pair out of a GitHub URL.
 * Returns null for non-GitHub / closed-source entries.
 */
export function parseGitHubRepo(repoLink: string): string | null {
    if (!repoLink || repoLink.startsWith('closed')) return null;
    const m = repoLink.match(/github\.com\/([^/]+\/[^/?#]+)/i);
    if (!m) return null;
    return m[1].replace(/\.git$/, '').replace(/\/$/, '');
}

const sleep = (ms: number) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    setTimeout(resolve, ms);
    return promise;
};

/**
 * Fetch a project's README markdown from GitHub.
 * Never throws; returns null on any failure. Uses cache-first strategy:
 * cache hit → cache; fetch OK → write cache; fetch fail → stale cache or null.
 */
export async function fetchReadme(slug: string, repoLink: string): Promise<string | null> {
    const cachePath = path.join(CACHE_DIR, `${slug}.md`);

    let cached: string | null = null;
    try {
        cached = await fs.readFile(cachePath, 'utf-8');
    } catch {
        cached = null;
    }
    if (cached !== null) return cached;

    const repo = parseGitHubRepo(repoLink);
    if (!repo) return null;

    const headers: Record<string, string> = {
        Accept: 'application/vnd.github.raw+json',
        'User-Agent': 'portfolio-site',
        'X-GitHub-Api-Version': '2022-11-28',
    };
    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const res = await fetch(`https://api.github.com/repos/${repo}/readme`, {
                headers,
                redirect: 'follow',
            });
            if (res.ok) {
                const markdown = await res.text();
                if (markdown) {
                    await fs.mkdir(CACHE_DIR, { recursive: true });
                    await fs.writeFile(cachePath, markdown, 'utf-8');
                    return markdown;
                }
            }
            // 404 (or empty body): the README simply doesn't exist — no point retrying.
            if (res.status === 404) break;
        } catch {
            // network error — fall through to retry
        }
        if (attempt < 2) await sleep(RETRY_DELAY_MS);
    }

    // Fetch failed: serve a stale cache if one exists, else null (→ content_en fallback).
    try {
        return await fs.readFile(cachePath, 'utf-8');
    } catch {
        return null;
    }
}

/** Render cached/fetched README markdown to sanitized HTML. */
export function renderReadme(markdown: string): string {
    const html = marked.parse(markdown, { async: false }) as string;
    return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }) as string;
}
