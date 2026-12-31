# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a personal website built with Astro, featuring blog posts and work experience sections. The homepage is a small pixel world ("Living Light") with the time of day and season in Berlin; reading pages show a strip of it. The site uses TypeScript, Tailwind CSS, and Astro's content collections for managing structured content.

## Commands

**Development:**
```bash
npm run dev       # Start dev server at localhost:4321
npm run build     # Build production site to ./dist/
npm run preview   # Preview production build locally
```

**Note:** This project uses `npm` as the package manager. Node >= 22.23.4 required (pinned in `.node-version`).

**Linting & Formatting (Biome):**
```bash
npm run lint      # Lint with Biome
npm run lint:fix  # Lint and auto-fix
npm run format    # Format with Biome
npm run check     # Lint + format combined (auto-fix)
npm run typecheck # Type-check .astro and .ts files (astro check)
```

**Tests** (Node's built-in runner, for the pure functions of the scene):
```bash
npm test
```

**TypeScript** stays on 6.x until `@astrojs/check` supports 7.

## Architecture

### Content Collections

The site uses Astro Content Collections with Zod schemas for type-safe content:

- **`posts`** (`src/content/posts/`): Blog posts with frontmatter
  - Schema: `title`, `category` (photography|development), `published` (default: false), `date`, `description`
  - In dev mode, all posts are shown. In production, only `published: true` posts appear
  - Stored as Markdown files (`.md`)

- **`work-experience`** (`src/content/work-experience/`): Company data
  - Schema: `title`, `start_date`, `end_date` (optional), `position`, `stack` (array), `description` (optional, array of strings), `points` (optional), `order`
  - Stored as YAML files (`.yaml` or `.yml`)
  - Sorted by `order` field (descending)

- **`ideas`** (`src/content/ideas/`): Small things Marat wanted to exist
  - Schema: `title`, `description` (why it exists), `date`, `image` (pixel art next to the file), `url`, `repo`
  - Stored as YAML files. Sorted by `date`; the two newest also stand in the workshop on Home
  - The pictures are drawn after the real apps by `node scripts/idea-pictures.mjs`; add a function there for a new idea, never a plain screenshot
  - Say why the thing exists. No excuses or notes about who wrote the code, and no language of the app

### Path Aliases

Import paths use these aliases (configured in `tsconfig.json`):
```ts
import Layout from "@layouts/Layout.astro";
import PostCard from "@components/posts/PostCard.astro";
import { sortByDateDesc } from "@utils/date";
import type { PlaceId } from "@scene/types";
import { setUpControls } from "@scripts/controls";
```

### Page Structure

- **`src/pages/index.astro`**: Homepage, the world. The text of Home stands in the sky and in things to click (`Spot.astro`); the other sections use the card. Each `data-section` belongs to a place in the scene; `/#blog` opens one directly
  - Every section has its content below the world, in a `<Below section="…" id="…">` (`components/world/Below.astro`): the CV for Home, the list of ideas, the list of posts. Scrolling down turns the stage into the strip, scrolling up goes back to the world. A new section gets one too, not a page of its own
  - `/#about`, `/#all-ideas` and `/#all-posts` open the page scrolled down; `/about` and `/ideas` redirect there
- **`src/pages/posts/[...page].astro`**: Blog listing with pagination (`POSTS_PER_PAGE`); the first page is also below the cabin
- **`src/pages/posts/[...slug].astro`**: Individual blog post pages
- **`src/pages/terms.astro`**: Terms of use. They also cover marat.dev and its subdomains, whose sites link here
- **`src/pages/rss.xml.ts`**: RSS feed endpoint
- **`src/pages/404.astro`**: Custom 404 page

### Styling

- **Tailwind CSS** with tokens and base styles in `src/layouts/base.css`
- **Font**: Atkinson Hyperlegible Next Variable for all text; never a pixel font
- **Design System**: See `DESIGN_SYSTEM.md`
- The breakpoint is 700px (`min-[700px]:`), and 1000px for the contents list of a post
- Dark mode via `prefers-color-scheme`, independent of the hour in the scene
- Component classes: `.panel`, `.button`, `.lead`, `.facts`, `.prose`

### Scene (`src/scene/`)

- `bake.ts` paints the layers of a season in `bake.worker.ts`; `light.ts` colours them for the hour; `render.ts` draws one frame; `scene.ts` runs the loop and the walk; `camera.ts` decides how large the world is and where it lies
- `windows.ts` cuts the windows out of the baked strip into a small atlas; `light.ts` puts them back, on or off, when the light changes
- The loop draws 30 frames per second while the hiker stands and every frame while the camera moves
- Never draw the canvas onto itself row by row; reflections read from `mirrorOf` in `render.ts`
- `clock.ts`, `sun.ts` and `camera.ts` are pure and tested. Their tests run in plain Node, so they must not import through path aliases at run time
- `sprites/` holds the drawings, `places.ts` the two objects of each place, `spots.ts` the things on Home that can be clicked
- `src/scripts/fold.ts` holds how far the stage is folded (`--fold`, 0 to 1): scrolling sets it in the world, a timer between pages. CSS in `Stage.astro` cuts the stage off, `scene.ts` moves the canvas (`placeOf` in `camera.ts`). At rest the pixels are hard, on the way they must be smooth or they ripple
- `src/scripts/world.ts` connects the page to the scene. `#stage` and `#controls` persist between pages (`ClientRouter`), everything else is looked up again. `src/scripts/spots.ts` opens the bubbles on Home
- Every page passes `place` to `Layout`, which decides where the hiker stands
- Everything must also work without the scene: no JavaScript, no `OffscreenCanvas`, reduced motion
- The colours in `WARM` (`palettes.ts`) are reserved for windows and lamps
- The reference is `docs/superpowers/specs/2026-12-29-living-light-design.md` (Home: `2026-12-29-home-in-scene-design.md`); its prototype must not be imported

### Component Organization

- **Layouts** (`src/layouts/`): Page structure components (Layout, Footer, Navigation)
- **Components** (`src/components/`): Reusable UI components
  - `posts/`: Blog-related components
  - `about/`: The CV, below the world on Home
  - `ideas/`: Card of an idea
  - `world/`: Canvas, season and time menus, card entries, labels, spots and the content below the world
- **Utilities** (`src/utils/`): Shared helpers
  - `date.ts`: Date formatting (`formatDateFull`, `formatDateShort`), sorting (`sortByDateDesc`), and constants (`CONTACT_EMAIL`)

## Rights and AI crawlers

Search engines may index the site; any use for AI is forbidden. This is said in four places that must agree: `public/robots.txt`, `public/_headers`, `public/.well-known/tdmrep.json` and the `tdm-*` tags in `Layout.astro`. All point to `/terms/`. The sites on marat.dev carry copies.

Photos go through `npm run photos -- <set> <files or folder>`, which writes them to `public/photos/<set>/` with the author and the ban on AI use inside. Reference them by URL (`/photos/<set>/<name>.jpg`), never import them: Astro's optimisation removes the metadata. Originals never go into this repository, it is public.

## Code Conventions

- Cloudflare hides email addresses in the HTML and decodes them with its own script (`email-decode.min.js`). `world.ts` marks it with `data-astro-rerun`, so that it also runs after each page change by `ClientRouter`. No `<!--email_off-->` needed
- Always use path aliases (`@layouts/`, `@components/`, `@utils/`) instead of relative imports
- `DESIGN_SYSTEM.md` is the source of truth for colors, typography, spacing, and borders
- Biome auto-reorders imports when running `npm run check` — expect import order changes in diffs
- Spacing token: `--spacing-section: 4.5rem` in the `@theme` block of `src/layouts/base.css`; use it as `mt-section`, `pb-section`, etc.
- Do not run Biome with `--write` on `src/content`: it reformats the content files

## Content Schema Reference

When adding blog posts, include frontmatter:
```yaml
---
title: "Post Title"
category: "development"  # or "photography"
date: 2023-06-06
description: "Brief description"
published: true  # omit or set to false for drafts
---
```

When adding work experience, use YAML format:
```yaml
title: Company Name
start_date: 2023-01-01
end_date: 2024-01-01  # optional
position: Job Title
stack:
  - React
  - TypeScript
order: 7  # higher numbers appear first
```

## Build Output

- Production builds go to `./dist/`
- Static assets go in `./public/` (copied to dist root on build)
