# FoveaFlow design system

The source of truth for how FoveaFlow looks, moves, and is built. Tokens live in [`src/styles/global.css`](../../src/styles/global.css) using CSS `light-dark()` and shared class groups in [`src/lib/components/ui/styles.ts`](../../src/lib/components/ui/styles.ts). Change a value here and in code together.

Values other than color come from measuring [bencho.dev](https://bencho.dev/) in both themes (see [`inspiration.md`](./inspiration.md) for every block and its link). Colors come from a shadcn theme, listed under [Color](#color). designbookmark.com/motion only informed component ideas, not tokens.

## Principles

- **Fill tiers, not borders.** Surfaces separate by background shade. A hairline (`border`) is for dividers only: accordion rows, table rows, the guide footer.
- **Pills and concentric corners.** Buttons, triggers, chips and tracks are full pills. Nested surfaces keep corners concentric: inner radius = outer radius − padding (28 → 8 → 20).
- **The drill is the content.** On trainer pages the canvas fills the screen and the controls live in one island that stays out of the way: a small notch in the surface color at rest, hidden with the cursor while the target moves.
- **Motion has a job or it doesn't ship.** Every animation below names its purpose. Nothing loops in the corner of your eye while you train, nothing animates on a keyboard shortcut, and everything respects reduced motion.

## Color

Semantic tokens follow shadcn naming and values. `fill*` are alpha overlays of the text color, so they read the same on any surface below them (bencho mixes text into the surface at 6/10/12%).

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#f4f4f5` | `#111111` | Page: the same surface the trainer fills the screen with |
| `foreground` | `#1a1b1e` | `#edeef0` | Text, icons |
| `canvas` | `#f4f4f5` | `#111111` | Trainer stage and preview plates, set into cards as a darker well |
| `card` | `#fdfdfe` | `#202020` | Page cards; highlights inside a card use `fill` |
| `popover` | `#fdfdfe` | `#1a1a1a` | Floating surfaces: HUD, dialogs, menus (component "slab") |
| `primary` / `primary-foreground` | `#1a1b1e` / `#f7f7f8` | `#f2f3f5` / `#111216` | Primary buttons, selected tiles, tooltips |
| `muted-foreground` | `#5d6065` | `#8b8e98` | Secondary text |
| `faint` | `#b5b5b6` | `#6b6b6b` | Decorative strokes and empty slider ticks, never text |
| `fill` | ink 6% | white 6% | Secondary buttons, chips, tracks, rows, settings groups |
| `fill-hover` | ink 10% | white 10% | Hover of anything on `fill` |
| `fill-active` | ink 12% | white 12% | Sheet handle, inactive showcase dots |
| `border` | `#e3e3e5` | `#262626` | Table dividers, text-link underline |
| `ring` | `#4d6cf3` | `#4d6cf3` | Focus outline, at least 3:1 against `background`, `card` and `popover` |
| `target` | `#1a1b1e` | `#edeef0` | The drill target: the theme ink. Same values as `getCanvasTheme().targetColor` and the first two target color presets; distractors fade it toward `canvas`; letters default to `canvas` |
| `grid` | `rgb(16 18 22 / .075)` | `rgb(255 255 255 / .045)` | Hairlines of the fovea rings on marketing previews. The trainer canvas has no grid |
| `dot` | `rgb(16 18 22 / .2)` | `rgb(255 255 255 / .11)` | Trainer stage texture (`stage-dots`): a 24 px dot lattice that fades out toward the edges, so the stage has a surface without lines to follow |
| `thumb` | `#ffffff` | white 16% | Segmented and tab indicator |
| `lilac-stage` | `#d8d8da` | `#d8d8da` | Lilac Chaser previews (the illusion needs its grey) |

Contrast (WCAG): text on `background`, `card` and `popover` is 14:1 or more. `muted-foreground` is at least 5:1 on `background`, `card` and `popover` in both themes. On `fill` nested inside `card` it is 5.5:1 in light and 4.2:1 in dark, below the 4.5:1 text minimum. `ring` is 3.7:1 or more on `background`, `card` and `popover`.

The closing call to action is always dark: it carries the `dark` class, which switches every token inside it (the dark token set applies to `.dark`, not only to `html.dark`). The island follows the theme like every other floating surface.

The theme is monochrome ink on light or dark surfaces. The one hue in the chrome is the blue focus `ring`. The only other saturated colors are the ones a drill needs (Lilac Chaser's dot colors) and the colors a person picks. Color swatches show the chosen one with a check in contrasting ink, never a ring.

## Typography

Inter variable (weights 300–700), self-hosted from `src/assets/fonts/` with the OFL license next to it. Latin loads first and is preloaded; Latin Extended loads only when a page needs those characters. Other scripts (Bengali, Hindi, Chinese) fall back to system fonts. No `font-feature-settings`. Numbers that change while you watch them use `tabular-nums`.

bencho sets its marketing headings in Plus Jakarta Sans; FoveaFlow uses Inter 600 everywhere to keep one font file.

| Class | Size / line height | Tracking | Role |
| --- | --- | --- | --- |
| `text-2xs` | 11 / 16 | 0 | Shortcut keys, tile captions, badges |
| `text-xs` | 12 / 16 | 0 | Tooltip text, group labels, table headers, "On this page" |
| `text-sm` | 13 / 19.5 | 0 | Secondary text, small buttons, tabs, segmented items, descriptions |
| `text-md` | 14 / 20 | −0.01em | Labels, buttons, list rows, body inside panels |
| `text-base` | 16 / 24 | 0 | Body copy, ledes, card titles (`font-medium tracking-tight`) |
| `text-lg` | 20 / 24 | −0.02em | Dialog titles, drill names in guide cards, h2 of small sections |
| `text-xl` | 30 / 36 | −0.02em | Section headings (h2), guide dialog title |
| `text-2xl` | 36 / 40 | −0.02em | Page title on phones |
| `text-3xl` | 52 / 56 | −0.03em | Page title from `sm` up |
| `text-4xl` | 72 / 72 | −0.035em | Split hero title from `xl` up (`/guide/`) |

Weights: 400 body, 500 labels and titles, 600 headings. Larger Tailwind sizes are removed so nothing drifts off the scale.

## Spacing

Tailwind's 4 px scale. The values in use, so new work picks from these:

- **2 / 4 px** — segmented track padding, icon-button gaps in a toolbar.
- **6 / 8 px** — popup padding, gaps between pills, list gaps, the inset between a floating panel and the screen edge on phones.
- **12 / 16 px** — gaps between rows in a settings group, card padding, page gutter on phones.
- **20 / 24 / 32 px** — dialog padding, card padding on large cards, page gutters from `sm` and `lg`.
- **56 / 80 px** — hero gaps, the gap between the editorial heading column and its content.
- **96 / 128 px** — gap between page sections (`sectionGap`), phones / desktop.

## Radius

| Class | px | Use |
| --- | --- | --- |
| `rounded-xs` | 6 | Shortcut key chip |
| `rounded-sm` | 8 | Small accents |
| `rounded-md` | 10 | Tooltip, small brand mark in tables, check badge |
| `rounded-lg` | 12 | Brand mark tile |
| `rounded-xl` | 14 | List rows, tiles, small plates |
| `rounded-2xl` | 20 | Cards inside a surface, popups, settings groups |
| `rounded-3xl` | 24 | Illustration plates inside big cards, comparison table |
| `rounded-4xl` | 28 | The open island, dialogs, page cards, drill tiles |
| `rounded-full` | — | Buttons, triggers, chips, tracks, switches, avatars |

## Elevation

Only floating surfaces get a shadow: `shadow-popover` (a 1 px 6% ring plus a soft 32 px drop). The island uses a `drop-shadow` filter so the shadow follows its notch and ears: a 0.5 px ink edge and a 1 px drop at rest, and a softer drop when open. No light edges or glows. Segmented and tab thumbs and small raised chips get `shadow-thumb`. Nothing else casts a shadow. Backdrops dim the page to black 24% (48% dark); the controls panel dims less (8% / 32%) so the drill stays readable while you tune it.

## Sizes

| Element | Height | Touch (`pointer: coarse`) |
| --- | --- | --- |
| Button, select trigger, icon button | 36 | 44 |
| Large button | 40 | 44 |
| Play / pause (island) | 48 | 48 |
| Segmented item | 32 in a 36 track | 40 |
| Menu row | 40 | 48 |
| Slider hit area | 40 | 44 |
| Island notch | 32 × 176 | 36 × 184 |
| Color swatch | 32 | 44 |

## Icons

[Lucide](https://lucide.dev) via `@lucide/svelte`, stroke 2, `currentColor`. Sizes: 16 in buttons and rows, 18 in icon buttons, 20 in tiles. Icons beside text are `aria-hidden`; icon-only buttons are named by their tooltip.

Custom SVGs in `src/lib/components/icons/`:

- `drill-icon` — one 24 px glyph per drill in Lucide's stroke (2, round caps and joins), with the target drawn as a filled `target` dot. Smooth Pursuit: a curve that lands on the target. Reaction Jumps: a dashed jump arc from a ring to the target. Multiple Distractions: the target among rings. Lilac Chaser: a ring of dots around a fixation cross, the moving gap filled.
- `drill-preview` — a live miniature of each drill on the canvas grid, drawn from the real motion data:
  - Smooth Pursuit runs a hand-drawn cubic figure eight (or the route's own path on a route page), with no trail.
  - Reaction Jumps pops between four spots with a landing ripple.
  - Multiple Distractions moves the target along one route and six faded distractors along six others.
  - Lilac Chaser shows twelve crisp dots on grey and hides one per 100 ms step, like the drill. Plays when `playing` is true (default), or paused when `playing={false}`. Reduced motion shows a still frame.
- `pattern-glyph` — each motion path's real route in a 32 × 24 box, generated from the engine by `scripts/generate-pattern-glyphs.ts`; Random and Hard turns have no fixed route, so they use drawn icons (a wandering curve, a sharp zigzag). A unit test fails when the data is stale.
- `brand-mark` (`src/lib/components/ui/brand-mark.svelte`) — the logo emblem. Target form glyphs live in `controls-dialog.svelte` and the 404 path-end illustration lives in `not-found-page.svelte`.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entering, reacting, fades |
| `ease-spring` | `cubic-bezier(0.24, 1.34, 0.38, 1)` | Small things with a little life: switch thumb, hover fills, arrows, swatches |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Side panel, `smoothResize`, island reverse and drill-label slots |
| `ease-in-out` | `cubic-bezier(0.65, 0, 0.2, 1)` | Movement across the screen (404 runner, equal-speed loops) |
| `ease-spring-soft` | `linear(...)` | Island notch open (380 ms width/radius, 420 ms height) |
| `ease-edge-lead` / `ease-edge-trail` | `linear(...)` | Two-edge travelling highlights (`stretch-indicator`, `stretch-indicator-y`, morph tooltip) |
| `duration-160` | 160 ms | Color and opacity |
| `duration-220` | 220 ms | Island close, chevrons, reset dialog |
| `duration-260` | 260 ms | Springy details, accordion height, rolling select value |
| `duration-300` | 300 ms | Side panel in (200 ms out), guide dialog (180 ms out), switch, home guide stage crossfade, island drill label and reverse slot |
| `animate-rise` | 620 ms, 10 px | One entrance per page: the hero text |

CSS transitions retarget from the current value, so interactive animations can be interrupted mid-flight.

### Every interaction and why it moves

| Interaction | What happens | Why |
| --- | --- | --- |
| Press | Pressables dip to 0.96 in 100 ms (swatches 0.9, drill and path tiles 0.98, article cards 0.99) | Instant proof the press landed, before any result |
| Hover on ghost buttons and nav pills | A fill grows in from 0.86 (bencho's header buttons) | Says "this is pressable" without shouting; mouse only |
| Hover on reference links | The ↗ nudges up and out | Says the link leaves the site; no other motion |
| Island opens (hover 30 ms, tap, or keyboard focus) | Width, measured `--open-height`, and bottom radius grow on `ease-spring-soft` (380 / 420 ms); controls fade and slide in (200 ms, 60 ms delay) | Responsive like a hardware notch: it reacts the moment you reach it |
| Island closes (pointer away 220 ms, outside tap, Escape) | Controls fade out in 90 ms, then the notch shrinks back (220 ms on `ease-out`, 40 ms delay) | The content leaves first, so the shape closes around an empty panel |
| Anything that changes size (settings cards, select triggers) | `smoothResize` measures the inner size and animates the outer size on `ease-drawer` (360 ms) | The container follows what's inside, at the same pace everywhere |
| Island intro | On load (after two frames) the notch opens and tucks back after 3 s unless hovered, focused, or a menu is open | Shows where the controls live, then gets out of the way |
| Island reverse button | When a path supports reversing, its slot opens on `ease-drawer` (300 ms) so the play button glides up; the button fades and scales in (200 ms). Leaving such a path runs it backwards | The controls around a new button make room for it in one motion |
| Island at rest | A blank MacBook-style notch in the surface color: flat against the top edge, concave elliptical ears, and squircle bottom corners (`corner-shape: squircle`, 22 px; 14 px round fallback). No text, icon or motion | Nothing to read or watch while you track the target |
| Island while training | Fades out over 700 ms with the cursor (mouse only), back in 160 ms on movement | The drill gets the whole screen; the way back is instant |
| Slider wake | Thumbless 3 px bars spaced flush end-to-end (`justify-between`) with symmetrically rounded outer end caps (`3 px 6 px`). Drag fast and every tick the value sweeps past jumps up (to 2.3×, scaled by drag speed `1 − e^(−v/900)`) and decays back (`e^(−6.5 dt)`); arrow keys leave a small wake (0.3). Value (and label in the island) brightens while adjusting | bencho's wake slider: the speed of your hand becomes visible without clipping or moving at rest |
| Switch | Thumb springs across; it stretches while pressed | The iOS feel of something you're physically pushing |
| In-page jump (section nav, hero links) | The page scrolls smoothly (`scroll-behavior: smooth`); the `primary` section pill travels with two-edge springs to the clicked chip and holds until `scrollend`. Reduced motion jumps instantly | You see where you are going, and the pill marks the destination from the first frame |
| Segmented control, tabs, section nav | The indicator's two edges ride `ease-edge-lead` (330 ms) and `ease-edge-trail` (790 ms); direction is written to the track before ui-sdk measures | designbookmark's plan switch: reads as one object travelling, not a box swapped |
| Target shape tiles | One `primary` highlight travels to the chosen shape via `followIndicator` + `stretch-indicator`; text/glyph color follows 100 ms later (`delay-100`) and the glyph pops to 1.15 | bencho's aspect picker: the choice moves rather than blinking |
| Menu highlight | One shared `fill` highlight moves between rows via `followIndicator` + `stretch-indicator-y` (420–790 ms trail scaled by distance); snaps on first row and on keyboard | designbookmark's spring dropdown: your pointer drags a single object through the list |
| Select menu, color popover | Unfolds out of the trigger's corner (`popup-unfold`): from 0.96 × 0.9 and 6 px toward the trigger on `ease-out` (220 ms scale/translate, 140 ms opacity, no overshoot; 120–140 ms out). Select rows deal in 35 ms apart (`list-deal`, first six rows). Opened from the keyboard it only fades (100 ms) | bencho's picker: the list unfolds from the trigger without a bounce; keyboard use gets no delay |
| Select value | A newly picked value rolls in from 10 px below while the old one leaves upward (260 / 160 ms), and the trigger eases width via `smoothResize("width")` | Confirms the choice landed where you'll look for it |
| Tooltip group (island rows, site header) | One morph tooltip per toolbar in the top layer (`popover="manual"`): waits 420 ms and scales in from 0.72 (`200 ms ease-out`); moving to a neighbour glides `left`/`right` on `ease-edge-lead` / `ease-edge-trail` while old/new labels slide ±14 px (`220 / 160 ms`). 400 ms warm window, 140 ms leave grace | Reads as one tooltip following your pointer along the toolbar instead of several flashing on and off |
| Accordion | Height and fade in 260 ms, plus turns into × | State change you can follow |
| Drill tile | Its preview plays while hovered or focused | You explore a drill before you open it; still otherwise, so a page of tiles stays calm |
| Guide drill list | Hovering or focusing a drill crossfades (`300 ms`) the stage to its preview and plays it | Maps each name to its motion |
| Controls playground (guide) | Real Speed and Size sliders drive a `requestAnimationFrame` target on a Lissajous path (paused offscreen) so speed changes smoothly without jumping | Explains the two settings that matter most by letting you feel them |
| Drill showcase | The sticky stage crossfades (blur 8 px, scale 0.96, 420 / 520 ms) to the drill you're reading; idle layers pause and unread write-ups dim to 40 % until hovered or focused | One focal motion that follows the reading, and the page tells you which text belongs to it |
| Motion path tile | A dot runs the route while hovered or focused | Shows the path's speed and shape, which a still line can't |
| Target preview (Controls › Targets) | Shape, color, size, opacity, and letters update live on `ease-spring` (260 ms) | The canvas is dimmed behind the panel; this is the feedback |
| Controls panel | Slides in 24 px from its edge with a fade on the drawer curve (300 ms in, 200 ms out); a bottom sheet on touch | Comes from where it lives; the canvas stays visible behind |
| Guide dialog, reset dialog | Fade and subtle scale from the centre (`guide`: 0.97 + 12 px lift, 300 ms in / 180 ms out; `reset`: 0.96, 220 ms in / 160 ms out) | A modal decision point; no travel, so it reads as "in front", not "somewhere else" |
| Drill previews | Loop only while intersecting the viewport (`IntersectionObserver`) unless explicitly toggled; tiles and lists play only the one you point at; the island thumbnail is always still (`playing={false}`) | Shows each drill's motion where it explains something, never in the trainer's corner of the eye |
| Routine timeline (articles) | The segment you point at plays its drill, the rest dim to 50 % | Connects each minute block to the drill it stands for |
| More guides cards | The two app marks part by 6 px each on hover | "Versus" made physical, once, on intent |
| 404 | The target runs its route once and stops at the break (2.4 s after 300 ms delay) | Tells the "path ends here" story; plays once |
| Hero | Text rises once on load | First impression only |
| Page to page | Native cross-document view transition: the old page fades and lifts 8 px (140 ms), the new one fades up from 12 px after 60 ms (320 ms), both on `ease-out`, over the page background. The site header has its own `view-transition-name`, so it holds still while the content changes | Links feel like moving within one place instead of a reload; no script, and Firefox simply navigates |

Never: animation on keyboard shortcuts beyond the state change itself, staggers longer than six rows, looping motion in the trainer chrome, `transition: all`.

**Reduced motion:** page-to-page transitions and smooth scrolling are off, and a global rule turns animations into a 1 ms jump and limits transitions to color, opacity and shadow. Components also opt out explicitly: the island snaps open and closed, `smoothResize` skips animation, sliders leave no wake, select values and morph tooltip labels only fade (`0 px` travel), menus only fade, the controls playground holds still, previews and path tiles stay still (Lilac Chaser keeps one hidden gap dot), the showcase only fades (`200 ms`), and the trainer starts paused.

## Sound

[Cuelume](https://github.com/danielwh2/cuelume) (`cuelume`) synthesizes every cue with Web Audio: no audio files, no network, no CSP host. `src/lib/sound/sound.svelte.ts` owns it. Theme `bubble` (knocks, drips, corks, gulps): playful without getting loud, picked by ear over `default`, `mech` and `press`. On by default like bencho; the header speaker toggle and Controls › General › Sound turn it off, saved as `foveaflow-sound` in the browser. Turning it on unlocks audio in that click and plays the switch; turning it off lets the switch's own cue finish (400 ms) before muting.

The rules, from bencho and Cuelume's own guide:

- A cue confirms a change a person made. Picking the value that is already chosen, hovering, autoplay, a form reset, a value restored from storage and a controller call (`imperative`) stay silent (`isPersonChange`).
- One cue per action. A menu pick plays its choice, not the menu closing as well.
- The cue names the kind of event, the direction names which way: later options rise, earlier ones fall.
- Nothing in the drill itself makes sound. The trainer chrome does; the target never does.

| Interaction | Cue | Why |
| --- | --- | --- |
| Option in a menu, segmented control, tab, radio, drill switch | `select`, direction by position | A woody detent: a choice moved, and which way |
| Slider step, arrow-key size and speed | bencho's own slider tick, ported note for note: a soft 174 → 155 Hz sine (250 ms, 640 Hz low-pass) whose pitch follows the thumb, 0.75× at the start to 1.5× at the end; at most one per 150 ms, so a slow drag ticks per step and a fast one rolls. Half as loud as a menu pick (measured peak 0.043 against 0.087) | Cuelume has no pitched cue. The pitch tells you where you are on the range, the rhythm how fast you're moving |
| Switch, play / pause, reverse, `D` theme flip | `toggle`; switching off, pausing, reversing and going dark play it backwards | Two states, and the sound says which one you landed in |
| Controls, guide, reset dialog open | `open` subtle | A panel arrives |
| Those dialogs close | `close` subtle | Dismissal |
| Menu, color popover, accordion | `open` / `close` subtle | A smaller surface arrives or leaves |
| Island opens or closes because of you (hover, focus, tap, Escape, pointer away, M) | `open` / `close` subtle | The notch moving is a real state change; its load intro and the tuck-away after 3 s stay silent, and so does the island under an opening dialog |
| Color preset swatch | `select` | A pick. Dragging the area or hue is continuous, so it stays silent |
| Hex field typing | `type` (`data-cuelume-type`) | A keystroke per key, throttled by Cuelume |
| Section nav jump | `navigate` subtle, backwards going up the page | Movement through the page, not a choice |

Never: a cue per animation frame or per drill event, hover sounds, a cue for pages loading.

## Components

`src/lib/components/ui/` holds the kit. Interactive parts are [ui-sdk](https://ui-sdk.dev) (`@ui-sdk/svelte`) components with our classes; read `node_modules/@ui-sdk/svelte/docs/llms.txt` and the component's page before changing one. Don't hand-roll a role that ui-sdk ships.

| Component | Built on | Use |
| --- | --- | --- |
| `styles.ts` | — | Shared class groups (`buttonClass`, `pressable`, `popupSurface`, `listItem`, `listGroupLabel`, `dialogSurface`, `sheetPresentation`, `settingsGroup`, `segmentTrack`/`Thumb`/`Indicator`/`Item`, `backdrop`, site layout tokens) |
| `browser.ts` | ui-sdk Agent | `setStyle` attachment, cached `prefersReducedMotion`, theme helpers (`themeOptions`, `selectTheme`), and `startAgentBridge` |
| `motion.ts` | — | Shared motion attachments: `followIndicator` (two-edge travelling highlight), `smoothResize` (animated height/width transitions), and `setTravelDirection` (RTL-aware direction tagging) |
| `tooltip-group.svelte` | Popover API | Wraps a toolbar; every descendant with `data-tip` (and optional `data-tip-key`) shares one morph tooltip in the top layer with two-edge travel and sliding labels. Triggers carry `aria-label` and `aria-keyshortcuts`, so the tooltip itself is `aria-hidden` |
| `select.svelte` | ui-sdk Select | Every choice from a list. Groups, leading icon, rolling value with `smoothResize("width")`, 40 px rows (48 on touch) dealt via `list-deal`, shared `stretch-indicator-y` highlight, 18 px filled check badge. Sheet on touch; `compact` renders as a ghost popover and hides the chevron on phones |
| `slider.svelte` | ui-sdk Field + Slider | Every ranged setting (`RangedSetting`): pulls min, max, step, and formatter from `settingRanges`, draws flush thumbless 3 px bars (`justify-between`) with symmetrically rounded outer end caps (`3 px 6 px`) and bencho drag-speed wake physics, plus the formatted value. `FieldLabel` focuses the slider; `thumbLabel` gives the thumb a longer name where needed |
| `color-field.svelte` | ui-sdk Color Picker + Popover + Label | Colors: swatch + hex trigger named by its visible `Label`; popover with saturation area, hue slider, presets and a hex field |
| `swatch-dot.svelte` | — | Contrasting color swatch button dot with check indicator |
| `brand-mark.svelte` | — | Logo |

Also from ui-sdk, used directly: Button, Dialog (controls, guide), Alert Dialog (reset), Tabs (control sections), Radio Group (target shapes, Lilac swatches), Switch (settings toggles), Segmented Control (island drills, direction, theme), Accordion (quick answers), Toggle (header sound).

Keyboard shortcuts register with ui-sdk's `useShortcut` from the table in `trainer/shortcuts.ts`, so they pause while a modal is open and ignore text fields. `isKeyCapturedBy` adds what ui-sdk can't know: a focused slider, menu or select keeps every key, a focused radio or tab keeps the arrows, and a focused button keeps Space. Letters always reach the shortcuts.

Usage rules:

- Name every control. Visible labels come from the label part (`FieldLabel`, `Label`, `SelectLabel`), so a press on the label reaches the control; icon buttons from their tooltip; sliders and groups from `aria-label` when the visible label is shorter than the setting (`Target size`, `Target speed`).
- Keep labels unique per surface so agents and screen-reader users can tell controls apart.
- Change state through the trainer's methods in `onValueChange`, never in DOM listeners, so agent changes take the same path.
- Mark anything an agent must not do alone with `data-agent-confirm` (the reset confirmation does).
- Popups render in the top layer. Never put one inside a link or a clickable card.
- Class lists use tokens only. A value that is not on a scale here needs a reason in this file first.

### Agents

`startAgentBridge()` in `src/lib/components/ui/browser.ts` creates one ui-sdk agent bridge per page and registers its `snapshot`, `act`, and `query` tools with WebMCP when the browser has it. Steps marked for a person are refused. The site's own WebMCP tools live in `src/pages/index.astro`.

## References per surface

Every surface names the reference it was measured against and what was taken from it. bencho blocks come from the MIT source (`github.com/cabralorenzo/bencho`), designbookmark components from their published code (`designbookmark.com/motion-src/code/db-*.txt`).

| Surface | Reference | Taken from it |
| --- | --- | --- |
| Island at rest | MacBook notch, bencho dynamic island | 176 × 32 notch (184 × 36 on touch) with 12 × 16 px concave elliptical ears and squircle bottom corners (`corner-shape: squircle`, 22 px; 14 px round fallback), in the popover surface, no content |
| Island open | MacBook notch apps (NotchNook), bencho dynamic island | Same notch shape grown to 576 px (`min(36rem, calc(100vw - 1rem - 2 * var(--ear-x)))`) with 48 px squircle corners (32 px round fallback) on `ease-spring-soft`; drill tabs and app actions along the top, a still preview, the path, sliders and a large play button below |
| Menus | bencho picker, designbookmark spring dropdown | Card radius 20, padding 8, rows 40 (48 on touch) at radius 14, 18 px filled check badge (`rounded-md`); `popup-unfold` (0.96 × 0.9 and 6 px offset); rows dealt 35 ms apart (`list-deal`); shared `stretch-indicator-y` highlight |
| Sliders | bencho wake slider | Flush thumbless 3 px bars (`justify-between`) with symmetric 3 × 6 px rounded outer caps, energy per bar from drag speed `1 − e^(−v / 900)`, decay `e^(−6.5 dt)`, keyboard wake 0.3 |
| Switch | bencho liquid toggle | Off: slab track with a grey thumb; on: ink track with slab thumb; track carries the state; colour eases, thumb springs and stretches while held |
| Segmented controls, tabs | designbookmark plan switch | Two-edge `stretch-indicator`: leading edge `330 ms` (`ease-edge-lead`), trailing edge `790 ms` (`ease-edge-trail`); direction written before layout is read |
| Tooltips | designbookmark morph tooltip; Emil Kowalski's tooltip timing | One morph tooltip per toolbar; first show after 420 ms with scale from 0.72; travels with lead/trail edges; old label slides out 14 px, new one in from the far side; 400 ms warm window, 140 ms leave grace |
| Color picker | bencho picker (card), ui-sdk Color Picker | Popover radius 20 and `popup-unfold` motion; 20 px thumbs with a 2 px white ring; 8 presets in one row; hex field 36 px |
| Controls panel | iOS settings | Grouped rows with hairlines between them and `smoothResize` cards, section titles outside the card; drawer ease `0.32 0.72 0 1` |
| Reset dialog | bencho card surfaces | Radius 28, 24 px padding, two equal 40 px actions; scale 0.96 + fade in 220 ms |
| Home guide dialog | bencho wall cards, Apple sheets | Stage crossfades (300 ms) to the pointed drill; name pill on `popover/90`; full-width action on phones |
| Drill guide dialog | bencho wall cards | Live preview stage with name pill; steps, callout, accordion; 704 px wide (`w-176`) |
| Guide page | bencho wall (drill tiles), Apple scrollytelling | Split hero with 2 × 2 drill tiles that play on hover; sticky blur-crossfading stage with unread sections at 40 %; 20-tile route grid; live `rAF` controls playground |
| FPS article | bencho stacked bars | Routine split by minutes, each segment a drill preview; hover plays one, dims the rest |
| BlinkCamp, EyeTrainer.gg comparisons | bencho card surfaces | Comparison table inside a `card` with FoveaFlow's column shaded on `fill` and horizontal scroll on narrow screens |
| Privacy, Terms | bencho type scale | Editorial split, sticky headings, 16 / 24 body |
| 404 | bencho one-shot story blocks | Route runs once and stops at the break; no loop |
| Header, section nav, footer | bencho site chrome, designbookmark plan switch | Solid 64 px header; compact icon selects and sound toggle with a shared morph tooltip; sticky section nav with two-edge `primary` pill; top-bordered footer with Drills and site columns |

## Layouts

### Trainer (`/` and every drill route)

- Full-screen `canvas` stage with the drill.
- **The island**, top center, flush with the top edge, in the popover surface like every other floating panel. It keeps the notch shape (flat top, concave ears, squircle bottom) at rest and open:
  - At rest: a 176 × 32 px notch (184 × 36 on touch). It opens for 3 s on load first.
  - Open, up to 576 px wide: drill tabs (icons, the chosen drill also shows its name) with Language, Guide (G) and Controls (S) on the top row; below, a still preview of the drill, then the path select (P) for Smooth Pursuit or the drill's one-line summary, Size and Speed (or Lilac Chaser's Dot color and Scale), and a 48 px play/pause (Space) with reverse under it.
  - On phones it opens to `calc(100vw - 1rem - 2 * var(--ear-x))`; drill tabs show icons only and the preview is hidden.
- **Controls** (S): right-side panel 416 px wide, inset 8 px, with tabs Targets / Drill / General, opening on Targets. Each tab is grouped settings rows in `fill` cards with `smoothResize`, iOS-style: the label, the control on the right (sliders run under the label), hairlines between rows, small section titles above a card. Targets opens with the live target preview. Footer: Done. On touch screens it is an 85 dvh bottom sheet.
- **Guide** (G): 704 px dialog (sheet on touch). On top, a 256 px stage band (208 on phones) with the drill's live preview and its name pill; on `/` the stage crossfades to whichever drill in the list you point at or focus. The body scrolls underneath with soft fades at both edges: title, lede, and either the drill steps, benefits callout, and quick answers accordion (on drill routes) or the 4-drill list (on `/`). Footer: updated date, GitHub, Privacy, Terms, and the primary Read full guide.
- **Reset**: an alert dialog over the controls.

### Content pages

- Sticky 64 px header on solid `background`: brand, Guide (not on `/guide/`), Open FoveaFlow, Language, Theme, Sound. On phones the brand label collapses to an icon and compact selects hide their chevrons.
- Page width 1280 px with 16 / 24 / 32 px gutters.
- Hero: centered on articles and legal pages (breadcrumb chips, title 36 → 52, lede 16 → 20, actions, updated date, plus the comparison table or routine timeline below when present). On `/guide/` it uses a split layout (title 36 → 52 → 72 on the left, 2 × 2 drill wall on the right).
- Section nav: a sticky chip bar under the header ("On this page") with a sliding two-edge `primary` pill for the current section that holds on the target chip until `scrollend` and scrolls into center view as you read.
- Sections 96–128 px apart, in an editorial split from `lg`: heading and intro sticky on the left (352 px), content on the right.
- Guide extras: the drill showcase (sticky live stage beside the four drill write-ups, each starting level with the stage top), the motion path gallery (one grid of 20 route tiles, 2 → 4 → 5 columns, the two unpredictable paths first with a badge), the audience list, the controls playground, article cards, reference list.
- Closing call to action: a dark band with the title, button and a live pursuit preview.
- Comparison table: inside a `card` with horizontal scroll on narrow screens; FoveaFlow's column is shaded on `fill`, the competitor's stays muted.
- Footer: top-bordered grid on `background` with brand and the free-use line, a Drills column (icon + name) and a FoveaFlow column (Guide, Privacy, Terms).
- References list: one row per source with its domain under the title.
- More guides: three cards with a visual header: the warmup shows its routine as a strip of drill icons sized by minutes, comparisons show both app marks stacked (they part on hover).
- Article routines (FPS warmup): the hero leads with the routine itself, a timeline bar split by minutes. Each segment is a link to its drill showing the drill's preview and a localized duration (`Intl` minutes, no dictionary strings); the hovered or focused segment plays and the others dim. On phones it is a slim icon bar. Comparisons lead with the comparison table instead.
- Scroll areas (Controls panel, guide dialogs, section nav) fade content out at their edges (`scroll-fade-y`, `scroll-fade-x`) instead of cutting it. The Controls panel and guide text hide the scrollbar (`scrollbar-none`) and rely on that fade, so content keeps its full width at any length.
- Short screens (`short` variant, `max-height: 32rem`, phones in landscape): the site header scrolls away and only the section nav stays pinned (section scroll margin 64 px), and the guide dialogs put the stage beside the text (2 : 3 columns) so the text gets the full height to scroll. The Controls panel drops its Done footer (the close button stays), tightens its header and shrinks the target preview to 112 px.
- Prose in articles and legal pages is capped at 65 characters per line (`max-w-prose`).

### Not found

Centered 404 scene, title, line, and two buttons.
