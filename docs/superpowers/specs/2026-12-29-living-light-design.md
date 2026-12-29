# Living Light: redesign of esender.me

Date: 2026-12-29
Status: direction chosen by Marat; this document is awaiting Marat's approval
Audience: the agent who plans and implements the redesign

## 1. How to use this document

The site becomes a small pixel world that you walk through. The world has the
real time of day in Berlin and a season. Its places are the sections of the site.
Reading happens on calm, ordinary pages.

A working prototype is next to this file. Open it before you plan anything:

```bash
python3 -m http.server 4418 --bind 127.0.0.1 --directory docs/superpowers/specs/2026-12-29-living-light/prototype
```

Then visit <http://127.0.0.1:4418/>.

- **The prototype is the reference for how things look and move.** Match it unless
  this document says otherwise.
- **This document is the reference for structure, content and behaviour.** The
  prototype is one page with hash routes and invented content. Do not copy that part.
- Every title, date, distance and text in the prototype is **invented**. Its "photos"
  are generated placeholders. None of it may be published as real content.
- Decisions marked **[Marat]** were made by the site's owner. Decisions marked
  **[proposal]** were filled in by the author of this document. Marat can change them
  while reviewing; after approval, treat both as settled.

Screenshots:

| State | File |
| --- | --- |
| City, winter, 15:02 | [hello-winter-1502.jpg](2026-12-29-living-light/screenshots/hello-winter-1502.jpg) |
| City, winter, 21:30, time menu open | [hello-winter-2130-time-menu.jpg](2026-12-29-living-light/screenshots/hello-winter-2130-time-menu.jpg) |
| Walks, summer sunset, 20:35 | [walks-summer-2035.jpg](2026-12-29-living-light/screenshots/walks-summer-2035.jpg) |
| Photos, summer night, 23:30 | [photos-summer-2330.jpg](2026-12-29-living-light/screenshots/photos-summer-2330.jpg) |
| City, summer evening, rain | [hello-summer-2150-rain.jpg](2026-12-29-living-light/screenshots/hello-summer-2150-rain.jpg) |
| Mobile, time menu open | [mobile-time-menu.jpg](2026-12-29-living-light/screenshots/mobile-time-menu.jpg) |

The dark switcher bar at the bottom of the screenshots was mockup tooling. It is not
part of the design.

## 2. Why, and what success means

Marat wants a personal site with an indie-web character instead of the current
"High-End Editorial" look. It is the beginning of the site: a diary, projects, walks
and photos will be added over time. Marat is now a staff engineer whose work is more
management than before, alongside development, and the texts will change to say so.

**Goals**

- A visitor remembers the place, and has a reason to come back: it looks different
  at another hour or in another season.
- A visitor can see at once what the site is about, because the sections are always
  visible.
- Long posts with many photos are comfortable to read.
- Adding the hundredth walk needs only a content file, and no drawing.
- Marat can later replace drawings with their own, one object at a time.

**Non-goals for this version**

- Comments, likes, accounts, analytics, a CMS or a search.
- Real weather or the visitor's location.
- A drawing editor, sound, or a game with goals.
- The other explored styles (isometric, voxel, limited palette, paper, house).

**What would make it a failure even if it works**

- Text set in a pixel font. Marat found it hard to read. **[Marat]**
- Categories hidden behind the picture, or seasons used instead of categories.
  An earlier mockup did this and Marat missed the categories. **[Marat]**
- Seasons shown as a row of tabs. **[Marat]**
- A post that can only be read inside the animated world.
- A bare page that looks unstyled. That direction was rejected. **[Marat]**

## 3. Approaches considered

| Approach | Trade-off |
| --- | --- |
| **A. Static Astro pages with one canvas scene (recommended)** | Every page is real HTML with its own address, and works without the scene. The scene is a layer kept alive between pages. Needs care around page transitions. |
| B. Single-page app, like the prototype | Easiest to port. Loses real URLs, no-JavaScript reading, RSS targets and per-page metadata. |
| C. Pre-rendered images or video per season and hour | Light on the CPU. Cannot give continuous light, needs many heavy files, and every new object means exporting everything again. |

