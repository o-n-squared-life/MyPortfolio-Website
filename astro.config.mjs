import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
    output: 'static',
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
