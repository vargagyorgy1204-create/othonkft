# Othon Kft. demo

VarBro portfolio **concept** site, not a real client. Static HTML/CSS/JS, no build step,
deployed to GitHub Pages from `main` (root).

- Repo: `vargagyorgy1204-create/othonkft`
- Live: https://vargagyorgy1204-create.github.io/othonkft/

## Testing: FAST rules

- After a change: one screenshot at 1440x900 and one at 390x844, plus a console check.
- Lighthouse and extra viewports only when the prompt says "FULL CHECK".
- Keep reports short.
- Screenshots go in `audit/` (git-ignored).

## Site notes

- One company name: "Othon Kft.". Formal Hungarian (Ön), sentence case. One accent: `#1D6B4A`.
- Icons are inline SVG copied from `lucide-static@1.84.0` (no icon script, for performance).
- GSAP, ScrollTrigger and Lenis are self-hosted in `vendor/` and load on the first interaction.
- All photos are our own (no Unsplash). Originals go in `images/` (git-ignored); the site uses
  WebP copies in `images/web/`. Reviews have initials, not photos.

## Branch redesign-lift (concept "Lift", not merged until approved)

- One ride down a tower: floors 24, 18, 12, 8, 1, 0. Floor indicator top right opens the floor menu.
- Files: `css/lift.css`, `js/lift.js` (page features), `js/lift-motion.js` (scroll ride).
- Scene originals in `images/lift/` (git-ignored), WebP copies in `images/web/lift/`.
- Fonts: Archivo (display), Atkinson Hyperlegible Next (text). One accent: amber `#FFB547`.
