import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';

// Runtime endpoint — must be a serverless function even under output:'static'
export const prerender = false;

// In-memory cache for Spotify "now playing" response (per serverless instance)
let cachedResponse: unknown = null;
let cacheTimestamp = 0;
const CACHE_TTL = 15_000; // 15 seconds

// Module-scope token cache (Astro port of the Nuxt nitropack useStorage)
let accessToken: string | null = null;
let tokenExpiry = 0;

interface SpotifyTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    scope?: string;
    refresh_token?: string;
}

interface SpotifyCurrentlyPlayingResponse {
    item?: {
        name: string;
        artists: { name: string }[];
        album: {
            name: string;
            images: { url: string }[];
        };
        external_urls: { spotify: string };
        duration_ms: number;
    };
    is_playing: boolean;
    progress_ms: number;
}

interface NowPlayingPayload {
    isPlaying: boolean;
    songUrl?: string;
    title?: string;
    artist?: string;
    album?: string;
    albumImageUrl?: string;
    progress?: number;
    duration?: number;
    error?: string;
    message?: string;
}

function json(payload: NowPlayingPayload): Response {
    return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
    });
}

export const GET: APIRoute = async () => {
    try {
        // Return cached response if still fresh
        if (cachedResponse && Date.now() - cacheTimestamp < CACHE_TTL) {
            return json(cachedResponse as NowPlayingPayload);
        }

        // `astro:env/server` reads .env in dev and process.env on Vercel runtime.
        const CLIENT_ID = getSecret('SPOTIFY_CLIENT_ID');
        const CLIENT_SECRET = getSecret('SPOTIFY_CLIENT_SECRET');
        const REFRESH_TOKEN = getSecret('SPOTIFY_REFRESH_TOKEN');

        if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
            return json({ error: 'Spotify credentials not configured', isPlaying: false });
        }

        // Get access token (from cache or generate new one)
        if (!accessToken || !tokenExpiry || Date.now() > tokenExpiry) {
            const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Authorization': `Basic ${Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')}`,
                },
                body: new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: REFRESH_TOKEN || '',
                }).toString(),
            });
            const tokenData = (await tokenResponse.json()) as SpotifyTokenResponse;
            accessToken = tokenData.access_token;
            tokenExpiry = Date.now() + tokenData.expires_in * 1000;
        }

        // Fetch currently playing track with proper error handling
        try {
            const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            // 204 No Content — nothing playing
            if (response.status === 204) {
                const result: NowPlayingPayload = { isPlaying: false };
                cachedResponse = result;
                cacheTimestamp = Date.now();
                return json(result);
            }

            if (response.ok) {
                const parsed = (await response.json()) as SpotifyCurrentlyPlayingResponse;
                if (parsed && parsed.item) {
                    const songData: NowPlayingPayload = {
                        isPlaying: parsed.is_playing,
                        songUrl: parsed.item.external_urls.spotify,
                        title: parsed.item.name,
                        artist: parsed.item.artists.map((artist) => artist.name).join(', '),
                        album: parsed.item.album.name,
                        albumImageUrl: parsed.item.album.images[0]?.url,
                        progress: parsed.progress_ms,
                        duration: parsed.item.duration_ms,
                    };
                    cachedResponse = songData;
                    cacheTimestamp = Date.now();
                    return json(songData);
                } else {
                    // No track playing
                    const result: NowPlayingPayload = { isPlaying: false };
                    cachedResponse = result;
                    cacheTimestamp = Date.now();
                    return json(result);
                }
            }

            return json({ error: 'Spotify API error', isPlaying: false });
        } catch {
            return json({ error: 'Spotify API error', isPlaying: false });
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('General error in Spotify API handler:', error);
        return json({ error: 'Failed to fetch Spotify data', message, isPlaying: false });
    }
};
