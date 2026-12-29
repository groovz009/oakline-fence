# HubSpot Free CRM — OakLine Lead Setup

Goal: every estimate-form submission creates a real contact/lead in HubSpot
(free CRM), so OakLine can work it through a pipeline:
**New → Contacted → Quoted → Won / Lost**.

The site already posts to `POST /api/lead` (Vercel serverless function in
`api/lead.js`), which validates the lead, blocks spam (honeypot + rate
limit), and forwards it to the HubSpot Forms API. Until the two env vars
below are set, the API returns `501 {configured:false}` and the site shows
a clearly labelled **simulated demo receipt — nothing is sent**.

## 1. Create the free HubSpot account

1. Go to hubspot.com → **Get started free** (Free CRM, no card needed).
2. Create the account with the business email that should own the leads.
3. Skip the onboarding imports; you only need Contacts + Forms.

## 2. Create the form HubSpot will receive

HubSpot's Forms API only accepts fields that exist on a real HubSpot form,
so create one (it never needs to be shown on the site):

1. HubSpot → **Marketing → Forms → Create form → Embedded form → Next**.
2. Name it **OakLine Free Estimate**.
3. Add exactly these fields (internal names matter — they are what the API
   sends):
   - `firstname` (First name)
   - `lastname` (Last name)
   - `email` (Email)
   - `phone` (Phone number)
   - `address` (Street address)
   - `message` (multi-line text; if your portal calls it something else,
     create a multi-line contact property named `message`)
4. In form **Settings/Options**, turn on email notifications to the owner
   so every new lead pings the inbox instantly.
5. **Publish** the form.

The structured estimate details (project, fence type, property, length,
timeline, preferred contact, photo filename) arrive inside `message`, so
nothing is lost even on the free plan.

**Photo note:** the site records the photo *filename only* — the photo
itself is not uploaded. Do not promise homeowners otherwise. Real photo
upload is a later step (storage + link in the CRM note).

## 3. Get the Portal ID and Form GUID

1. Open the published form → **Embed** / share code. The embed snippet
   contains both values, e.g.
   `portalId: "12345678"`, `formId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"`.
2. `portalId` = `HUBSPOT_PORTAL_ID`; `formId` = `HUBSPOT_FORM_GUID`.
   (Portal ID also appears in HubSpot Settings → Account.)

These are identifiers, not passwords — but still keep them in env vars,
not in the repo.

## 4. Set Vercel environment variables

1. Vercel → project **oakline-fence** → **Settings → Environment Variables**.
2. Add for **Production** (and Preview if you want test leads from previews):
   - `HUBSPOT_PORTAL_ID` = your portal ID
   - `HUBSPOT_FORM_GUID` = your form GUID
3. Redeploy (Deployments → ⋯ → Redeploy) so the function picks them up.

## 5. Set up the CRM pipeline

Free CRM gives Contacts + Deals. Use a deal pipeline so every estimate has
a status:

1. HubSpot → **CRM → Deals → pipeline settings** (or use the default
   pipeline and rename stages).
2. Stages, in order: **New → Contacted → Quoted → Won → Lost**
   (Won/Lost as closed stages).
3. Working rule: new form submission = contact created; create/attach a
   deal in **New**, move it as you call, quote, and close. Nothing sits in
   New longer than 1 business day — that is the promise the site makes.
4. Optional free automation: a workflow/form notification email on new
   submission (step 2.4) is the instant owner alert. A homeowner
   acknowledgement email can be added in the form's follow-up email
   settings.

## 6. Test a real lead end-to-end

1. Open the live site, complete the estimate form with test details
   (your own name/email/phone, a Raleigh address + ZIP), submit.
2. Expect the real receipt: “Thanks, {name} — request received.”
   If you see “Demo only — request not sent”, the env vars are missing or
   the redeploy has not happened.
3. In HubSpot → **CRM → Contacts**, confirm the test contact exists with
   phone, address, and the full estimate summary in `message`.
4. Create its deal in **New**, then delete/archive the test records.
5. Also test a failure: submit with the env vars removed in Preview and
   confirm the demo receipt is clearly labelled, and that a bad submission
   shows a retry message instead of a receipt.

## Troubleshooting

- **501 / demo receipt:** env vars missing in that environment, or no
  redeploy after adding them.
- **502 CRM submission failed:** usually a field mismatch — a field the API
  sends (`firstname`, `lastname`, `email`, `phone`, `address`, `message`)
  does not exist on the published form, or the form is unpublished. Check
  Vercel function logs for the HubSpot status.
- **429:** rate limit (5 leads / 10 minutes per IP) — wait and retry.
- **Local dev:** `python3 -m http.server` does not run `/api/lead`; use
  `vercel dev` with the env vars in `.env.local` to test the real flow.