**Choice: A [proposal].** Marat chose the visual direction, and left the technical route
open. Astro's `ClientRouter` with `transition:persist` can keep the canvas element
between pages. If persistence proves unreliable, a normal page load that restores the
same season, time and place is an acceptable fallback. Reading must never depend on it.

## 4. The three levels

This answers Marat's main concern: where many entries and long posts go.

1. **World** (`/`): the scene fills the screen. Each place has two labelled objects,
   which stand for two entries. A card shows the section's intro, those two entries and
   an "All walks (7)" button.
2. **Archive** (`/walks/`): the scene shrinks to a header strip. Below it are one
   featured entry, filters by kind with counts, and the rest grouped by year with
   thumbnails.
3. **Entry** (`/walks/harz/`): the same strip, then a calm page with text and photos.
   Nothing outside the strip moves.

The world stays uncluttered because it never shows more than two entries per place.
The archive carries the growth.

### Sections and URLs

| Place in the world | Nav label | URL | Contents |
| --- | --- | --- | --- |
| City with the TV tower and a kiosk | Hello | `/` | Intro, links to About and Now |
| Workshop and a building site | Projects | `/projects/` | Projects with a status |
| Forest, tent, signpost | Walks | `/walks/` | Day walks and long trails |
| Lake, pier, camera, prints on a line | Photos | `/photos/` | Photo sets |
| Cabin and letterbox | Diary | `/diary/` | Notes on work and life |

The order is the walking order, left to right. Also needed: `/about/`, `/now/`,
`/404`, `/rss.xml`, and `/<section>/<slug>/` for entries.

`/about/` keeps its URL. The old `/posts/` pages were never published in production,
because both posts are drafts, so they need no redirects.

**Empty sections [proposal].** At launch there may be no published entries. All five
sections still stay in the nav and in the world. An empty section's card and archive say
"Nothing here yet." Its objects are drawn without labels. Never show invented entries.

## 5. Behaviour

### Navigation

- The nav is always visible, with the current section marked by `aria-current`.
- Nav items are real links to `/`, `/projects/`, `/walks/`, `/photos/` and `/diary/`.
- **In the world**, a plain click on a nav item walks the hiker to that place and
  updates the card. The address becomes `/#walks` through `history.replaceState`.
  Opening `/#walks` directly starts at that place.
- **On a reading page**, a nav item opens that section's archive.
- Clicks with a modifier key or the middle button keep normal browser behaviour.
- Other ways to move in the world: left and right arrow keys, one wheel gesture per
  place, and a horizontal swipe of more than 45px. Arrow keys must not be captured
  while an input, such as the time slider, has focus.
- "Back to the world" on an archive returns to that section's place, such as `/#walks`.
- Escape closes an open menu. Unlike the prototype, it does not leave a reading
  page **[proposal]**: losing your place in a long post by accident is unpleasant.

### Card and labels

- The card shows title, lead, up to two entries and the "All …" link with a count.
  Entry names in the card are links that open the entry.
- A label above an object opens a short preview in the card: title, date, description,
  "Read" and "Back".
- Labels appear only for the current place, after the hiker arrives. They stay inside
  the viewport.
- The two entries of a place are chosen like this **[proposal]**: published entries
  with `pinned: true` first, then the newest ones. The first takes the left object and
  the second the right one. The objects themselves do not change with the entry.
  Hello is the exception: its objects are always About (TV tower) and Now (kiosk), and
  it has no "All …" link.

### Season

- One square icon button at the top right shows the current season. It opens a
  dropdown: Winter, Spring, Summer, Autumn, and "Like outside". **[Marat]** asked for an
  icon with a dropdown.
