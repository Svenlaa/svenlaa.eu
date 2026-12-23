export type SocialEasterEgg = 'bluesky' | 'teal' | 'github' | 'gitlab' | 'signal' | 'linkedin' | 'email' | 'rss';

export interface SocialLink {
    label: string;
    handle: string;
    href: string;
    accent: 'blue' | 'teal' | 'green' | 'peach' | 'mauve' | 'sapphire' | 'red' | 'subtext';
    easterEgg?: SocialEasterEgg;
    rel?: string;
}

export interface NavItem {
    label: string;
    href: string;
}

const ATPROTO_HANDLE = 'svenlaa.eu';

/**
 * Default Bluesky web client origin used for all Bluesky links site-wide
 * (profile avatar, social link, and blog comments).
 * Examples: 'https://mu.social', 'https://bsky.app', 'https://deer.social'
 */
export const DEFAULT_BLUESKY_CLIENT = 'https://bsky.app';

const BSKY_APP_URL = DEFAULT_BLUESKY_CLIENT.replace(/\/+$/, '');

export const SITE = {
    name: 'Svenlaa',
    domain: 'svenlaa.eu',
    url: 'https://svenlaa.eu',
    repoUrl: 'https://github.com/Svenlaa/svenlaa.eu',
    author: 'Sven Lammertink',
    timeZone: 'Europe/Amsterdam',
    bio: 'I build websites and Android apps. I live in Overijssel, the Netherlands.',
    roles: ['a web developer', 'a software engineer', 'a nerd', 'a code detective', 'a frog enthusiast'],
    socialsHeadings: ['Other places', 'Elsewhere', 'Also at', 'Other ponds'],
    home: {
        recentPostsCount: 6,
    },
    nav: [
        { label: 'Home', href: '/' },
        { label: 'Blog', href: '/blog' },
        { label: 'Apps', href: '/apps' },
    ] satisfies NavItem[],
    atproto: {
        did: 'did:plc:rks3gyeobrz5wwjonxgaijxw',
        handle: ATPROTO_HANDLE,
        bskyAppUrl: BSKY_APP_URL,
        profileUrl: `${BSKY_APP_URL}/profile/${ATPROTO_HANDLE}`,
        /**
         * Direct ATProto PDS endpoint (CORS enabled).
         * If you later add a Caddy reverse_proxy (e.g. /api/atproto/*),
         * swap this URL to '/api/atproto' in one place.
         */
        pdsUrl: 'https://eurosky.social',
        jetstreamUrl: 'wss://jetstream2.us-east.bsky.network/subscribe',
        tealProfileUrl: `https://teal.fm/profile/${ATPROTO_HANDLE}`,
        playCollection: 'fm.teal.feed.play',
        statusCollection: 'fm.teal.actor.status',
        pollIntervalMs: 30_000,
    },
} as const;

export const SOCIALS: SocialLink[] = [
    {
        label: 'Bluesky',
        handle: '@svenlaa.eu',
        href: SITE.atproto.profileUrl,
        accent: 'blue',
        easterEgg: 'bluesky',
        rel: 'me',
    },
    {
        label: 'teal.fm',
        handle: '@svenlaa.eu',
        href: SITE.atproto.tealProfileUrl,
        accent: 'teal',
        easterEgg: 'teal',
        rel: 'me',
    },
    {
        label: 'GitHub',
        handle: 'Svenlaa',
        href: 'https://github.com/Svenlaa',
        accent: 'green',
        easterEgg: 'github',
        rel: 'me',
    },
    {
        label: 'GitLab',
        handle: '@Svenlaa',
        href: 'https://gitlab.com/Svenlaa',
        accent: 'peach',
        easterEgg: 'gitlab',
        rel: 'me',
    },
    {
        label: 'Signal',
        handle: 'sven.39',
        href: 'https://signal.me/#eu/QeOy4DCNpX_jmOxYPhOyaIJVPz7rcykYdx__Sz4Hub5QTQz4_7dIeKKwMg6mUcii',
        accent: 'blue',
        easterEgg: 'signal',
    },
    {
        label: 'LinkedIn',
        handle: 'in/svenlaa',
        href: 'https://linkedin.com/in/svenlaa',
        accent: 'blue',
        easterEgg: 'linkedin',
        rel: 'me',
    },
    {
        label: 'Email',
        handle: 'mail@svenlaa.com',
        href: 'mailto:mail@svenlaa.com',
        accent: 'green',
        easterEgg: 'email',
    },
    {
        label: 'RSS',
        handle: '/feed.xml',
        href: '/feed.xml',
        accent: 'peach',
        easterEgg: 'rss',
    },
];
