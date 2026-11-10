import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';

export default defineConfig({
    output: 'static',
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
    ],
});
