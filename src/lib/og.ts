import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import satori, { type SatoriOptions } from 'satori';
import sharp from 'sharp';
import { SITE } from '../data/site';

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export type OgMood = 'default' | 'warm' | 'pink' | 'mistral';

export interface BlogOgInput {
    title: string;
    pubDate: Date;
    tags?: string[];
    mood?: OgMood;
}

interface MoodPalette {
    base: string;
    border: string;
    text: string;
    muted: string;
    accent: string;
}

// Flat Catppuccin Latte tokens matching src/styles/global.css
const MOOD_PALETTES: Record<OgMood, MoodPalette> = {
    default: {
        base: '#eff1f5',
        border: '#bcc0cc',
        text: '#4c4f69',
        muted: '#6c6f85',
        accent: '#8839ef',
    },
    warm: {
        base: '#fbf5e9',
        border: '#ddd0b8',
        text: '#423629',
        muted: '#7a6a58',
        accent: '#b86214',
    },
    pink: {
        base: '#faf0f5',
        border: '#dec5d2',
        text: '#4c4f69',
        muted: '#6c6f85',
        accent: '#d65db1',
    },
    mistral: {
        base: '#eff1f5',
        border: '#bcc0cc',
        text: '#4c4f69',
        muted: '#6c6f85',
        accent: '#fe640e',
    },
};

const require = createRequire(import.meta.url);
const birdAssetPath = resolve(process.cwd(), 'src/assets/svenlaa-bird.jpg');

let fontsPromise: Promise<SatoriOptions['fonts']> | null = null;
let birdDataUriPromise: Promise<string> | null = null;

function loadFonts(): Promise<SatoriOptions['fonts']> {
    if (!fontsPromise) {
        fontsPromise = Promise.all([
            readFile(require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff')),
            readFile(require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff')),
            readFile(require.resolve('@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff')),
        ]).then(([jbMedium, jbBold, notoRegular]) => [
            {
                name: 'JetBrains Mono',
                data: jbMedium,
                weight: 500,
                style: 'normal',
            },
            {
                name: 'JetBrains Mono',
                data: jbBold,
                weight: 700,
                style: 'normal',
            },
            {
                name: 'Noto Sans',
                data: notoRegular,
                weight: 400,
                style: 'normal',
            },
        ]);
    }
    return fontsPromise;
}

function loadBirdDataUri(): Promise<string> {
    if (!birdDataUriPromise) {
        birdDataUriPromise = readFile(birdAssetPath).then(
            (buf) => `data:image/jpeg;base64,${buf.toString('base64')}`
        );
    }
    return birdDataUriPromise;
}

/**
 * Wraps a monospace title into balanced lines for a given fontSize:
 * - Never splits dash-coupled words (splits only on whitespace).
 * - Prefers breaking after a comma when the title wraps to multiple lines.
 */
function wrapTitleAtSize(title: string, fontSize: number): string[] {
    const trimmed = title.trim();
    const contentWidth = OG_IMAGE_WIDTH - 84 * 2;
    // JetBrains Mono advance width (~0.6em) minus -0.03em tracking
    const maxChars = Math.floor(contentWidth / (fontSize * 0.575));

    if (trimmed.length <= maxChars) return [trimmed];

    const words = trimmed.split(/\s+/);

    // Prefer breaking right after a comma if both halves fit cleanly
    const commaIndices: number[] = [];
    for (let i = 0; i < words.length - 1; i++) {
        if (words[i].endsWith(',')) commaIndices.push(i);
    }

    if (commaIndices.length > 0) {
        let bestSplit: [string, string] | null = null;
        let bestDiff = Infinity;

        for (const idx of commaIndices) {
            const left = words.slice(0, idx + 1).join(' ');
            const right = words.slice(idx + 1).join(' ');
            if (left.length <= maxChars && right.length <= maxChars) {
                const diff = Math.abs(left.length - right.length);
                if (diff < bestDiff) {
                    bestDiff = diff;
                    bestSplit = [left, right];
                }
            }
        }

        if (bestSplit) return bestSplit;
    }

    // Greedily pack whitespace-separated words (keeping dash-coupled words intact)
    const greedyLines: string[] = [];
    let current = '';
    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (current && candidate.length > maxChars) {
            greedyLines.push(current);
            current = word;
        } else {
            current = candidate;
        }
    }
    if (current) greedyLines.push(current);

    if (greedyLines.length !== 2) return greedyLines;

    // Balance 2-line titles across whitespace boundaries
    let bestLines = greedyLines;
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
        const left = words.slice(0, i).join(' ');
        const right = words.slice(i).join(' ');
        if (left.length <= maxChars && right.length <= maxChars) {
            const diff = Math.abs(left.length - right.length);
            if (diff < bestDiff) {
                bestDiff = diff;
                bestLines = [left, right];
            }
        }
    }

    return bestLines;
}