- The default is "Like outside": December to February is winter, March to May spring,
  June to August summer, September to November autumn. Use the date in Berlin.
- The season changes the palette, foliage, falling snow, petals or leaves, the
  mountains' snow line, and the length of the day.

### Time of day

- A clock button next to the season icon shows the scene's time as `HH:MM`.
- The default is the current time in Berlin for every visitor, updated while the page
  is open. Use `Intl` with `timeZone: "Europe/Berlin"`, so that summer time is handled.
- Its menu has a slider in five-minute steps, "Berlin right now", "Play a whole day"
  and "Rain".
- "Play a whole day" runs 24 hours in 24 seconds and loops until it is switched off.
- Rain is a manual switch and is off by default. It is not real weather.
- A manually chosen season, time or rain lasts for the browser tab's session
  (`sessionStorage`), and "Play a whole day" is never restored **[proposal]**. A new
  visit starts with the real season and time, which is the point of the design.
- On phones the clock sits at the bottom centre of the world, and is hidden on
  reading pages.

Both menus: only one is open at a time, a click outside closes them, focus returns to
the button on Escape, and the buttons carry `aria-expanded`.

### Reading pages

- The strip is 270px high, or 210px below 700px wide. It is `position: absolute`, so
  it scrolls away together with the nav and controls. In an earlier mockup a fixed nav
  covered headings.
- Body text is 20px with 1.65 line height in a column of at most 680px. On phones it
  is 18.5px.
- Entries with two or more `h2` headings get a contents list: sticky on the right on
  wide screens, above the text on phones. Use the `headings` that `render()` returns.
- Photos sit in a two-column grid. A wide photo spans both columns. Captions are
  optional.
- A walk may show its distance, duration and an elevation profile.
- The end of an entry links to the next older entry in the section and to the world.
  The oldest entry has no "Next" link.
- Photos inside an entry keep their real colours. They are never pixelated or relit.

### Archive

- The featured entry is the first pinned one, or else the newest.
- Filters come from the `kind` values that exist, with counts: "All 7", "Day walks 4".
  They work in the browser on a complete server-rendered list. Without JavaScript the
  whole list is visible and the filters are hidden.
- While a filter is active, the featured entry moves into the normal list if it
  matches, as in the prototype.
- No pagination in this version. Thumbnails load lazily.

## 6. Visual system

### Interface

The interface is flat: white panels, 2px solid ink borders, square corners, no shadows.
This replaces the current rules about ghost borders and glass.

| Token | Light | Dark, reading pages **[proposal]** | Use |
| --- | --- | --- | --- |
| `ink` | `#1c2a4a` | `#e8edf8` | Text, borders |
| `soft` | `#52607f` | `#a9b4d0` | Dates, captions |
| `paper` | `#ffffff` | `#131a30` | Page and panels |
| `link` | `#a81e52` | `#ff9dbc` | Links, entry titles |
| `on` | `#ffd75e` | `#ffd75e` | Current nav item, active filter |
| `on-ink` | `#1c2a4a` | `#1c2a4a` | Text on `on` |
| `hover` | `#e6edf8` | `#202a48` | Hover, featured background |

- The site supports dark mode today through `prefers-color-scheme`. Keep that for all
  interface tokens. It is independent of the scene's hour: night in the scene must not
  switch the text theme.
- Check that every text and background pair reaches WCAG AA.
- One typeface: **Atkinson Hyperlegible Next** in 400, 600 and 700. Self-host it with
  `@fontsource-variable/atkinson-hyperlegible-next` (6.0.0, OFL). The prototype loads
  it from Google Fonts; the site must not.
- Pixels are for pictures only. All text uses the normal typeface.
- Exact sizes are in `prototype/world.css` and `prototype/site.css`. The breakpoint is
  700px.

### Scene

