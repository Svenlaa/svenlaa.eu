import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';
import { getPostExcerpt } from '../lib/excerpt';

export async function GET(context: APIContext) {
    const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
        (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
    );

    return rss({
        title: SITE.name,
        description: `Writing and updates from ${SITE.author}`,
        site: context.site ?? SITE.url,
        items: posts.map((post) => ({
            title: post.data.title,
            description: getPostExcerpt(post.body, post.data.description),
            pubDate: post.data.pubDate,
            link: `/blog/${post.id}/`,
        })),
        customData: '<language>en-us</language>',
    });
}
