# Looking after zerosicx

Run `npm ci`, then `npm run dev`. The village is at `/`. The house, letters and resource bag live at `/world/`, `/garden/` and `/resources/`. Run `npm test` and `npm run build` before review. The build produces real HTML in `dist/`. See Publish below for putting it live.

## Add a post

Create `content/articles/2026-12-17-garden-notes.md` with this structure. Replace the example text with your own. Use a unique lowercase filename with hyphens. It becomes the URL.

```markdown
---
title: Garden notes
date: 2026-12-17
tags: [projects]
references:
  - title: Phaser
    url: https://phaser.io/
---
A note from the garden.
```

Run `npm run build`. Check `dist/garden/2026-12-17-garden-notes/index.html` and the new letter on the garden page. References are optional. The first tag chooses the flower. Learning, projects and thoughts have their own art. Other topics use the thoughts flower. Dates use UTC.

## Add a resource

Create `content/resources/phaser.md`. Use one file per item, with a unique lowercase slug made of letters, numbers and hyphens. The example also creates a collection.

```markdown
---
title: Phaser
kind: tool
maker: Phaser Studio
link: https://phaser.io/
summary: A game framework for the web.
time: Self-paced
cost: Free
what you get: A game framework
catch: Requires JavaScript
date: 2026-12-17
collection: Game tools
icon: tool
---
```

Run `npm run build`. Check `dist/resources/phaser/index.html` and `dist/resources/collections/game-tools/index.html`. A missing required field stops the build and names the file and field. Quote YAML values containing a colon followed by a space.

- Use `tool`, `course`, `template` or `read`. A template without a maker defaults to Hannah. Give a read its author's name as maker.
- The optional `collection` groups items with the same label. Add `source post link` only when the source post is public. Both links must start with HTTP or HTTPS.
- To offer a PDF you made, put it in `public/downloads/` with a lowercase, hyphenated name and set `link: /downloads/your-file.pdf`. The button then reads Download the PDF and opens the file in a new tab, where readers can save it. The build stops if the file is missing. Cloudflare serves it with the site, so keep each file under 25 MiB.
- An optional `note` is Hannah's own wording beside her portrait. The optional `icon` can be `cap`, `film`, `book`, `tool`, `page`, `list` or `mug`. Put the date the item was added in `date`.
- To link a bookshelf line, use the published read's title in that line.

## Change a social link or dialogue

Edit `socials` in `scripts/pages/config.ts`. Use the full profile URL. An empty string hides that link. Extra entries in `links` without a building appear below the street.

For a new tea-table line, add a quoted string to `ROOM_LINES.tea` in `src/data/musings.ts`. The same file holds greetings, thoughts, farewells and the house garden's lines (`YARD_LINES`). Earlier object dialogue lives in `DIALOGUES` in `src/scenes/BedroomScene.ts`. Check the speaker, portrait and sequence in the game. The action button advances text and B cancels.

## Preview and art

Dev-only previews include `/garden/?posts=40`, `/resources/?resources=8` and `/?view=extra`. Refresh a route after adding content. The Vite plugin in `scripts/pages/plugin.ts` generates the same routes on request and at build time.

The approved images live in `public/assets/pages/`. After changing the art, run the matching script in `scripts/sprites/`: `room-layers.mjs` for the bedroom or house garden, `hedge.mjs` for the bushes, `fountain.mjs` for the water. The original game sprite generator uses `npm run sprites` on a Node version with TypeScript stripping. The production build needs only the checked-in artwork.

## Publish

The site lives at https://zerosicx.bunly.net on Cloudflare, set up in `wrangler.jsonc`. A new domain goes in `routes` there.

Push to `main` and `.github/workflows/deploy.yml` tests, builds and publishes it. A failing test stops the publish. It signs in with the `CLOUDFLARE_API_TOKEN` secret in the GitHub repository settings; if that token expires, make a new one in Cloudflare from the "Edit Cloudflare Workers" template and replace the secret.

To publish by hand, run `npm test`, then `npx wrangler@4 deploy`.
