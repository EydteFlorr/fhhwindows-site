# FHHWindows

**Software, systems, and ideas.**

FHHWindows is an independent software and systems studio exploring practical tools, thoughtful interfaces, and new ways to interact with computing.

This repository contains the source code for the FHHWindows website and its interactive browser-based lab.

## Overview

The website introduces the studio, presents its current areas of work, and provides a place to explore selected experiments. It is designed as a lightweight, responsive static site.

### What you'll find

- **Company website** — information about FHHWindows, its work, and updates.
- **Bilingual interface** — English and Simplified Chinese language options.
- **FHH Lab** — interactive browser demonstrations:
  - **FHH Desktop** — a desktop-environment concept presented in the browser.
  - **FHH Notes** — a lightweight writing space that keeps drafts in the visitor's browser.
  - **FHH Calc** — an everyday calculator.
  - **FHH Terminal** — a simulated command-line environment with a limited set of supported commands.

## Project structure

```text
.
├── index.html
├── README.md
└── assets/
    ├── app.js
    └── styles.css
```

## Run locally

The site is built with static front-end files and does not require a build step, package manager, database, or application server.

You can open `index.html` directly in a modern browser. For local development, you can also start a simple HTTP server from the project directory:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Technology

- HTML
- CSS
- Vanilla JavaScript
- Browser storage for local note drafts

The site has no required third-party runtime dependencies. Web fonts are loaded from Google Fonts when available, with system-font fallbacks.

## Development

| File | Purpose |
| --- | --- |
| `index.html` | Page content, layout, and language text |
| `assets/styles.css` | Visual design, responsive layout, and component styling |
| `assets/app.js` | Language switching and interactive lab demonstrations |

When making changes, test the page at desktop and mobile widths and verify that the navigation and each lab demonstration behave as expected.

## Deployment

This is a static website and can be hosted by any provider that serves HTML, CSS, and JavaScript files.

For GitHub Pages, publish the repository from the desired branch and select the repository root as the publishing source. The resulting site URL is shown in the repository's **Settings → Pages** section.

## Project notes

The lab contains experimental browser demonstrations rather than installable desktop software:

- FHH Desktop is an interface concept running inside the browser; it is not a bootable operating system.
- FHH Terminal provides a limited simulated command set and does not execute operating-system commands.
- FHH Notes stores drafts locally in the current browser. Notes are not automatically synchronized between devices or visitors.

These boundaries are intentional parts of the current preview.

## Contact

For feedback, collaboration, or general inquiries, use the contact details published on the [FHHWindows website](https://eydteflorr.github.io/fhhwindows-site/).

---

© FHHWindows
