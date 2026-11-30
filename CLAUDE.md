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

- The lift icon (top right) is the only menu and also the transition between floors.
- Floors: 24 hero, 23 penthouse, 22 extra offer, 21-15 homes, 11 calculator and advisor, 10 our
  office (services, steps, about, team, partners), 9-7 offices, 2-1 shops, 0 street (reviews, FAQ,
  booking, contact, footer). Each listing is one full-screen floor with a card and a detail dialog.
- Files: `index.html`, `css/lift.css`, `js/lift.js`. No libraries: `position: sticky` pins, one
  scroll-driven render function does the ride (the menu plays the same function on a timer).
- Photos in `images/web/lift/`, originals in `images/lift/` and `images/` (git-ignored). Only
  floors next to the current one load their photo.
- Clouds and the door photo start on the first interaction (clouds during load cost ~25 Lighthouse points).
- Fonts: Archivo (display), Atkinson Hyperlegible Next (text). One accent: amber `#FFB547`.
