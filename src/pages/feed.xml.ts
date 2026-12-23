import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';
import { getPostExcerpt } from '../lib/excerpt';

// Posts migrated from the old /bloggo/ site. Preserve their original <guid>
// values so existing RSS subscribers don't get a flood of unread duplicates.
const LEGACY_BLOGGO_SLUGS = new Set([
    'want-to-love-mistral',
    'bonus-post',
    'time-notation',
    '2024-recap',
    'share',
    'limits-of-being-self-taught',
    'language-learning',
    'sunday-walks',
    'no-more-products-here',
    'free-library',
    'sony-1000xm5-pink',
    'apple-music-android',
    'apps-i-love',
    'warm-lights',
    'i-dislike-ebooks',
    'welcome',
    'water-bottle',
    'one-bloggo-post-a-day',
    'a-bad-outlook',
    'itll-be-funny',
    'tech-stack',
    'why-i-run',
    'im-here-now',
]);

export async function GET(context: APIContext) {
    const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
        (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
    );

    return rss({
        title: SITE.name,
        description: `Writing and updates from ${SITE.author}`,
        site: context.site ?? SITE.url,
        trailingSlash: false,
        items: posts.map((post) => ({
            title: post.data.title,
            description: getPostExcerpt(post.body, post.data.description),
            pubDate: post.data.pubDate,
            link: `/blog/${post.id}`,
            ...(LEGACY_BLOGGO_SLUGS.has(post.id) && {
                customData: `<guid isPermaLink="false">bloggo/${post.id}/</guid>`,
            }),
        })),
        customData: '<language>en-us</language>',
    });
}
