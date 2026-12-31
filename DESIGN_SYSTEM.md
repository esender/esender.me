# Design System: Living Light

The site is a small pixel world with the time of day and season of Berlin.
Reading happens on calm, ordinary pages below a strip of that world. The full
reasoning is in `docs/superpowers/specs/2026-12-29-living-light-design.md`, and for
Home in `2026-12-29-home-in-scene-design.md` next to it.

## Principles

- **Pixels are for pictures only.** All text uses the normal typeface.
- **The interface is flat:** plain panels, 2px solid ink borders, square corners,
  no shadows, blur or gradients.
- **Nothing outside the strip moves** on a reading page.
- **The scene is a layer.** Every page works without it.

## Colors

Tokens live in `src/layouts/base.css`. Use them as Tailwind colors, such as
`text-soft`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `ink` | `#1c2a4a` | `#e8edf8` | Text, borders, buttons |
| `soft` | `#52607f` | `#a9b4d0` | Dates, captions |
| `paper` | `#ffffff` | `#131a30` | Page and panels |
| `link` | `#a81e52` | `#ff9dbc` | Links, entry titles |
| `on` | `#ffd75e` | `#ffd75e` | Current nav item, pressed choice |
| `on-ink` | `#1c2a4a` | `#1c2a4a` | Text on `on` |
| `hover` | `#e6edf8` | `#202a48` | Hover, featured background |
| `sky` | `#5683b8` | `#5683b8` | Behind the scene until it is ready |

Dark mode follows `prefers-color-scheme`, never the hour in the scene. Text must
reach WCAG AA.

## Typography

Atkinson Hyperlegible Next, 400, 600 and 700.

| Element | Size | Line height |
| --- | --- | --- |
| Heading in the sky | 34–84px | 1.05 |
| Page `h1` | 34–52px | 1.08 |
| Card title | 32px, phones 26px | 1.1 |
| `h2` | 28px | 1.2 |
| `h3` | 21px | 1.25 |
| `.prose` | 20px, phones 18.5px | 1.65 |
| Body | 18px | 1.55 |

Labels are written in normal case, without extra letter spacing.

## Layout

- Pages are at most 1020px wide, reading columns at most 680px.
- The strip (`--strip-height`) is 160px high, or 172px below 700px, where the nav covers
  its upper part. In windows wider than 2440px it is 240px, and 320px above 3660px. The
  hiker always fits.
- The stage becomes the strip by being cut off from below, while the camera steps back to
  about 1.5 CSS pixels for an art pixel. Between two pages this takes 0.7s; with reduced
  motion it jumps.
- Each section has its content below the world: the CV on Home, the list on Ideas and Blog.
  Scrolling down turns the stage into the strip, and the text and the card leave with the
  sky. The strip then stays at the top. In windows below 600px high it scrolls away. On
  a page the strip always scrolls away.
- Sideways gestures and the arrow keys walk between the sections; up and down scrolls.
- Sections are `section` (4.5rem) apart.
- Home has no card: its text stands in the sky, white with a hard `on-ink` edge, and in
  the bubbles of the things in the city.
- Rows in a list are divided by a thin line in `ink` at 25%.

## Components

| Class | Use |
| --- | --- |
| `.panel` | Anything that floats: nav, card, menus, labels, bubbles |
| `.button` | The main action of a view |
| `.lead` | Opening paragraph |
| `.facts` | Dates and other secondary text |
| `.prose` | Rendered Markdown |

Focus is a 3px blue outline. Controls are at least 44×44px on phones.

## Scene

- At rest an art pixel covers whole device pixels: at least 2 CSS pixels in the world, and
  about 1.5 in the strip. While the camera moves the picture is made smaller smoothly,
  as hard edges would ripple. Drawings never land between two art pixels.
- Colors come from short ramps with 4×4 dithering. Light halos are the only smooth
  gradients.
- The colors in `WARM` switch on at dusk. Keep them for windows and lamps.
- One window behind the hiker is lit at every hour.
- Things that can be clicked have an outline in `on` that breathes, and a "!" or a label.
  Never mark them only under the mouse.
- With reduced motion the scene stands still, and the hiker does not walk.
