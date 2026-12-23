# svenlaa.eu

Personal website, blog, live [teal.fm](https://teal.fm/profile/svenlaa.eu) listening feed, and Android apps home for Sven Lammertink — built with [Astro](https://astro.build) and native modern web platform APIs.

## Commands

```bash
pnpm install
pnpm dev      # local dev server
pnpm check    # Astro + TypeScript check
pnpm build    # static output in dist/ (ready for Caddy)
pnpm preview  # preview built dist/ locally
```

## ATProto Integration

- **Profile picture (`app.bsky.actor.profile`)**: Pulled from `eurosky.social` at build time and shown in the hero.
- **Live music (`fm.teal.actor.status` & `fm.teal.feed.play`)**: Shows the currently playing (or most recent) track on the home page, refreshing live over ATProto Jetstream.
- **Default Bluesky client**: Configured in one place via `DEFAULT_BLUESKY_CLIENT` in `src/data/site.ts` (used for the hero profile avatar, Bluesky social link, and all blog comment links).
- **Bluesky comments (new blog posts)**: Add `bskyPost` to a post's frontmatter (any Bluesky client URL or `at://` URI) to render live Bluesky likes/reposts/replies at the bottom of that post.
- **Standard.site (`site.standard.publication` & `site.standard.document`)**:
  - Bidirectional verification file lives at `/.well-known/site.standard.publication` (`at://did:plc:rks3gyeobrz5wwjonxgaijxw/site.standard.publication/self`) alongside `/.well-known/atproto-did`.
  - Add `standardRkey: "<slug>"` to any post's frontmatter to emit `<link rel="site.standard.document" href="at://...">` in its `<head>`.

## Deploying on Caddy

Serve the generated `dist/` folder directly with Caddy's `file_server`. Because Astro builds clean `.html` files (`build.format: 'file'`, `trailingSlash: 'never'`), use `try_files` so paths like `/blog` resolve to `blog.html` without a trailing-slash redirect:

```caddy
@trailingSlash path_regexp slash ^(.+)/$
redir @trailingSlash {re.slash.1} 308

try_files {path}.html {path} {path}/index.html
file_server

handle_errors {
    @404 expression {err.status_code} == 404
    handle @404 {
        rewrite * /404.html
        file_server
    }
}
```

### Optional: Proxying teal.fm ATProto requests through Caddy

Currently, teal.fm plays are fetched at build time for instant rendering and refreshed live from `https://eurosky.social` (which sends `access-control-allow-origin: *`). If you later prefer to proxy XRPC requests through `svenlaa.eu`, add this block to your `Caddyfile` and set `SITE.atproto.pdsUrl = '/api/atproto'` in `src/data/site.ts`:

```caddy
handle_path /api/atproto/* {
    reverse_proxy https://eurosky.social {
        header_up Host eurosky.social
    }
}
```