Layers from back to front: dithered sky, stars, sun or moon with a halo, clouds, far
mountains, hills, main layer (houses, trees, objects, ground), window light, ground
shadows, rain reflections, lake, chimney smoke, hiker, lamp and campfire light, weather.

- One art pixel is `max(2, round(innerHeight / 430))` CSS pixels, and 2 on phones. Draw
  on a small canvas and enlarge it with `image-rendering: pixelated`.
- The far mountains move at 0.1 of the camera speed, and the hills at 0.38.
- The main layer is one long strip. Places are 620 art pixels apart (`GAP`).
- Colours use short ramps with 4×4 Bayer dithering. There are no smooth gradients in
  the drawings. The light halos are the one exception.

### Light

This is the heart of the design. Port the calculations from `prototype/light.js` and
tune by eye against the screenshots.

| Season | Sunrise | Sunset | Highest sun |
| --- | --- | --- | --- |
| Winter | 8.2 | 16.0 | 0.60 |
| Spring | 6.2 | 19.8 | 0.85 |
| Summer | 4.8 | 21.5 | 1.00 |
| Autumn | 7.4 | 18.0 | 0.72 |

Hours are decimal. These are fixed values per season, not astronomy.

- `elev(hour)` returns the sun's height: positive by day, negative by night. Almost
  everything else derives from it.
- The sky blends between day, dawn or dusk, and night palettes. Each layer is baked
  once per season and then multiplied by the light colour of the hour (`relight`).
- Baked light is refreshed only when its key changes: ten-minute step, season, rain or
  size. Do not relight every frame.
- Windows light up around sunset in three groups, and two of them go dark late in the
  evening. Lamps and the campfire glow in the dark.
- In the day, objects cast ground shadows that depend on the sun's position.
- At night there are stars, a moon and the hiker's torch. Spring and summer nights
  have fireflies.
- In rain the sky turns grey, the sun and stars disappear and the ground reflects
  the lights.

**How windows work.** The bright window colours are listed in `WARM`. `split()` finds
exactly those colours in the baked main layer and replaces them with daytime glass when
the light is off. So any drawing that uses a `WARM` colour gets a window that switches
on at dusk. Any other use of these exact colours will also switch, so avoid them for
things that are not lamps or windows.

## 7. Content model

Replace the `posts` collection with four collections. All share:

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | Required |
| `date` | date | Required; the sort key and the year group |
| `description` | string | Required; one sentence for lists, previews, SEO and RSS |
| `kind` | enum per section | Required; drives the filters |
| `published` | boolean | Default `false`; drafts are visible only in dev, as today |
| `pinned` | boolean | Default `false` |
| `cover`, `coverAlt` | `image()`, string | Optional; `coverAlt` is required when `cover` is set |

| Collection | `kind` values **[proposal]** | Extra optional fields |
| --- | --- | --- |
| `projects` | `in-progress`, `finished`, `shelved` | `url`, `repo` |
| `walks` | `day-walk`, `long-trail` | `distanceKm`, `days`, `elevation` (metres, evenly spaced) |
| `photos` | `city`, `nature` | none |
| `diary` | `work`, `life` | none |

- Keep a readable label for each `kind` in one place.
- Entries without a cover use a small still of their place in the current season. They
  need no hand-made image.
- Add `@astrojs/mdx` (8.2.1 supports Astro `^7.5.0`) so that a post can contain photo
  grids. Provide two components:

```mdx
<Photos>
  <Photo src={ridge} alt="Ridge above the clouds" caption="The first view" wide />
  <Photo src={hut} alt="Wooden hut in fog" />
</Photos>
```

- `Photo` uses `astro:assets` for responsive sizes, modern formats and reserved space.
  `alt` is required. Images live next to their entry, in a folder per entry.
- Move the two stub drafts into `diary` with `published: false`. Do not delete them.
- `work-experience` stays as it is and feeds `/about/`.
- `/now/` is a short page with a visible "updated" date.
- `/rss.xml` includes published entries from all four collections, newest first.

