# OakLine Fence — Homepage Demo

Static homepage for the OakLine Fence Local Business Growth System demo.
Plain HTML/CSS/JS, no build step, no binary assets (photos are remote Unsplash URLs).

## Run locally

```bash
cd oakline-fence-site
python3 -m http.server 8000
# open http://localhost:8000
```

## Files

- `index.html` — page structure: nav + mega menus, hero, pain, service areas,
  pricing, process, gallery (filters + before/after slider), reviews + testimonial,
  FAQ accordion, final CTA, interactive footer, estimate drawer markup.
- `styles.css` — editorial minimal system: paper `#F7F6F2`, navy `#0A1633` accent,
  Signal Yellow `#FFC800`, Bricolage Grotesque display, Google Sans Flex / Inter body.
- `app.js` — mega menus, carousel, gallery filter, before/after drag, testimonial
  cycling, FAQ accordion, Raleigh live clock, reveal-on-scroll, estimate drawer logic.

## Estimate drawer

Right slide-in overlay opened by every CTA; pricing/gallery buttons pre-select the
fence type. Four steps (Your fence → Your property → How we reach you → Booking
summary with Edit), then a personalised success receipt. Help text under fields,
visible Done / In progress / Pending status, inline validation, optional yard-photo
upload with preview, answers preserved on close/back, Esc/backdrop/X to close,
mobile full-screen.

**Demo only:** submit is simulated in the browser. Nothing is sent or stored.

## Backend TODO (before real client launch)

- [ ] Form endpoint that delivers a real lead: instant structured owner alert
      (with photo) + instant homeowner acknowledgement email.
- [ ] Spam protection (honeypot / rate limit) and server-side validation.
- [ ] Swap list: replace sample prices, reviews, stats (240+ / 4.9 / 2 days),
      phone `(919) 555-0142`, email, avatar and gallery photos with the client's
      real facts and project photos.
- [ ] Service-area pages (Raleigh / Cary / Wake Forest templates) for local SEO.
- [ ] Analytics + conversion events (drawer open, step complete, submit).
- [ ] Phase 2 (after a pilot pays): instant aerial budgeting estimate.

## Deploy

Any static host works (Vercel, Netlify, GitHub Pages). No environment variables.
