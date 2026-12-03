# Wolters Kluwer – UI elements

Component list for the project, built from the **LR VisionApp Component Library** in Figma.

**Live previews:** https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/

Each component lives in `components/<name>/` as plain HTML + CSS with its own assets, so it can be dropped into any stack.

## Components

| Component | Description | Variants | Figma | Demo |
|---|---|---|---|---|
| Chrome | Application shell: header, spine (side navigation), footer and the tablet/mobile action bar. Page content goes in `.wk-main`. | desktop (≥1024px), tablet (600–1023px), mobile (<600px) | [chrome](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=219-14312) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/chrome/) |
| Promo card | Card with an image, metadata line, title, description and a primary button. Image and metadata are optional. | 1 Column (default), 2 Column (`.wk-promo-card--2col`), 3 Column (`.wk-promo-card--3col`); desktop (≥1024px), tablet and mobile always use 1 Column | [Promo card](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=8440-95671) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/promo-card/) |
| News card | Card with a heading and a list of news items (metadata, linked title, snippet). Shows 3 items (6 in 3 column) with a Show more / Show less toggle. | 1 column (default), 2 column (`.wk-news-card--2col`), 3 column (`.wk-news-card--3col`, items in two columns); expanded (`.is-expanded`); tablet and mobile always use 1 column | [card/news](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=8437-142120) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/news-card/) |
| Browse list | Optional header and a list of link rows. Rows can show a chevron prefix or suffix, publication icon, description and favourite star; optional "See all" row. | Show header / Show all link (`.wk-browse-row--show-all`); indent Yes (default) / No (`.wk-browse-list--flush`); states default, hover, active (`aria-current`), focus, disabled (`.is-disabled`), loading (`.is-loading`) | [browse-list](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=8380-201635) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/browse-list/) |
| Filters | Filter node and filter set (checkbox or radio options, nested levels, search within, Show all), plus the full filter panel with sort select, Lookup filter and Date filter with calendar. | Filter set: Single level, Multi level, Stacked, Collapsed, Loading; header options search / info icon / counter. Panel: Search result page (left split pane, collapsible and resizable), Related documents (right side, sticky header); tablet and mobile open as a drawer | [Basic Filters](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=9620-46517), [Filter panel](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=13117-80598) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/filters/) |
| Basic text elements | Reading view building blocks: back link and breadcrumb, document header with status badge, tab navigation, meta data bar, paragraphs, section headers, numbered lists and highlighted resources (accordion); title page; simple and data tables; print preview pages. | Paragraph Default / Bold; list first and second level; meta data Default / Expanded (`.is-expanded`); highlighted resources paragraph, bullet list or files; Simple table Images (`.wk-table--images`) / List (`.wk-table--list`); Data table #1–#4 with sum rows (`.wk-table__sum`); Print preview first / second page | [Basic text elements](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=8380-201639) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/basic-text-elements/) |

## Usage

1. Load the Fira Sans font (400 and 500; Filters also uses 300 for placeholders) and `components/<name>/<name>.css`.
2. Copy the markup from the component's `index.html`.
3. Icons and logos are the original SVGs exported from Figma, in `components/<name>/assets/`.

Variants switch automatically with CSS media queries. Four components need a script: the News card (`news-card.js`, Show more / Show less), the Browse list (`browse-list.js`, favourite star) Filters (`filters.js` for filter sets; add `filter-panel.css` and `filter-panel.js` for the panel, Lookup and Date filters) and Basic text elements (`basic-text-elements.js`: tabs, meta data Show more / Show less, highlighted resources).

## Notes

- **Chrome › avatars:** the user and organisation avatars are data, so the demo shows initials. Put an `<img src="…" alt="">` inside `.wk-avatar--user` / `.wk-avatar--business` to show a photo or logo.
- **Promo card › image:** the demo uses the rocket illustration from the Figma file (`assets/promo-image.jpg`). Swap in your own image; it is cropped to fill (1.91 : 1 when stacked).
- **News card › tooltip:** the Figma component has a `tooltip` setting that is off by default; it is not built yet.
- **Browse list › favourite star:** states from `button-favourite` / `browse-row-favorites` in Figma. An unselected star only appears while the row is hovered or the star has keyboard focus (always on touch screens); a selected star (`aria-pressed="true"`) is filled orange. Hover shows a "Mark / Unmark as favourite" tooltip. `browse-list.js` toggles the star and fires a `wk-favourite-change` event so you can save the choice.
- **Filters › data:** filter sets are rendered from data: `new WKFilterSet(el, { title, type, items })`, where each item has a `label`, an optional `count` and optional `children`. Ticking a parent ticks all its children; a partly ticked branch shows the dash. Every filter fires a bubbling `wk-filter-change` event and has `count()` and `clear()`; the panel (`new WKFilterPanel(el, { variant: "search" | "related", sort, sections })`) totals them for its badge and Clear all.
- **Filters › gaps in Figma:** the Clear all button is hidden in every Figma variant, so it is shown only once a filter is applied. Figma has no collapsed state for the split pane, so it collapses to a narrow strip. Date labels are 12px, following the handoff note. Not built: the filter node's "Article range" and "Additional content" options (hidden in every variant).
- **Filters › focus:** the filter components use Figma's 2px black focus ring; the Chrome uses blue (`#007ac3`).
- **Basic text elements › tables:** tables are real `<table>` markup inside `.wk-table-scroll`, so they scroll sideways on narrow screens instead of squeezing. Number cells use `.is-num` (right aligned; a line break in the text starts the second currency line). The table images are the placeholder from Figma (`assets/image-placeholder.png`).
- **Basic text elements › gaps in Figma:** Figma shows the expanded meta data only inside the print preview, so the on-screen expanded state reuses that layout (label column, value beside it). The large title page heading drops from 48px to 32px below 600px wide; Figma has no mobile version of it. The print preview copies Figma's meta data values at 14px even though their labels are 9px.
