#!/usr/bin/env node
/**
 * Publishes site.standard.publication ("self") and site.standard.document records
 * for blog posts in src/content/blog/ to your ATProto PDS (eurosky.social).
 *
 * Usage:
 *   npm run publish:atproto -- --dry-run
 *   ATPROTO_APP_PASSWORD="xxxx-xxxx-xxxx-xxxx" npm run publish:atproto
 *   ATPROTO_APP_PASSWORD="xxxx-xxxx-xxxx-xxxx" npm run publish:atproto -- --slug my-new-post
 */

import fs from 'node:fs';
import path from 'node:path';

const PDS = process.env.ATPROTO_PDS ?? 'https://eurosky.social';
const DID = 'did:plc:rks3gyeobrz5wwjonxgaijxw';
const HANDLE = 'svenlaa.eu';
const SITE_URL = 'https://svenlaa.eu';
const PUB_RKEY = 'self';
const PUB_URI = `at://${DID}/site.standard.publication/${PUB_RKEY}`;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const slugIdx = args.indexOf('--slug');
const onlySlug = slugIdx !== -1 ? args[slugIdx + 1] : null;
const onlyPub = args.includes('--publication-only');

const blogDir = path.resolve(process.cwd(), 'src/content/blog');

function parseFrontmatter(raw) {
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!m) return { data: {}, body: raw };
    const data = {};
    for (const line of m[1].split(/\r?\n/)) {
        const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
        if (!kv) continue;
        const [, key, val] = kv;
        try {
            data[key] = JSON.parse(val);
        } catch {
            data[key] = val.replace(/^['"]|['"]$/g, '');
        }
    }
    return { data, body: m[2].trim() };
}

function stripMarkdown(md) {
    return md
        .replace(/^import\s.+$/gm, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_`#>~]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

async function xrpc(endpoint, { method = 'GET', token, body } = {}) {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${PDS}/xrpc/${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json;
    try {
        json = JSON.parse(text);
    } catch {
        json = text;
    }
    if (!res.ok) {
        throw new Error(`${endpoint} failed (${res.status}): ${JSON.stringify(json)}`);
    }
    return json;
}

const publicationRecord = {
    $type: 'site.standard.publication',
    url: SITE_URL,
    name: 'Svenlaa',
    description: 'I build websites and Android apps. I live in Overijssel, the Netherlands.',
    preferences: {
        showInDiscover: true,
    },
};

const files = fs
    .readdirSync(blogDir)
    .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
    .sort();

const documents = [];
for (const file of files) {
    const slug = file.replace(/\.(md|mdx)$/, '');
    if (onlySlug && slug !== onlySlug) continue;
    const raw = fs.readFileSync(path.join(blogDir, file), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    if (data.draft) continue;

    const rkey = data.standardRkey || slug;
    const plainText = stripMarkdown(body);
    const autoDesc = plainText.length <= 155 ? plainText : `${plainText.slice(0, 155).replace(/\s+\S*$/, '')}…`;
    documents.push({
        slug,
        rkey,
        record: {
            $type: 'site.standard.document',
            site: PUB_URI,
            title: String(data.title ?? slug),
            description: data.description ? String(data.description) : autoDesc,
            path: `/blog/${slug}/`,
            publishedAt: new Date(data.pubDate).toISOString(),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
            textContent: plainText,
        },
    });
}

if (dryRun) {
    console.log('=== DRY RUN: site.standard.publication ===');
    console.log(JSON.stringify({ uri: PUB_URI, record: publicationRecord }, null, 2));
    if (!onlyPub) {
        console.log(`\n=== DRY RUN: ${documents.length} site.standard.document record(s) ===`);
        for (const doc of documents.slice(0, 3)) {
            console.log(
                JSON.stringify(
                    {
                        uri: `at://${DID}/site.standard.document/${doc.rkey}`,
                        record: { ...doc.record, textContent: `${doc.record.textContent.slice(0, 80)}…` },
                    },
                    null,
                    2
                )
            );
        }
        if (documents.length > 3) console.log(`...and ${documents.length - 3} more.`);
    }
    process.exit(0);
}

const password = process.env.ATPROTO_APP_PASSWORD;
if (!password) {
    console.error('Missing ATPROTO_APP_PASSWORD environment variable (create a Bluesky App Password, or run with --dry-run).');
    process.exit(1);
}

const session = await xrpc('com.atproto.server.createSession', {
    method: 'POST',
    body: { identifier: HANDLE, password },
});

const token = session.accessJwt;

await xrpc('com.atproto.repo.putRecord', {
    method: 'POST',
    token,
    body: {
        repo: DID,
        collection: 'site.standard.publication',
        rkey: PUB_RKEY,
        record: publicationRecord,
    },
});
console.log(`Published ${PUB_URI}`);

if (!onlyPub) {
    for (const doc of documents) {
        await xrpc('com.atproto.repo.putRecord', {
            method: 'POST',
            token,
            body: {
                repo: DID,
                collection: 'site.standard.document',
                rkey: doc.rkey,
                record: doc.record,
            },
        });
        console.log(`Published at://${DID}/site.standard.document/${doc.rkey}`);
    }
}
