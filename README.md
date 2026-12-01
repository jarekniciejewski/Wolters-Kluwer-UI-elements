# Wolters Kluwer – UI elements

Component list for the project, built from the **LR VisionApp Component Library** in Figma.

**Live previews:** https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/

Each component lives in `components/<name>/` as plain HTML + CSS with its own assets, so it can be dropped into any stack.

## Components

| Component | Description | Variants | Figma | Demo |
|---|---|---|---|---|
| Chrome | Application shell: header, spine (side navigation), footer and the tablet/mobile action bar. Page content goes in `.wk-main`. | desktop (≥1024px), tablet (600–1023px), mobile (<600px) | [chrome](https://www.figma.com/design/cwDbpijHWUOSJv8f4PFC7E/LR-VisionApp-Component-Library?node-id=219-14312) | [Preview](https://jarekniciejewski.github.io/Wolters-Kluwer-UI-elements/components/chrome/) |

## Usage

1. Load the Fira Sans font (400 and 500) and `components/<name>/<name>.css`.
2. Copy the markup from the component's `index.html`.
3. Icons and logos are the original SVGs exported from Figma, in `components/<name>/assets/`.

Variants switch automatically with CSS media queries; no JavaScript is required.

## Notes

- **Chrome › avatars:** the user and organisation avatars are data, so the demo shows initials. Put an `<img src="…" alt="">` inside `.wk-avatar--user` / `.wk-avatar--business` to show a photo or logo.
