import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Build-time GitHub contributions pipeline (replaces the Nuxt runtime
 * `/api/github-contributions` endpoint). Fetch failures are ALWAYS
 * non-fatal — callers get the stale cache or null.
 *
 * NOTE: No component consumes this yet (DATA-04 UI is out of scope);
 * the lib exists to match ARCHITECTURE.md's reserved data files.
 */

/** Git-ignored JSON cache (regenerated per build). */
const CACHE_PATH = path.join(
    process.cwd(),
    'src',
    'data',
    'github-contributions.json',
);

const GITHUB_GRAPHQL_API = 'https://api.github.com/graphql';

const CONTRIBUTIONS_QUERY = `
  query($username: String!) {
    user(login: $username) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

export interface ContributionDay {
    date: string;
    contributionCount: number;
    contributionLevel: string;
}

export interface GithubContributions {
    totalContributions: number;
    weeks: { contributionDays: ContributionDay[] }[];
}

/**
 * Fetch the contribution calendar for the portfolio owner.
 * Never throws. Cache-first: hit → cache; fetch OK → write cache;
 * any failure → stale cache or null (nothing renders this data yet).
 */
export async function getGithubContributions(): Promise<GithubContributions | null> {
    try {
        const cached = await fs.readFile(CACHE_PATH, 'utf-8');
        try {
            return JSON.parse(cached) as GithubContributions;
        } catch {
            // Unparseable cache → treat as a miss.
        }
    } catch {
        // No cache yet.
    }

    const token = process.env.GITHUB_TOKEN;
    if (!token) return null;

    try {
        const response = await fetch(GITHUB_GRAPHQL_API, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                query: CONTRIBUTIONS_QUERY,
                variables: { username: 'birdfromhell' },
            }),
        });
        if (!response.ok) return null;

        const body = (await response.json()) as {
            errors?: { message: string }[];
            data?: {
                user?: {
                    contributionsCollection: {
                        contributionCalendar: {
                            totalContributions: number;
                            weeks: { contributionDays: ContributionDay[] }[];
                        };
                    };
                };
            };
        };
        if (body.errors || !body.data?.user) return null;

        const calendar = body.data.user.contributionsCollection.contributionCalendar;
        const contributions: GithubContributions = {
            totalContributions: calendar.totalContributions,
            weeks: calendar.weeks,
        };

        await fs.mkdir(path.dirname(CACHE_PATH), { recursive: true });
        await fs.writeFile(CACHE_PATH, JSON.stringify(contributions, null, 2), 'utf-8');
        return contributions;
    } catch {
        return null;
    }
}
