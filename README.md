# OakLine Fence — Homepage Demo

Static homepage for the OakLine Fence Local Business Growth System demo.
Plain HTML/CSS/JS, no build step. Moooi editorial system: navy scenes,
cream plinth catalogue, square images, flat colour fields, zero gradients.
All photography is local in `assets/` (plinth material cutouts, craft scenes,
gallery installs, hero poster + `hero-motion.mp4` ~5.5 MB, poster-first:
video loads/plays only on fine-pointer, non-reduced-motion devices).

## Run locally

```bash
cd oakline-fence   # this repo folder
python3 -m http.server 8000
# open http://localhost:8000
```

## Files

- `index.html` — nav + mega menus, hero scene, material rail, editorial
  pain/process, pricing plinth catalogue, yellow split panel, service areas,
  gallery filters, reviews, FAQ accordion, final scene, navy footer,
  estimate drawer markup.
- `styles.css` — tokens (navy `#0A1633`, Signal Yellow `#FFC800`, paper,
  plinth `#f7f4ef`), spacing scale, shared `--edge` alignment, Bricolage
  Grotesque display, Inter body, Source Serif 4 descriptive paragraphs.
- `api/lead.js` — Vercel serverless lead endpoint → HubSpot Forms API.
- `HUBSPOT-SETUP.md` — free CRM setup, pipeline, env vars, test lead.
- `app.js` — mega menus (aria-hidden/inert when closed), mobile menu,
  header scene/solid/hide behaviour, gallery filter, FAQ, reveal-on-scroll,
  estimate drawer logic.

## Estimate drawer

Right slide-in overlay opened by every CTA; pricing/gallery buttons pre-select
the fence type. One action CTA (Continue; final step Request Free Estimate),
back icon in header on steps 2–4 only, centred heading, close X.
Four steps (Your fence → Your property → How we reach you → Booking summary
with Edit), then a personalised success receipt. Help text under fields,
Done / In progress / Pending status, inline validation, optional yard-photo
upload with preview, answers preserved on close/back, Esc/backdrop/X to close,
mobile full-screen.

**Lead backend:** submit posts to `POST /api/lead` (`api/lead.js`, Vercel
serverless), which validates server-side, blocks spam (honeypot, too-fast
submit, per-IP rate limit), and forwards the lead to the HubSpot Forms API
(free CRM). Until `HUBSPOT_PORTAL_ID` / `HUBSPOT_FORM_GUID` are set in
Vercel, the API returns 501 and the site shows a clearly labelled simulated
demo receipt — nothing is sent. Setup: see `HUBSPOT-SETUP.md`.
Photo is filename-only for now; the photo itself is not uploaded.

## Backend TODO (before real client launch)

- [x] Form endpoint delivering a real lead to HubSpot free CRM
      (owner notification + homeowner acknowledgement via HubSpot form
      settings — see `HUBSPOT-SETUP.md`).
- [x] Spam protection (honeypot / rate limit) and server-side validation.
- [ ] Real photo upload (storage + link on the CRM record).
- [ ] Swap list — demo data, labelled on site, replace with client's real facts:
      sample prices (Wood $8,450 / Vinyl $12,359 / Aluminum $14,900 /
      Chain Link $4,650), reviews, stats (240+ / 4.9 / 2 days),
      phone `(919) 555-0142`, email `hello@oaklinefence.example`,
      generated demo photography in `assets/`.
- [ ] Service-area pages (Raleigh / Cary / Wake Forest templates) for local SEO.
- [ ] Analytics + conversion events (drawer open, step complete, submit).
- [ ] Compress hero video further / add WebM variant if mobile autoplay wanted.
- [ ] Phase 2 (after a pilot pays): instant aerial budgeting estimate.

## Deploy

Vercel deploy from repo `groovz009/oakline-fence`, main auto-deploys.
Environment variables: `HUBSPOT_PORTAL_ID`, `HUBSPOT_FORM_GUID`
(see `HUBSPOT-SETUP.md`). Local static serving does not run `/api/lead`;
use `vercel dev` to test the real submit flow.
