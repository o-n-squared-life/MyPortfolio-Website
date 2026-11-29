import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getSecret } from 'astro:env/server';

/**
 * Build-time WakaTime stats pipeline (replaces the Nuxt runtime
 * `/api/wakatime` endpoint). Fetch failures are ALWAYS non-fatal —
 * callers fall back to the stale cache or a zero-value object.
 */

/** Git-ignored JSON cache (regenerated per build). */
const CACHE_PATH = path.join(process.cwd(), 'src', 'data', 'wakatime.json');

/** Cache older than this is treated as stale and refetched. */
const CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface Language {
    name: string;
    total_seconds: number;
    percent: number;
    text: string;
}

export interface WakatimeStats {
    data: {
        languages: Language[];
        human_readable_total: string;
        human_readable_daily_average: string;
        days_including_holidays: number;
        best_day: { date: string; text: string; seconds: number } | null;
    };
}

/** Rendered when no cache exists and no fetch can succeed (RESEARCH §6). */
const ZERO_STATS: WakatimeStats = {
    data: {
        languages: [],
        human_readable_total: '0h 0m',
        human_readable_daily_average: '0h 0m',
        days_including_holidays: 0,
        best_day: null,
    },
};

interface CacheFile {
    fetchedAt: number;
    stats: WakatimeStats;
}

async function readCache(): Promise<CacheFile | null> {
    try {
        const raw = await fs.readFile(CACHE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as CacheFile | WakatimeStats;
        // Support both the current wrapper shape and a bare stats object.
        if (parsed && 'stats' in parsed && 'fetchedAt' in parsed) return parsed as CacheFile;
        return { fetchedAt: 0, stats: parsed as WakatimeStats };
    } catch {
        return null;
    }
}

async function writeCache(stats: WakatimeStats): Promise<void> {
    try {
        const payload: CacheFile = { fetchedAt: Date.now(), stats };
        await fs.mkdir(path.dirname(CACHE_PATH), { recursive: true });
        await fs.writeFile(CACHE_PATH, JSON.stringify(payload, null, 2), 'utf-8');
    } catch {
        // Cache writes are best-effort.
    }
}

/**
 * Candidate WakaTime auth strategies, in the order they are tried.
 *
 * WakaTime API keys (`waka_...`) are WRITE-ONLY plugin credentials. The
 * stats endpoints reject them with HTTP 403:
 *   "API Keys are only for plugins, use your personal oauth token"
 * Read-only access therefore requires a personal OAuth access token
 * (`waka_tok_...`) from https://wakatime.com/oauth. Per the WakaTime docs a
 * personal OAuth token can be used as `Authorization: Bearer <token>` or
 * copied in place of the API key (Basic auth / `api_key` query param).
 */
function authStrategies(): { label: string; apply: (url: URL) => Headers }[] {
    const strategies: { label: string; apply: (url: URL) => Headers }[] = [];

    const oauthToken = getSecret('WAKATIME_OAUTH_TOKEN');
    if (oauthToken) {
        strategies.push({
            label: 'oauth/bearer',
            apply: () => new Headers({ Authorization: `Bearer ${oauthToken}` }),
        });
        strategies.push({
            label: 'oauth/basic',
            apply: () =>
                new Headers({
                    Authorization: `Basic ${Buffer.from(oauthToken).toString('base64')}`,
                }),
        });
    }

    const apiKey = getSecret('WAKATIME_API_KEY');
    if (apiKey) {
        strategies.push({
            label: 'apikey/basic',
            apply: () =>
                new Headers({
                    Authorization: `Basic ${Buffer.from(apiKey).toString('base64')}`,
                }),
        });
        strategies.push({
            label: 'apikey/query',
            apply: (url: URL) => {
                url.searchParams.set('api_key', apiKey);
                return new Headers();
            },
        });
    }

    return strategies;
}

/**
 * Fetch the last-30-days WakaTime stats for the portfolio owner.
 * Never throws. Fresh cache → cache; fetch OK → cache + stats;
 * any failure → stale cache or zero-value object.
 */
export async function getWakatimeStats(): Promise<WakatimeStats | null> {
    const result = await getWakatimeStatsWithStatus();
    return result.stats;
}

/** Result of a WakaTime fetch, including why it may have failed. */
export interface WakatimeResult {
    stats: WakatimeStats;
    /** True when real (non-zero) data was returned. */
    ok: boolean;
    /** Human-readable reason the data is unavailable, if any. */
    error?: string;
}

/**
 * Same as {@link getWakatimeStats} but also reports *why* the data is
 * unavailable, so the UI can surface an actionable message.
 */
export async function getWakatimeStatsWithStatus(): Promise<WakatimeResult> {
    const cached = await readCache();
    if (cached && Date.now() - cached.fetchedAt < CACHE_MAX_AGE_MS) {
        return { stats: cached.stats, ok: true };
    }

    const strategies = authStrategies();
    if (strategies.length === 0) {
        return {
            stats: cached?.stats ?? ZERO_STATS,
            ok: Boolean(cached),
            error:
                'WakaTime OAuth token not configured. Set WAKATIME_OAUTH_TOKEN (from wakatime.com/oauth) in .env.',
        };
    }

    const endpoints = [
        'https://wakatime.com/api/v1/users/current/stats/last_30_days',
        'https://wakatime.com/api/v1/users/birdfromhell/stats/last_30_days',
    ];

    let lastError = 'WakaTime request failed.';

    for (const endpoint of endpoints) {
        for (const strategy of strategies) {
            try {
                const url = new URL(endpoint);
                const response = await fetch(url, { headers: strategy.apply(url) });
                if (!response.ok) {
                    const body = await response.text().catch(() => '');
                    lastError = `WakaTime API returned HTTP ${response.status}. ${body.slice(0, 160)}`;
                    console.warn(`[wakatime] HTTP ${response.status} ${url.pathname} (${strategy.label}): ${body.slice(0, 160)}`);
                    continue;
                }

                const stats = (await response.json()) as WakatimeStats;
                if (!stats?.data) {
                    lastError = 'WakaTime API response contained no data.';
                    continue;
                }

                await writeCache(stats);
                return { stats, ok: true };
            } catch (error) {
                lastError = error instanceof Error ? error.message : String(error);
                console.warn(`[wakatime] fetch failed (${strategy.label}):`, error);
            }
        }
    }

    return {
        stats: cached?.stats ?? ZERO_STATS,
        ok: Boolean(cached),
        error: lastError,
    };
}
