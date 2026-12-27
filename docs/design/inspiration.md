# Design inspiration

Open the live references below while designing new components or interactions rather than relying only on these notes.

- `bencho.dev` (`github.com/cabralorenzo/bencho`) supplies the monochrome palette (`#ffffff`/`#000000` grounds, `#f7f7f6`/`#0f0f0f` cards, `#17181a`/`#ffffff` ink, `#2231dd`/`#9aa8ff` focus ring), pill controls (`999 px`), `20 px` block / `24 px` wall-card radii, flat hairline elevation, Inter typography, spacing rhythm, and tactile motion feel. FoveaFlow pairs those tokens with Hugeicons Free (`Stroke Rounded`) icons in [`design.md`](./design.md).
- `designbookmark.com/motion` is a catalog of interaction patterns only. Do not copy its colors, iOS system fills, typography, or corner radii.

Use the sun/moon switch in the bencho.dev header to compare its light and dark palettes.

## bencho.dev blocks

Each block also renders live on the [bencho.dev](https://bencho.dev/) home page wall. Dimensions and durations below describe bencho.dev's originals; FoveaFlow uses the token values in [`design.md`](./design.md).

### Buttons and toggles

- [Huddle](https://bencho.dev/blocks/huddle): Basic card reference with `16 px` padding, `16/22` medium title, `12 px` muted labels, and a full-width `40 px` primary button that scales to `0.96` on press.
- [Liquid toggle](https://bencho.dev/blocks/liq-toggle): Switch where the track fills with primary ink when active and the thumb shifts to the foreground surface over `420 ms`.
- [Magnetic select](https://bencho.dev/blocks/magnet-select): `44 px` circular buttons with a `220 ms` ease-out return.

### Inputs and selection

- [Assignees](https://bencho.dev/blocks/picker): Popover list with a chevron that rotates over `220 ms`, `8 px` menu padding, `48 px` rows, and a `6%` ink hover fill.
- [Checklist](https://bencho.dev/blocks/checklist): Compact list card whose container height animates smoothly (`420 ms`) when rows appear or leave.
- [Aspect ratio](https://bencho.dev/blocks/aspect): Segmented icon control (`36 px` track, `2 px` inset padding, `32 px` sliding thumb with a `0 1px 2px` shadow).
- [Palette](https://bencho.dev/blocks/palette): Color swatches laid out inside a recessed slab with strict concentric corner radii. Reference for the target color picker.

### Sliders, bars, and cards

- [Wake slider](https://bencho.dev/blocks/wake-slider): Row of vertical tick bars paired with a tabular `14 px` medium readout. Reference for the Size and Speed sliders.
- [Time scrubber](https://bencho.dev/blocks/time-scrubber): Horizontal ruler with fine ticks, `-0.03em` tabular display tracking, and `11 px` labels.
- [Stacked bars](https://bencho.dev/blocks/stacked-bars): Segmented control with a `34 px` track at `6%` ink, `2 px` padding, a `30 px` sliding thumb (`220 ms`), and `13 px` medium labels.
- [Action node](https://bencho.dev/blocks/action-node): `272 px` card with `20 px` padding, an `18 px` icon tile, `16 px` medium heading, and `13/19.5` muted description.
- [Magnifying dock](https://bencho.dev/blocks/dock): Compact icon toolbar with `20 px` icons, active indicator, and floating tooltip.

### Site chrome patterns on bencho.dev

- Header navigation: `36 px` nav links (`14 px` medium, muted ink rising to full ink on hover, subtle hover fill) paired with `36 px` circular icon buttons whose hover fill scales up from `0.86`.
- Filter chips: `36 px` controls with `14 px` medium text, `6%` ink fill rising to `10%` on hover, and crisp press scaling.
- Card wall: Elevated cards on a `12 px` grid gap with quiet hover affordances.

## designbookmark.com/motion

Browse [designbookmark.com/motion](https://designbookmark.com/motion) by component name (individual items do not have permanent URLs).

- "Morph tooltip": Icon toolbar sharing one tooltip with shortcut key chips. Used for the trainer toolbar tooltips (`G` and `S` in the utility bar, and `Space` on the play control).
- "Spring dropdown": Trigger-anchored popup menus like the drill and motion path selects.
- "Segmented control": Sliding thumb indicator for mutually exclusive options such as Theme (`Dark` / `Light`) and Direction (`Forward` / `Reverse`).
- "Tab pill": Sliding indicator across tab triggers in the Controls drawer.
- "Toggle switch": Thumb compression and travel for `Show trail`, `Show target letters`, `Sound`, and `Keyboard shortcuts`.
- "Range slider" and "Jelly slider": Thumb feel during pointer drags on Size, Speed, Opacity, and Scale.
- "Dynamic menu" and "Morph island": Floating container that resizes around active controls in the top trainer notch.
- "Bottom bar" and "Sidebar collapse": Responsive transitions from desktop right drawer to mobile bottom sheet.
- "Focus mode": Chrome fading out while a drill runs.
- "Hold to publish": Alternative press-and-hold confirmation pattern (FoveaFlow currently uses `AlertDialog` for `Reset to defaults`).
