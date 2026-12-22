import { SITE } from '../data/site';

export interface TealArtist {
    artistName: string;
    artistMbId?: string;
}

export interface TealPlay {
    uri: string;
    trackName: string;
    artists: string[];
    releaseName?: string;
    duration?: number;
    playedTime: string;
    musicServiceUri?: string;
    isrc?: string;
}

export interface TealNowPlaying {
    isPlaying: boolean;
    trackName: string;
    artists: string[];
    releaseName?: string;
    duration?: number;
    time?: string;
    expiry?: string;
}

export interface TealSnapshot {
    nowPlaying: TealNowPlaying | null;
    recentPlays: TealPlay[];
    fetchedAt: string;
}

function normalizeArtists(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .map((a: any) => (typeof a === 'string' ? a : a?.artistName))
        .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0);
}

/**
 * Fetches latest teal.fm status and recent plays directly from Sven's ATProto PDS.
 * Called at build time for instant zero-CLS static SSR fallback, and again on the
 * client for live updates.
 */
export async function fetchTealSnapshot(limit = 8): Promise<TealSnapshot> {
    const { pdsUrl, did, playCollection, statusCollection } = SITE.atproto;
    const playsUrl = `${pdsUrl}/xrpc/com.atproto.repo.listRecords?repo=${encodeURIComponent(did)}&collection=${encodeURIComponent(playCollection)}&limit=${limit}`;
    const statusUrl = `${pdsUrl}/xrpc/com.atproto.repo.listRecords?repo=${encodeURIComponent(did)}&collection=${encodeURIComponent(statusCollection)}&limit=1`;

    let nowPlaying: TealNowPlaying | null = null;
    let recentPlays: TealPlay[] = [];

    try {
        const [playsRes, statusRes] = await Promise.all([
            fetch(playsUrl, { headers: { Accept: 'application/json' } }),
            fetch(statusUrl, { headers: { Accept: 'application/json' } }),
        ]);

        if (playsRes.ok) {
            const data = (await playsRes.json()) as { records?: Array<{ uri: string; value: any }> };
            recentPlays = (data.records ?? [])
                .map((rec) => ({
                    uri: rec.uri,
                    trackName: String(rec.value?.trackName ?? '').trim(),
                    artists: normalizeArtists(rec.value?.artists ?? rec.value?.artistNames),
                    releaseName: rec.value?.releaseName ? String(rec.value.releaseName) : undefined,
                    duration: typeof rec.value?.duration === 'number' ? rec.value.duration : undefined,
                    playedTime: String(rec.value?.playedTime ?? rec.value?.createdAt ?? ''),
                    musicServiceUri: rec.value?.musicServiceUri ? String(rec.value.musicServiceUri) : undefined,
                    isrc: rec.value?.isrc ? String(rec.value.isrc) : undefined,
                }))
                .filter((p) => p.trackName.length > 0);
        }

        if (statusRes.ok) {
            const data = (await statusRes.json()) as { records?: Array<{ value: any }> };
            const status = data.records?.[0]?.value;
            const item = status?.item;
            const trackName = typeof item?.trackName === 'string' ? item.trackName.trim() : '';
            const expiry = typeof status?.expiry === 'string' ? status.expiry : undefined;
            const notExpired = !expiry || new Date(expiry).getTime() > Date.now();
            if (trackName && notExpired) {
                nowPlaying = {
                    isPlaying: true,
                    trackName,
                    artists: normalizeArtists(item?.artists ?? item?.artistNames),
                    releaseName: item?.releaseName ? String(item.releaseName) : undefined,
                    duration: typeof item?.duration === 'number' ? item.duration : undefined,
                    time: status?.time,
                    expiry,
                };
            }
        }
    } catch {
        // Build or network offline fallback — returns empty gracefully
    }

    return {
        nowPlaying,
        recentPlays,
        fetchedAt: new Date().toISOString(),
    };
}
