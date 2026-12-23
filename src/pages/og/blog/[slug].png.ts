import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { renderBlogOgImage } from '../../../lib/og';

export const getStaticPaths: GetStaticPaths = async () => {
    const posts = await getCollection('blog', ({ data }) => !data.draft);

    return posts.map((post) => ({
        params: { slug: post.id },
        props: { post },
    }));
};

interface Props {
    post: CollectionEntry<'blog'>;
}

export const GET: APIRoute = async ({ props }) => {
    const { post } = props as Props;

    const png = await renderBlogOgImage({
        title: post.data.title,
        pubDate: post.data.pubDate,
        tags: post.data.tags,
        mood: post.data.mood,
    });

    return new Response(new Uint8Array(png), {
        headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'public, max-age=31536000, immutable',
        },
    });
};
