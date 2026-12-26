import { execSync } from 'node:child_process';
import { SITE } from '../data/site';

export interface BuildInfo {
    builtAtIso: string;
    builtAtDisplay: string;
    commitSha: string | null;
    commitShort: string | null;
    commitUrl: string | null;
}

function resolveCommitSha(): string | null {
    const envSha =
        process.env.SOURCE_COMMIT ||
        process.env.GITHUB_SHA ||
        process.env.COMMIT_SHA ||
        process.env.CF_PAGES_COMMIT_SHA;
    if (envSha && /^[0-9a-f]{7,40}$/i.test(envSha.trim())) {
        return envSha.trim();
    }
    try {
        const out = execSync('git rev-parse HEAD', {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        return out || null;
    } catch {
        return null;
    }
}

const now = new Date();
const commitSha = resolveCommitSha();
const commitShort = commitSha ? commitSha.slice(0, 7) : null;

const builtAtDisplay = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: SITE.timeZone,
    timeZoneName: 'short',
}).format(now);

export const BUILD_INFO: BuildInfo = {
    builtAtIso: now.toISOString(),
    builtAtDisplay,
    commitSha,
    commitShort,
    commitUrl: commitSha ? `${SITE.repoUrl}/commit/${commitSha}` : null,
};
