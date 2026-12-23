import { SITE } from '../data/site';

export interface AtprotoProfile {
    did: string;
    handle: string;
    displayName?: string;
    description?: string;
    avatarCid?: string;
    avatarUrl?: string;
    avatarThumbUrl?: string;
}

let cachedProfile: Promise<AtprotoProfile> | null = null;

/**
 * Fetches Sven's app.bsky.actor.profile record directly from his ATProto PDS
 * at build time so the site always stays in sync with his Bluesky profile picture.
 */
export function fetchAtprotoProfile(): Promise<AtprotoProfile> {
    if (cachedProfile) return cachedProfile;

    cachedProfile = (async () => {
        const { pdsUrl, did, handle } = SITE.atproto;
        const fallback: AtprotoProfile = { did, handle };

        try {
            const url = `${pdsUrl}/xrpc/com.atproto.repo.getRecord?repo=${encodeURIComponent(did)}&collection=app.bsky.actor.profile&rkey=self`;
            const res = await fetch(url, { headers: { Accept: 'application/json' } });
            if (!res.ok) return fallback;

            const data = (await res.json()) as { value?: any };
            const val = data.value ?? {};
            const avatarCid: string | undefined = val.avatar?.ref?.$link;

            return {
                did,
                handle,
                displayName: typeof val.displayName === 'string' ? val.displayName : undefined,
                description: typeof val.description === 'string' ? val.description : undefined,
                avatarCid,
                avatarUrl: avatarCid
                    ? `https://cdn.bsky.app/img/avatar/plain/${did}/${avatarCid}@jpeg`
                    : undefined,
                avatarThumbUrl: avatarCid
                    ? `https://cdn.bsky.app/img/avatar_thumbnail/plain/${did}/${avatarCid}@jpeg`
                    : undefined,
            };
        } catch {
            return fallback;
        }
    })();

    return cachedProfile;
}

/**
 * Normalizes a Bluesky post URL (from any client) or AT-URI into an AT-URI
 * and a web link using the configured `SITE.atproto.bskyAppUrl`.
 */
export function parseBskyPostRef(input: string): { atUri: string; webUrl: string } | null {
    const trimmed = input.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('at://')) {
        const m = trimmed.match(/^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([^/?#]+)/);
        if (!m) return null;
        return {
            atUri: `at://${m[1]}/app.bsky.feed.post/${m[2]}`,
            webUrl: `${SITE.atproto.bskyAppUrl}/profile/${m[1]}/post/${m[2]}`,
        };
    }

    try {
        const u = new URL(trimmed);
        const m = u.pathname.match(/^\/profile\/([^/]+)\/post\/([^/?#]+)/);
        if (!m) return null;
        const actor = m[1] === SITE.atproto.handle ? SITE.atproto.did : m[1];
        const rkey = m[2];
        return {
            atUri: `at://${actor}/app.bsky.feed.post/${rkey}`,
            webUrl: `${SITE.atproto.bskyAppUrl}/profile/${m[1]}/post/${rkey}`,
        };
    } catch {
        return null;
    }
}