/**
 * Picks the largest title font size where the wrapped lines fit cleanly
 * (based on longest wrapped line, not raw total character count).
 */
function layoutTitle(title: string): { fontSize: number; lines: string[] } {
    const candidates = [80, 72, 64, 56, 48];
    const maxCharsAt = (size: number) => Math.floor((OG_IMAGE_WIDTH - 84 * 2) / (size * 0.575));

    // Prefer 1 line at 80px if it fits naturally
    const singleAt80 = wrapTitleAtSize(title, 80);
    if (singleAt80.length === 1 && singleAt80[0].length <= maxCharsAt(80)) {
        return { fontSize: 80, lines: singleAt80 };
    }

    // Otherwise pick the largest size that fits in <= 2 lines without overflowing
    for (const size of candidates.slice(1)) {
        const lines = wrapTitleAtSize(title, size);
        const maxLen = Math.max(...lines.map((l) => l.length));
        if (lines.length <= 2 && maxLen <= maxCharsAt(size)) {
            return { fontSize: size, lines };
        }
    }

    return { fontSize: 48, lines: wrapTitleAtSize(title, 48) };
}

interface VNode {
    type: string;
    props: Record<string, unknown>;
}

function h(
    type: string,
    style: Record<string, string | number>,
    children?: VNode | string | Array<VNode | string>,
    extraProps?: Record<string, unknown>
): VNode {
    return {
        type,
        props: {
            ...extraProps,
            style,
            children,
        },
    };
}

export async function renderBlogOgImage({
    title,
    pubDate,
    tags = [],
    mood = 'default',
}: BlogOgInput): Promise<Buffer> {
    const palette = MOOD_PALETTES[mood] ?? MOOD_PALETTES.default;
    const [fonts, birdDataUri] = await Promise.all([loadFonts(), loadBirdDataUri()]);

    const formattedDate = new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(pubDate);

    const visibleTags = tags.slice(0, 4);
    const { fontSize: titleFontSize, lines: titleLines } = layoutTitle(title);

    const metaItems: VNode[] = [
        h('span', { color: palette.muted }, formattedDate),
    ];

    if (visibleTags.length > 0) {
        metaItems.push(h('span', { color: palette.muted, opacity: 0.5 }, '·'));
        for (const tag of visibleTags) {
            metaItems.push(h('span', { color: palette.accent }, `#${tag}`));
        }
    }

    const tree = h(
        'div',
        {
            width: '100%',
            height: '100%',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: palette.base,
            paddingTop: 64,
            paddingRight: 84,
            paddingBottom: 64,
            paddingLeft: 84,
            fontFamily: 'Noto Sans',
            color: palette.text,
        },
        [
            // Top: circular Svenlaa bird (matching .hero-avatar on homepage) + wordmark
            h(
                'div',
                {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                },
                [
                    h(
                        'img',
                        {
                            width: 48,
                            height: 48,
                            borderRadius: 999,
                            border: `2px solid ${palette.border}`,
                            objectFit: 'cover',
                        },
                        undefined,
                        { src: birdDataUri, width: 48, height: 48 }
                    ),
                    h(
                        'div',
                        {
                            display: 'flex',
                            alignItems: 'baseline',
                            fontFamily: 'JetBrains Mono',
                            fontSize: 30,
                            letterSpacing: '-0.02em',
                        },
                        [
                            h('span', { fontWeight: 700, color: palette.text }, SITE.name),
                            h('span', { fontWeight: 500, color: palette.muted }, '.eu'),
                            h('span', { fontWeight: 500, color: palette.accent }, '/blog'),
                        ]
                    ),
                ]
            ),

            // Middle: title (JetBrains Mono), vertically centered
            h(
                'div',
                {
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    fontFamily: 'JetBrains Mono',
                    fontSize: titleFontSize,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    letterSpacing: '-0.03em',
                    color: palette.text,
                },
                titleLines.map((line) => h('span', { whiteSpace: 'nowrap' }, line))
            ),

            // Bottom: date & tags (Noto Sans)
            h(
                'div',
                {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    fontFamily: 'Noto Sans',
                    fontSize: 26,
                    fontWeight: 400,
                },
                metaItems
            ),
        ]
    );

    const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        fonts,
    });

    return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
