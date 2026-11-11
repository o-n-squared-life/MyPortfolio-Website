import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Build-time WakaTime stats pipeline (replaces the Nuxt runtime
 * `/api/wakatime` endpoint). Fetch failures are ALWAYS non-fatal —
 * callers fall back to the stale cache or a zero-value object.
 */

/** Git-ignored JSON cache (regenerated per build). */
const CACHE_PATH = path.join(process.cwd(), 'src', 'data', 'wakatime.json');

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

/**
 * Fetch the last-30-days WakaTime stats for the portfolio owner.
 * Never throws. Cache-first: hit → cache; fetch OK → write cache;
 * any failure → stale cache or zero-value object.
 */
export async function getWakatimeStats(): Promise<WakatimeStats | null> {
    try {
        const cached = await fs.readFile(CACHE_PATH, 'utf-8');
        try {
            return JSON.parse(cached) as WakatimeStats;
        } catch {
            // Unparseable cache → treat as a miss.
        }
    } catch {
        // No cache yet.
    }

    const apiKey = process.env.WAKATIME_API_KEY;
    if (!apiKey) return ZERO_STATS;

    try {
        const response = await fetch(
            'https://wakatime.com/api/v1/users/birdfromhell/stats/last_30_days',
            {
                headers: {
                    Authorization: `Basic ${Buffer.from(apiKey).toString('base64')}`,
                },
            },
        );
        if (!response.ok) return ZERO_STATS;

        const stats = (await response.json()) as WakatimeStats;
        if (!stats?.data) return ZERO_STATS;

        await fs.mkdir(path.dirname(CACHE_PATH), { recursive: true });
        await fs.writeFile(CACHE_PATH, JSON.stringify(stats, null, 2), 'utf-8');
        return stats;
    } catch {
        return ZERO_STATS;
    }
}
