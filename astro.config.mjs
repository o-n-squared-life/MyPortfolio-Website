import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
    output: 'static',
    env: {
        schema: {
            WAKATIME_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
            WAKATIME_OAUTH_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
            SPOTIFY_CLIENT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
            SPOTIFY_CLIENT_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
            SPOTIFY_REFRESH_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
        },
    },
    site: 'https://ababil.is-not-a.dev',
    adapter: vercel(),
    vite: {
        plugins: [tailwindcss()],
    },
    integrations: [
        icon({
            include: {
                'tabler': ['*'],
                'skill-icons': ['*'],
                'logos': ['*'],
                'devicon': ['*'],
                'simple-icons': ['*'],
                'material-icon-theme': ['*'],
                'fa6-brands': ['*'],
            },
        }),
        sitemap({
            filter: (item) => !/\/closed\/?$/.test(item),
        }),
    ],
});
