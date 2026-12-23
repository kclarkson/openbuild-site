# openbuild-site

The theopenbuild.com site. Hugo builds the HTML, and a Cloudflare Worker serves it with the form handler in `src/index.js`.

## Setup

- Hugo v0.170.1 or later (`brew install hugo`). The build fails on anything older.
- Node 22 or later, then run `npm install` to get Wrangler, Bootstrap and the CSS trimmer. The Hugo build fails without it.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Builds with Hugo and runs the Worker locally. Rebuilds when `assets/`, `content/`, `layouts/`, `static/` or `hugo.toml` change. |
| `hugo server` | Fast template preview with live reload. The forms don't work here because `/api/forms` needs the Worker. |
| `npm run build` | Production build into `public/` |
| `npm run deploy` | Builds, then deploys the Worker and assets |

`wrangler.jsonc` runs the Hugo build before every `wrangler dev` and `wrangler deploy`. `public/` is build output, so don't edit it and don't commit it.

## Where things live

| What | Where |
|---|---|
| Page bodies (HTML) plus title, description and social text | `content/` (`_index.html` is the home page) |
| Home page hero copy and background image | `[hero]` in the front matter of `content/_index.html` |
| Main nav, footer nav, nav button, footer tagline, OG image | `hugo.toml` (`[menus]` and `[params]`) |
| `<head>`, header, footer and nav markup | `layouts/_partials/` |
| Shortcodes for page bodies (`img`, `cfp`) | `layouts/_shortcodes/` |
| Page shell | `layouts/baseof.html`; `home.html`, `page.html` and `404.html` fill it in |
| Home page JSON-LD | `layouts/_partials/schema/home.html`, turned on by `schema = "home"` |
| CSS (`tokens.css` holds the design tokens as CSS variables) | `assets/css/`, combined with trimmed Bootstrap, minified and fingerprinted at build |
| Fonts | `static/fonts/`, declared in `assets/css/fonts.css` |
| Photos | `assets/img/`, resized to WebP at build |
| JS, favicon, OG image, robots.txt | `static/` (served as-is) |

## Page front matter

```toml
+++
title = "Shown in <title>"
description = "Meta description"
ogTitle = "Optional; defaults to title"
ogDescription = "Optional; defaults to description"
footerTagline = "Optional; overrides params.tagline"
schema = "home"                  # optional: renders _partials/schema/<name>.html
+++
```

## Buttons

In page sections, a pair of buttons is a navy outline first and a burnt-orange outline second, both turning solid on hover and the same size (add `ob-btn-lg` to both for large). The home hero is the exception: solid green first, white outline second. On a navy band, use `ob-btn-inv` instead of a navy outline.

| Class | Look | Use |
|---|---|---|
| `ob-btn-out` | Navy outline, solid navy on hover | First button in a page section; also a lone section button |
| `ob-btn-orange` | Burnt-orange outline, solid burnt orange on hover | Second button in a page section |
| `ob-btn-go` | Solid green | The home hero's main button and the ticket's "Get your pass" |
| `ob-btn-inv` | White outline, solid white on hover | Buttons on navy, like the hero's second button |
| `ob-btn-navy` | Solid navy | Available; the mobile menu button uses this look |

## Shortcodes

Use these in page bodies.

```
{{< img src="img/day1-workshop.jpg" alt="..." class="..." sizes="(min-width: 992px) 380px, 100vw" loading="lazy" >}}
```
Outputs a WebP `<img>` with a `srcset` at 480, 800, 1200 and 1600px (never wider than the original), plus width and height. Put the photo in `assets/img/`. Set `sizes` to how wide the image is shown, and use `loading="lazy"` for anything below the first screen.

```
{{< cfp >}}
```
The call for proposals band. All params are optional: `eyebrow`, `heading`, `lead`, `label` (button text), `url` (defaults to `/speak/`).

## Using more of Bootstrap

The build trims Bootstrap's CSS to what the site uses. Use any Bootstrap class in a template or page and its CSS is included on the next build. This happens in `npm run dev` and `hugo server` too, so a missing style shows up locally.

The exception is classes that only Bootstrap's JavaScript adds, like `modal-backdrop`. Add those to `safelist` in `postcss.config.js`; the comments there list the common ones. If a new class on a table cell doesn't show up in `hugo server`, restart it.

When you upgrade Bootstrap, change the version in both `package.json` (CSS) and `layouts/baseof.html` (JS).

## Notes

- Nav links that start with `/#` point at sections of the home page. On the home page itself they render as `#section`.
- `aria-current="page"` is set on the link to the current page, in both the main and footer navs.
- Below 992px the main nav moves into a full-screen Bootstrap offcanvas menu (`.offcanvas-lg`). `site.js` closes the menu before it scrolls to a section on the same page.
- Bootstrap's JS (5.3.8, from jsDelivr) and `/js/site.js` load on every page.
- The Worker in `src/index.js` caches the fingerprinted CSS, the resized images and the fonts for a year. Give a changed font file a new name.
- Hugo builds `sitemap.xml`. Pages are picked up automatically.
- Dark mode: a script in `head.html` sets `data-theme` on `<html>` from the visitor's saved choice, otherwise their system setting. The moon/sun button in the header switches and remembers it. Dark colours live in `tokens.css` under `:root[data-theme="dark"]`; add a dark value there for any new colour token.
