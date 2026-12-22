import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
    site: 'https://svenlaa.eu',
    trailingSlash: 'ignore',
    integrations: [mdx(), sitemap()],
    build: {
        format: 'directory',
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
