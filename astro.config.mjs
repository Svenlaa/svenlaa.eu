import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
    site: 'https://svenlaa.eu',
    trailingSlash: 'never',
    integrations: [
        mdx(),
        sitemap({
            filter: (page) => !page.endsWith('/apps/puzzle-alarm/thanks'),
        }),
    ],
    build: {
        format: 'file',
    },
    markdown: {
        smartypants: false,
        shikiConfig: {
            themes: {
                light: 'catppuccin-latte',
                dark: 'catppuccin-mocha',
            },
        },
    },
    vite: {
        build: {
            target: 'esnext',
        },
    },
});