### Texts

Marat writes the final texts. The prototype's intro is a fair starting draft:

> Staff engineer in Berlin. Less code than before, more people. This is my corner of
> the web, look around.

Do not invent facts about Marat, such as dates, employers, walks or projects.

## 8. Scene architecture

Suggested structure **[proposal]**. Use TypeScript and split the prototype's dense
files into readable modules. Do not paste them in as they are.

| Module | Responsibility | Prototype source |
| --- | --- | --- |
| `src/scene/pixels.ts` | Canvas helpers, noise, dithering | `art.js` |
| `src/scene/palettes.ts` | Season palettes and shared ramps | `art.js` (`PAL`, `PINE`, `WOOD`, `SOIL`), `light.js` (`DAY`, `SK`) |
| `src/scene/sprites/` | Trees, houses, hiker, clouds, one file per object | `art.js`, `scene-art.js` |
| `src/scene/places.ts` | Places, object registry, positions | `scene-art.js` (`GAP`, `D`) |
| `src/scene/bake.ts` | Builds the layers of a season | `scene-art.js` (`bakeMain`, `bakeHills`) |
| `src/scene/light.ts` | Sun, colours, relighting, windows, halos | `light.js` |
| `src/scene/render.ts` | Draws one frame | `light.js` (`draw`) |
| `src/scene/clock.ts` | Berlin time, season, stored choices | `light.js`, `site.js` |
| `src/scene/input.ts` | Wheel, swipe, keys | `scene-input.js`, `site.js` |
| `src/components/world/` | Nav, card, labels, season and time menus | `site.js` |

- Astro renders the nav, card, menus and all entry links. The scene script enhances
  them. Entry data reaches the scene from that HTML, not from a second copy.
- `clock.ts` and the calculations in `light.ts` must not touch the DOM, so that they
  can be tested.
- No framework and no 3D library are needed.

### Adding a place

A new section needs a collection, two archive and entry routes, and one place: a new
key, its background in `bakeMain` and two objects in the registry. The strip gets one
`GAP` longer. No existing drawing changes. Keep this list short, and document it in
`CLAUDE.md`.

### Marat's own drawings

Marat may want to draw objects later, but has not decided. So an object in the registry
can be either code or a picture:

```ts
type SceneObject = {
  place: PlaceId;
  offset: number; // art pixels from the centre of the place
  labelHeight: number; // art pixels above the ground
  art:
    | { kind: "code"; draw: (ctx: DrawContext) => void }
    | { kind: "image"; src: Partial<Record<Season, string>> & { default: string } };
};
```

An image is a transparent PNG at one image pixel per art pixel, standing on its bottom
edge. Relighting and shadows apply automatically, and `WARM` colours become windows.
Building the `image` branch is in scope. Drawing new images is not.

## 9. Accessibility, performance and resilience

**Without the scene.** With no JavaScript, or if the canvas fails, the nav, card, archive
and entries all work on a plain sky colour. The season and time buttons are hidden.

**Reduced motion.** With `prefers-reduced-motion: reduce` the hiker appears at the new
place at once. Clouds, water, smoke, rain, snow, leaves, fire flicker and fireflies are
still. "Play a whole day" is hidden. Redraw only when something changes. The prototype
does this only partly.

**Accessible names.** The canvas is decorative and gets `aria-hidden="true"`, because
the nav and card carry the same information. Changes to the card are announced politely.
All controls have a visible focus style and a target of at least 44×44px on phones.

**Performance targets [proposal]**

- Scene JavaScript: at most 60KB gzipped. It loads after the first paint.
- Text and nav are visible before the scene has been baked. The scene fades in over
  the sky colour.
- Baking a season must not block input for more than 50ms at a time. Split it into
  steps or use a worker with `OffscreenCanvas` where available.
- Keep at most two seasons in memory. The full strip is about 4000×430, and each season
  has several copies of it.
