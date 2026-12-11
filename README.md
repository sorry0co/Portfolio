# Yazid Aminu — Portfolio

A single-page portfolio for a front-end developer. Dark, typographic and
deliberately physical: the work is presented as a rotating spiral, the hero
portrait is drawn live in canvas, and every effect has a job.

No build step and no frameworks. Open `index.html`, or serve the folder:

```bash
python -m http.server 8000
```

## The six effects

| # | Effect | Where | What it does |
| - | ------ | ----- | ------------ |
| A | **Particle portrait** | Hero | A procedurally drawn profile bust is converted into a point cloud, lit by a distance field, and scanned with a light sweep that leans toward the cursor. |
| B | **3D parallax** | Hero, global | Scroll and pointer depth on the oversized wordmark, grid, glow and portrait frame. |
| C | **Liquid distortion** | About plate, active project cover | SVG `feTurbulence` + displacement map, animated on hover and focus. |
| D | **Spiral gallery** | Selected work | Projects sit on a draggable helix. Rotating it changes the active project; neighbours fall back in depth and opacity. On mobile it becomes a scroll-snap track. |
| E | **Venom button** | Primary CTAs, form, mobile menu | Blob layer with a gooey SVG filter morphs under the label on hover. |
| F | **Dither explosion** | Page load, project switches | A canvas of pixel blocks bursts outward to cover a transition, then clears. |

Everything is Canvas 2D, CSS 3D, SVG filters and `IntersectionObserver` —
no Three.js, no GSAP, no animation library.

## Sections

1. **Hero** — name, role, the particle bust, availability.
2. **About** — a short statement, working principles and facts, beside the
   contour "signal field" plate with liquid distortion.
3. **Selected work** — the spiral, project details, live links.
4. **Skills & technologies** — rated rows with notes.
5. **Experience** — the learning timeline.
6. **Contact** — email, phone, location, form and social links.

## Structure

```
MI-PORTFOLIO/
├── index.html          # All six sections, inline SVG filters
├── css/
│   └── style.css       # Design system, effects, breakpoints, reduced motion
├── js/
│   ├── data.js         # EDIT THIS: profile, projects, skills, journey
│   ├── main.js         # Content rendering, nav, menu, form, clock
│   ├── portrait.js     # Procedural particle bust
│   ├── spiral.js       # Helix gallery + dither handoff
│   └── effects.js      # Parallax, liquid, dither intro, reveals
├── assets/
│   ├── signal-field.webp   # Generated contour artwork
│   └── shot-*.webp         # Real project screenshots (1200×704)
└── projects/
    ├── cryptex/        # Dashboard
    ├── funiro/         # Furniture storefront
    ├── ichess/         # Chess learning platform
    └── shoplite/       # Shopping site
```

## Editing content

All copy lives in `js/data.js`:

- `profile` — name, role, email, phone, location, links
- `skills` — name, level, rating (0–100), note
- `projects` — id, index, name, subtitle, type, cover, description, tech,
  meta, `url`, optional `pages`
- `journey` — timeline entries
- `highlights` — the four figures in the ledger
- `principles` — words shown next to the about plate

Add a project by dropping a folder in `projects/` and adding an entry. The
spiral builds itself from the array order.

## Responsive & performance

- Breakpoints at 1180, 980 and 720 px; the layout is verified at 1440, 1024,
  768, 390 and 360 px.
- Below 720 px the spiral becomes a horizontal scroll-snap track, heavy SVG
  filters are switched off, and the hero canvas DPR is capped at 1.15
  (1.5 on finer pointers).
- The portrait uses a fixed point budget and only renders while visible.
- `prefers-reduced-motion` disables the intro, scanning, parallax and reveals;
  content stays fully readable.
- No horizontal overflow at any tested width.

## Accessibility

Semantic landmarks, labelled controls, visible focus rings, keyboard-operable
navigation and spiral arrows, skip link, decorative canvases marked
`aria-hidden`, and a reduced-motion path.

## Browser support

Modern evergreen browsers. The effects rely on canvas, CSS 3D transforms and
SVG filters; if a filter is unavailable the layout and content still work.
