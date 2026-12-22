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
- **Bluesky comments (new blog posts)**: Add `bskyPost` to a post's frontmatter (e.g. `bskyPost: "https://mu.social/profile/svenlaa.eu/post/<rkey>"`) to render live Bluesky likes/reposts/replies at the bottom of that post.
- **Standard.site (`site.standard.publication` & `site.standard.document`)**:
  - Bidirectional verification file lives at `/.well-known/site.standard.publication` (`at://did:plc:rks3gyeobrz5wwjonxgaijxw/site.standard.publication/self`) alongside `/.well-known/atproto-did`.
  - Add `standardRkey: "<slug>"` to any post's frontmatter to emit `<link rel="site.standard.document" href="at://...">` in its `<head>`.
  - Preview or publish your publication and documents to `eurosky.social`:
    ```bash
    pnpm publish:atproto --dry-run
    ATPROTO_APP_PASSWORD="xxxx-xxxx-xxxx-xxxx" pnpm publish:atproto
    ```

## Deploying on Caddy

Serve the generated `dist/` folder directly with Caddy's `file_server`. Because Astro builds clean `.html` files (`build.format: 'file'`, `trailingSlash: 'never'`), use `try_files` so paths like `/blog` resolve to `blog.html` without a trailing-slash redirect:

```caddy
@trailingSlash path_regexp slash ^(.+)/$
redir @trailingSlash {re.slash.1} 308

try_files {path}.html {path} {path}/index.html
file_server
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
