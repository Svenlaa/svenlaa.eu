import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
    site: 'https://svenlaa.eu',
    trailingSlash: 'never',
    integrations: [
        mdx(),
        sitemap({
            filter: (page) => {
                const { pathname } = new URL(page);
                return (
                    pathname !== '/apps/puzzle-alarm/thanks' &&
                    pathname !== '/feed' &&
                    pathname !== '/bloggo' &&
                    !pathname.startsWith('/bloggo/') &&
                    !pathname.startsWith('/playground/')
                );
            },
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
