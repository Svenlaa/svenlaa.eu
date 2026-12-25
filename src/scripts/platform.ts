/**
 * Modern Web Platform enhancements & progressive-enhancement fallbacks.
 * Conditionally loads polyfills ONLY when native support is missing.
 */

// 1. Conditional polyfills (Popover API & Invoker Commands API)
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('@oddbird/popover-polyfill');
}
if (!('commandForElement' in HTMLButtonElement.prototype)) {
    import('invokers-polyfill');
}

// 2. Cross-Document View Transitions directional typing via Navigation API
const ROUTE_DEPTH = (pathname: string): number => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    if (clean === '/') return 0;
    return clean.split('/').filter(Boolean).length;
};

if ('onpageswap' in window) {
    let lastClickedPagerSlug: string | null = null;
    let activePagerEl: HTMLElement | null = null;

    const clearActivePagerVt = () => {
        if (!activePagerEl) return;
        activePagerEl.style.viewTransitionName = '';
        (activePagerEl.style as CSSStyleDeclaration & { viewTransitionClass?: string }).viewTransitionClass = '';
        activePagerEl = null;
    };

    document.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }
        const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a.pager-link');
        const slugEl = link?.querySelector<HTMLElement>('[data-vt-post-slug]');
        lastClickedPagerSlug = slugEl?.dataset.vtPostSlug ?? null;
    });

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            clearActivePagerVt();
            lastClickedPagerSlug = null;
        }
    });

    window.addEventListener('pageswap', (event: any) => {
        if (!event.viewTransition) return;
        event.viewTransition.ready?.catch(() => {});
        event.viewTransition.finished?.catch(() => {});

        let targetSlug = lastClickedPagerSlug;
        lastClickedPagerSlug = null;

        const targetUrl = event.activation?.entry?.url;
        if (targetUrl) {
            try {
                const targetPath = new URL(targetUrl).pathname
                    .replace(/\/index\.html$/, '')
                    .replace(/\.html$/, '')
                    .replace(/\/+$/, '');
                const match = targetPath.match(/^\/blog\/([^/]+)$/);
                targetSlug = match ? decodeURIComponent(match[1]) : null;
            } catch {
                // Keep click-derived fallback slug
            }
        }

        if (!targetSlug) return;
        const pagerTitle = document.querySelector<HTMLElement>(
            `[data-vt-post-slug="${CSS.escape(targetSlug)}"]`
        );
        if (!pagerTitle) return;

        const rect = pagerTitle.getBoundingClientRect();
        const isVisible =
            rect.width > 0 &&
            rect.height > 0 &&
            rect.bottom > 0 &&
            rect.top < window.innerHeight;
        if (!isVisible) return;

        clearActivePagerVt();
        pagerTitle.style.viewTransitionName = `post-title-${targetSlug}`;
        (pagerTitle.style as CSSStyleDeclaration & { viewTransitionClass?: string }).viewTransitionClass = 'post-title';
        activePagerEl = pagerTitle;

        event.viewTransition.finished?.finally(clearActivePagerVt);
    });
}

if ('onpagereveal' in window) {
    window.addEventListener('pagereveal', (event: any) => {
        if (!event.viewTransition) return;
        event.viewTransition.ready?.catch(() => {});
        event.viewTransition.finished?.catch(() => {});
        const nav = (window as any).navigation;
        if (!nav?.activation) return;

        const { from, entry, navigationType } = nav.activation;
        if (!from?.url || !entry?.url) return;

        try {
            const fromPath = new URL(from.url).pathname;
            const toPath = new URL(entry.url).pathname;
            if (fromPath === toPath) return;

            if (navigationType === 'traverse') {
                const isBack = (entry.index ?? 0) < (from.index ?? 0);
                event.viewTransition.types?.add(isBack ? 'backward' : 'forward');
                return;
            }

            const fromDepth = ROUTE_DEPTH(fromPath);
            const toDepth = ROUTE_DEPTH(toPath);
            if (toDepth > fromDepth) {
                event.viewTransition.types?.add('forward');
            } else if (toDepth < fromDepth) {
                event.viewTransition.types?.add('backward');
            }
        } catch {
            // Ignore malformed URLs
        }
    });
}