- Stop the frame loop when the tab is hidden, or when the strip has scrolled out of view.
- Aim for a steady 60fps on a recent laptop and at least 30fps on a mid-range phone.

**Mobile.** Use `100svh` instead of `100vh`. There must be no horizontal overflow at 320px.
The card takes at most 40% of the height, so that the place stays visible.

## 10. Changes to the existing repo

- Rewrite `DESIGN_SYSTEM.md` for this design, and update the architecture, content and
  styling sections of `CLAUDE.md`. Both currently describe the old design as the source
  of truth and forbid opaque borders. This document overrides them.
- Remove what is no longer used: Manrope, IBM Plex Mono, the grain, accent line and glass
  utilities, and old components such as `MicroLabel`, `PageHero` and `CTAButton`.
- Keep `SEO.astro`, `SocialLinks.astro`, `src/utils/config.ts`, the `published` rule
  and the canonical and RSS links. Restyle where needed.
- Social links and email appear on `/about/` and in the footer of reading pages.
- Replace `public/og-image.png` with a still from the new scene. Entries with a cover use
  that as their social image.
- Follow the conventions in `CLAUDE.md`: path aliases, Biome, npm, TypeScript 6. Add
  `@scene/*` to the aliases in `tsconfig.json`.
- `biome.json` already excludes the prototype folder. Leave the prototype there as a
  reference; nothing in `src/` may import from it. Add
  `@source not "../../docs";` to the CSS so that Tailwind does not scan it.
- The current baseline is: `npm run lint` passes with 85 warnings, `npm run typecheck`
  has no errors, and `npm run build` succeeds. `biome check` already reports formatting
  differences in old Markdown and YAML files; they are unrelated to this work.

## 11. Suggested order of work

Each step leaves a working site.

1. Tokens, typeface, base layout, nav and restyled `/about/`, without a scene.
2. Collections, MDX and photo components, archives, entries, `/now/`, RSS.
3. Port of the scene: palettes, sprites, baking and the walk between places.
4. Light: clock, sun, relighting, windows, shadows, night, rain, and both menus.
5. World page: card, labels, addresses, keyboard, wheel and swipe.
6. The strip on reading pages, and keeping the scene alive between pages.
7. Reduced motion, no-JavaScript, performance and mobile passes.
8. Documentation, social image, and removal of old code.

## 12. Acceptance checks

**Automated.** The repo has no tests yet. Use Node's built-in runner for the pure
functions **[proposal]**: Berlin time in summer and winter, season boundaries, `elev` at
sunrise, noon, sunset and midnight, and the choice of two entries with 0, 1, 2 and more
published entries. Lint, typecheck and build must pass.

**In the browser**, at 1280×860 and 375×812, with no console errors:

- [ ] Every place in every season, at dawn, noon, dusk and midnight, dry and in rain,
      looks right beside the prototype.
- [ ] The clock shows Berlin time when the computer is set to another time zone.
- [ ] The season is an icon with a dropdown, and "Like outside" follows the calendar.
- [ ] All five sections are visible in the nav on every page.
- [ ] Archive filters, year groups and counts are correct with 0, 1 and 30 entries. Use
      temporary fixtures and do not commit them as content.
- [ ] A long entry with 20 photos reads well, and the page does not jump while they load.
- [ ] Entry and archive URLs open directly, and back and forward work.
- [ ] Everything can be reached and operated by keyboard, with visible focus.
- [ ] The site is readable with JavaScript off, and still with reduced motion on.
- [ ] Drafts and invented content are absent from the production build and from RSS.

## 13. Open questions for Marat

None of these block steps 1 to 7. Do not guess the answers.

1. Final texts for Hello, About and Now.
2. The Taktile entry in `work-experience` still says "Senior Software Engineer". When did
   the staff role begin, and should it be a separate entry?
3. Which first entries will be ready for launch?
