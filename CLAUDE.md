# Budai Torony demo

VarBro portfolio **concept** site, not a real client. Static HTML/CSS/JS, no build step,
deployed to GitHub Pages from `main` (root).

- Repo: `vargagyorgy1204-create/othonkft`
- Live: https://vargagyorgy1204-create.github.io/othonkft/

## Testing: FAST rules

- After a change: one screenshot at 1440x900 and one at 390x844, plus a console check.
- Lighthouse and extra viewports only when the prompt says "FULL CHECK".
- Keep reports short.
- Screenshots go in `audit/` (git-ignored).

## Site notes (concept "Lift")

- One company name: "Budai Torony" (rebranded from "Othon Kft."; the repo and URL keep the old name).
- Logo: `images/brand/budai-torony-mark.svg`, and `-small.svg` for 16-32px. The PNG artwork is not committed.
- Formal Hungarian (Ön), sentence case.
- Icons are inline SVG copied from `lucide-static@1.84.0` (no icon script, for performance).
- All photos are our own (no Unsplash). Reviews have initials, not photos.
- Keep `noindex`, the footer concept sentence and the "Made by VarBro" pill.
- Demo sites show no e-mail address — phone placeholder + form only. Form field placeholders may
  only be `nev@example.com` or `nev@pelda.hu`.
- No street address: the location is always "Budapest, XIII. kerület" (one tower in district XIII).
- The lift icon (top right) is the only menu and also the transition between floors.
- One tower in Budapest XIII. Floors (each one a stop): 24 roof terrace (hero), 23 penthouse
  (two-storey), 22-20 extra offer, 19/18/15/14/12 apartments, 9 our office, 7/5/3 offices,
  2 shop, 1 hospitality, 0 street (only the footer below). Other floors are counted past.
- Floor 9's arrow opens the "Irodánk" sheet (about, how we work, team, reviews, loan calculator,
  FAQ). "@ Kapcsolat" is a dialog, not a floor (consultation form and phone). Booking a viewing
  is its own dialog (`#dlg-booking`, links `#megtekintes`; shows the listing when asked from its details).
- The floor menu grows out of the lift icon and shrinks back into it.
- Ride length: extra per ride only with the doors shut. Scroll +20% per floor of distance (when
  over 1); menu 1.5 s, +0.6 s per floor of distance (when over 1), capped at 3.5 s (js/lift.js, top).
- Floor galleries: the floor's own photo, then its `gal-XX-N` pictures listed in the stop's
  `template.more` (the detail view reads the same list; `data-focus` aims the phone crop). Only the
  next picture is fetched ahead. Originals `images/lift/gal-*.jpg` stay out of git. Retouched in the
  WebP copies, redo on re-export: monitor labels (03-1), laptop logos (05-1), corner sparkle
  trimmed off (18-2, 22-0). Floors 22 and 21 use `gal-XX-0` as their main photo.
- Floor 9 is a five-slide office slider: its panels are cloned at run time from the sections of
  `#dlg-house` (`PANELS` in js/lift.js), so edit the text there only. Main photo `office-*` comes
  from `images/lift/office-v2.jpg` (two laptop logos retouched; the phone file is a wider slice
  over a darkened reflection so both faces survive narrow screens).
- The tower is one screen (`html.is-stage`); floors never change by page scroll. Only the street
  scrolls, to the footer.
- Touch layout and the call buttons = `(max-width:820px), (hover:none) and (max-width:1366px)`
  (the owner's 1920px Windows touch laptop reports hover:none). The first wheel or mouse move adds
  `html.has-mouse`, which hides the buttons for the session. Wheel and keys work in every layout.
- Desktop: one wheel/touchpad gesture or key = one floor (locked until the ride ends + .25s; panels
  scroll first). Its ride (`deskRide`) is transforms and opacity only: 1.4s, +180ms per storey, cap
  3.2s; measure sizes in `measureRide`, never during a ride.
- Touch and narrow screens (`html.is-flat`): the tower is one 100dvh screen, floors change only by
  the two call buttons under the indicator, the menu and links; vertical swipes do nothing. Only the
  street scrolls (to the footer). First-visit button pulse remembered in `bt-liftHint`.
- The address only ever names a floor. Dialogs never write a hash; each open dialog holds one
  history entry so Back closes it (`showDialog` in js/lift.js: use it, not `showModal`).
- Demo forms use their own Hungarian messages (`CHECKS`, `novalidate` set by script).
- Files: `index.html`, `css/lift.css`, `js/lift.js`. No libraries: `position: sticky` pins, one
  scroll-driven render function does the ride (the menu plays the same function on a timer).
- Phone files of floors 9 (`office-phone`), 2 (`commercial-phone`) and 1 (`f01-vendeglato-phone`) are a wider slice of
  the photo over a darkened mirrored fill (under the card), not a plain 9:16 crop.
- Every floor has its own photo. The 03-coworking and 05-kisiroda originals carry brand marks
  (coffee machine, laptop, monitor) that are retouched in the WebP copies; redo that on re-export.
- Photos in `images/web/lift/`, originals in `images/lift/` and `images/` (git-ignored). Only
  floors next to the current one load their photo.
- Clouds and the door photo start on the first interaction (clouds during load cost ~25 Lighthouse points).
- Fonts: Archivo (display), Atkinson Hyperlegible Next (text). One accent: amber `#FFB547`.