// 3. Top-layer dialog fallbacks (closedby="any" for Safari + exit animation fallback for Firefox/Safari)
let supportsDisplayTransition: boolean | undefined;
function canTransitionDisplay(): boolean {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
        return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
    return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

export async function closeDialogSmoothly(dialog: HTMLDialogElement) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
            await Promise.race([
                Promise.allSettled(animations.map((a) => a.finished)),
                new Promise((r) => setTimeout(r, 400)),
            ]);
        }
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
    }
    dialog.close();
}

document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]').forEach((dialog) => {
    // Fallback for browsers without native closedBy (e.g. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (event: PointerEvent) => {
            const rect = dialog.getBoundingClientRect();
            return (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            );
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (event) => {
            pressedOutside = isOutside(event);
        });
        dialog.addEventListener('pointerup', (event) => {
            if (pressedOutside && isOutside(event)) {
                closeDialogSmoothly(dialog);
            }
            pressedOutside = false;
        });
    }

    dialog.addEventListener('cancel', (event) => {
        if (!supportsTopLayerExit()) {
            event.preventDefault();
            closeDialogSmoothly(dialog);
        }
    });
});

// 5. Scroll progress bar: hide when article fits in viewport + JS fallback for browsers without view-timeline
const progressEl = document.querySelector<HTMLElement>('.scroll-progress');
if (progressEl) {
    const readingTarget = document.querySelector<HTMLElement>('[data-reading-target]');
    const hasScopedCssTimeline =
        Boolean(window.CSS?.supports?.('animation-timeline', 'view()')) &&
        Boolean(window.CSS?.supports?.('timeline-scope', '--article-progress'));

    const updateShortState = () => {
        if (!readingTarget) return;
        const rect = readingTarget.getBoundingClientRect();
        const fitsInViewport = rect.height <= window.innerHeight;
        progressEl.dataset.short = fitsInViewport ? 'true' : 'false';
    };

    if (readingTarget) {
        updateShortState();
        window.addEventListener('resize', updateShortState, { passive: true });
        if ('ResizeObserver' in window) {
            new ResizeObserver(updateShortState).observe(readingTarget);
        }
    }

    const needsJsFallback = readingTarget
        ? !hasScopedCssTimeline
        : !window.CSS?.supports?.('animation-timeline', 'scroll()');

    if (needsJsFallback) {
        const updateProgress = () => {
            if (readingTarget) {
                const rect = readingTarget.getBoundingClientRect();
                const start = rect.top + window.scrollY;
                const end = start + rect.height - window.innerHeight;
                const scrollable = end - start;
                const ratio = scrollable > 0 ? Math.min(1, Math.max(0, (window.scrollY - start) / scrollable)) : 0;
                progressEl.style.transform = `scaleX(${ratio})`;
            } else {
                const scrollable = document.documentElement.scrollHeight - window.innerHeight;
                const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
                progressEl.style.transform = `scaleX(${ratio})`;
            }
        };
        window.addEventListener('scroll', updateProgress, { passive: true });
        window.addEventListener('resize', updateProgress, { passive: true });
        updateProgress();
    }
}

// 6. Copy-to-clipboard buttons (Async Clipboard API with non-HTTPS fallback)
async function copyText(text: string): Promise<boolean> {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to execCommand fallback
        }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
        ok = document.execCommand('copy');
    } catch {
        ok = false;
    }
    ta.remove();
    return ok;
}

const copyTimers = new WeakMap<HTMLButtonElement, number>();

function flashCopied(btn: HTMLButtonElement, label: string) {
    const original = btn.dataset.originalLabel ?? btn.textContent?.trim() ?? 'Copy';
    btn.dataset.originalLabel = original;
    btn.textContent = label;
    btn.dataset.copied = 'true';

    const prevTimer = copyTimers.get(btn);
    if (prevTimer) window.clearTimeout(prevTimer);
    copyTimers.set(
        btn,
        window.setTimeout(() => {
            btn.textContent = original;
            delete btn.dataset.copied;
            copyTimers.delete(btn);
        }, 1800)
    );
}

document.addEventListener('click', async (event) => {
    const btn = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-copy-text]');
    if (!btn) return;
    const text = btn.dataset.copyText;
    if (!text) return;
    const copied = await copyText(text);
    flashCopied(btn, copied ? (btn.dataset.copiedLabel ?? 'Copied!') : 'Failed');
});
