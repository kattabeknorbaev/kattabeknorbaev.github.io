# kattabeknorbaev.github.io

My personal site. Terminal / phosphor theme, plain HTML + CSS + one JS
file. No framework, no build step, no dependencies, no trackers.

Live at <https://kattabeknorbaev.github.io>.

```
.
├── index.html          home — intro, ls, availability
├── about.html          the long version + timeline
├── projects.html       what I've built
├── writing.html        post index
├── now.html            /now page
├── 404.html            served by GitHub Pages, not on file://
├── writing/            posts; hello.html doubles as the template
├── css/style.css       every colour and size lives in :root at the top
├── js/main.js          theme toggle, typed intro, the live prompt
├── assets/favicon.svg
└── robots.txt
```

## Running it locally

Open `index.html` in a browser. That's it.

For a local server, so `404.html` behaves the way it does in production:

```bash
python -m http.server 4321
```

## Adding a post

1. Copy `writing/hello.html` to `writing/your-slug.html`.
2. Change the `<title>`, the description meta, the `<h1>`, both dates, the body.
3. Add a line to the `.posts` list in `writing.html`.

For posts hosted elsewhere, link out from `writing.html` and tag them with
`<span class="ext">[telegraph]</span>`.

Copy that's not finished yet goes in `<span class="todo">…</span>`, which
renders in amber with a dotted underline so it can't ship by accident.

## Retheming

Everything is driven by custom properties at the top of `css/style.css`:

```css
--bg: #0a0a0b;      /* background            */
--text: #d7d3ca;    /* body copy             */
--dim: #857f75;     /* secondary / shell dim */
--accent: #ffb000;  /* amber phosphor        */
```

New visitors get green with the CRT effect off; that's set by `data-theme` and
`data-crt` on each page's `<html>` tag. The amber palette is the base in `:root`,
and green overrides it under `:root[data-theme="green"]`. Visitors switch with
the button in the header, and the choice is remembered in `localStorage` under
`kb2:theme` and `kb2:crt`.

## The prompt

The `$` line at the bottom of each page is real:

```
help  ls  about  projects  writing  now  home  whoami  contact  book
cd  cat  open  theme  crt  clear  date  pwd  uname  echo  neofetch
```

Tab completes, ↑/↓ walk history, Ctrl-L clears. Start typing anywhere on the
page and focus jumps to the prompt. Add commands in the `COMMANDS` object in
`js/main.js` — each one is a function that calls `say(...)`.

There are a few unlisted ones. `sudo` is worth trying.

## The crt button

It does three things at once, because on a near-black page darkening alone is
invisible: scanlines over everything, a phosphor bloom on the text
(`text-shadow`), and a slow flicker. The bloom is the part you actually notice.
All of it lives under `:root[data-crt="on"]` in `css/style.css`; the flicker is
disabled for anyone with reduced-motion on.

It's off by default. To turn it on for everyone, change `data-crt="off"` to
`"on"` in each `<html>` tag.

## Accessibility & fallbacks

- Works with JavaScript off — every page is plain, crawlable HTML. Only the
  prompt, the typed intro and the toggles need JS.
- Respects `prefers-reduced-motion` (no typing animation, no CRT flicker).
- External links open in a new tab with `rel="noopener noreferrer"`; internal
  ones stay in the same tab.
- Skip link, focus rings, `aria-current` on the active nav item, real landmarks.

## Deploying

This repo is served by GitHub Pages from `main` at the repository root, which is
why it's named `kattabeknorbaev.github.io`. Push to `main` and it redeploys.

Any other static host works the same way — Netlify, Vercel and Cloudflare Pages
all take it with no build command and publish directory `.`.

## Licence

Code is MIT. The writing is mine — please don't republish it as your own.
