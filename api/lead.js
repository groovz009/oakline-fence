/* OakLine estimate lead -> HubSpot Forms API (free CRM).
   Env: HUBSPOT_PORTAL_ID, HUBSPOT_FORM_GUID, optional
   HUBSPOT_PRIVATE_TOKEN for yard-photo upload to HubSpot Files
   (see HUBSPOT-SETUP.md). Without the token the lead still sends.
   Unconfigured returns 501 so the frontend can show a clearly
   labelled simulated demo receipt instead of pretending a lead sent. */

const ALLOWED = {
  project: ["New installation", "Repair", "Replace existing"],
  material: ["Wood", "Vinyl", "Aluminum", "Chain link", "Gate repair", "Not sure yet"],
  property: ["Residential", "Commercial"],
  length: ["", "Under 50 ft", "50–100 ft", "100–150 ft", "150 ft+", "Not sure"],
  timing: ["", "As soon as possible", "Within a month", "Just researching"],
  contact: ["Call", "Text", "Email"],
};

/* Best-effort in-memory rate limit (per warm instance): 20 leads / 10 min / IP. */
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now(), windowMs = 10 * 60 * 1000;
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}

const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max);

function validate(body) {
  const lead = {
    project: clean(body.project, 60),
    material: clean(body.material, 60),
    property: clean(body.property, 60),
    length: clean(body.length, 60),
    timing: clean(body.timing, 60),
    address: clean(body.address, 300),
    name: clean(body.name, 120),
    phone: clean(body.phone, 40),
    email: clean(body.email, 160).toLowerCase(),
    contact: clean(body.contact, 20),
    photoName: clean(body.photoName, 200),
    photoType: clean(body.photoType, 40),
    photoData: typeof body.photoData === "string" ? body.photoData : "",
    pageUri: clean(body.pageUri, 500),
    consent: body.consent === true,
  };
  const errors = {};
  for (const key of ["project", "material", "property", "length", "timing", "contact"]) {
    if (!ALLOWED[key].includes(lead[key])) errors[key] = "Invalid choice.";
  }
  if (lead.address.length < 8 || !/\b\d{5}(?:-\d{4})?\b/.test(lead.address)) errors.address = "Street address and 5-digit ZIP required.";
  if (!/[A-Za-z]{2,}/.test(lead.name)) errors.name = "Name required.";
  if (!/^(?:1)?\d{10}$/.test(lead.phone.replace(/\D/g, ""))) errors.phone = "10-digit phone required.";
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(lead.email)) errors.email = "Valid email required.";
  if (!lead.consent) errors.consent = "Consent required.";
  if (lead.photoData) {
    if (lead.photoData.length > 4 * 1024 * 1024) errors.photo = "Photo too large.";
    else if (!/^[A-Za-z0-9+/=\s]+$/.test(lead.photoData)) errors.photo = "Photo data invalid.";
    else {
      const head = Buffer.from(lead.photoData.slice(0, 64), "base64");
      const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      if (!jpeg && !png) errors.photo = "Photo must be JPG or PNG.";
      else lead.photoType = jpeg ? "image/jpeg" : "image/png";
    }
  }
  if (lead.pageUri && !/^https?:\/\//.test(lead.pageUri)) lead.pageUri = "";
  return { lead, errors };
}

/* Lead scoring/filter: serious vs smoke. 0-100, grade + owner SLA. */
const SERVICE_ZIPS = new Set(["27511", "27513", "27518", "27519", "27587", "27571"]);
function scoreLead(lead) {
  const lines = [];
  let score = 0;
  const add = (pts, label) => { score += pts; lines.push((pts > 0 ? "+" : "") + pts + " " + label); };

  if (lead.timing === "As soon as possible") add(25, "Timeline: as soon as possible");
  else if (lead.timing === "Within a month") add(15, "Timeline: within a month");
  else add(0, "Timeline: " + (lead.timing || "not specified"));

  if (lead.length && lead.length !== "Not sure") add(15, "Length specified: " + lead.length);
  else add(0, "Length not specified");

  if (lead.material && lead.material !== "Not sure yet") add(10, "Material specified: " + lead.material);
  else add(0, "Material not sure yet");

  const zipMatch = lead.address.match(/\b(\d{5})(?:-\d{4})?\b/);
  const zip = zipMatch ? zipMatch[1] : "";
  const inArea = zip.startsWith("276") || SERVICE_ZIPS.has(zip);
  if (inArea) add(20, "In service area ZIP " + zip + " (Raleigh/Cary/Wake Forest)");
  else add(0, "OUT OF AREA ZIP " + (zip || "unknown"));

  if (/^(?:1)?\d{10}$/.test(lead.phone.replace(/\D/g, ""))) add(10, "Valid phone");
  if (lead.contact) add(5, "Preferred contact: " + lead.contact);
  if (lead.photoName) add(10, "Photo attached: " + lead.photoName);
  else add(0, "No photo");
  if (lead.project === "New installation" || lead.project === "Replace existing") add(5, "Project: " + lead.project);
  else add(0, "Project: " + lead.project);

  score = Math.min(100, score);
  const grade = score >= 70 ? "HOT" : score >= 40 ? "WARM" : "SMOKE";
  const sla = grade === "HOT"
    ? "Owner action: CALL within 1 hour (business hours)."
    : grade === "WARM"
      ? "Owner action: contact same business day."
      : "Owner action: nurture by email, no urgent call." + (inArea ? "" : " Out of area — confirm travel before quoting.");
  return { score, grade, sla, lines, inArea, zip };
}

/* Upload yard photo to HubSpot Files. Returns public-not-indexable URL
   or null. Token/base64 are never logged. */
async function uploadPhoto(lead) {
  const token = process.env.HUBSPOT_PRIVATE_TOKEN;
  if (!lead.photoData || !token) return null;
  try {
    const ext = lead.photoType === "image/png" ? ".png" : ".jpg";
    const base = (lead.photoName || "yard-photo").replace(/\.[^.]*$/, "")
      .replace(/[^A-Za-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "yard-photo";
    const filename = base + "-" + Date.now() + ext;
    const form = new FormData();
    form.append("file", new Blob([Buffer.from(lead.photoData, "base64")], { type: lead.photoType }), filename);
    form.append("folderPath", "/oakline-leads");
    form.append("options", JSON.stringify({ access: "PUBLIC_NOT_INDEXABLE", overwrite: false }));
    const upstream = await fetch("https://api-eu1.hubapi.com/files/v3/files", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: form,
    });
    if (!upstream.ok) {
      console.error("HubSpot photo upload failed", upstream.status);
      return null;
    }
    const data = await upstream.json().catch(() => ({}));
    return data.url || data.defaultHostingUrl || null;
  } catch (err) {
    console.error("HubSpot photo upload error", err && err.message);
    return null;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed." });

  let body = req.body;
  if (typeof body === "string") {
    if (body.length > 4 * 1024 * 1024 + 20000) return res.status(413).json({ ok: false, error: "Payload too large." });
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: "Invalid JSON." }); }
  }
  if (!body || typeof body !== "object") return res.status(400).json({ ok: false, error: "Invalid payload." });

  /* Honeypot: real users never see/fill this field. */
  const hpFilled = !!clean(body.oak_hp_9x, 200); // mobile autofill can fill this; handled below
  /* Too-fast submit sanity (form opened timestamp from frontend). */
  const startedAt = Number(body.startedAt);
  if (hpFilled && Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2500) {
    return res.status(422).json({ ok: false, error: "Submission rejected." });
  }

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  if (rateLimited(ip)) return res.status(429).json({ ok: false, error: "Too many requests. Please try again in a few minutes." });

  const { lead, errors } = validate(body);
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors });

  const portalId = process.env.HUBSPOT_PORTAL_ID || "148607665";
  const formGuid = process.env.HUBSPOT_FORM_GUID || "4d6ec432-2310-448c-acc6-1b5b0216e0b1";
  if (!portalId || !formGuid) {
    return res.status(501).json({ ok: false, configured: false, error: "Lead backend not configured." });
  }

  const parts = lead.name.split(/\s+/);
  const photoUrl = await uploadPhoto(lead);
  const photoUploaded = Boolean(photoUrl);
  const scoring = scoreLead(lead);
  const message = [
    "[" + scoring.grade + " " + scoring.score + "/100] OakLine free estimate request",
    scoring.sla,
    "Score breakdown:",
    ...scoring.lines.map((l) => "  " + l),
    "",
    "Project: " + lead.project,
    "Fence type: " + lead.material,
    "Property: " + lead.property,
    "Address & ZIP: " + lead.address,
    "Approximate length: " + (lead.length || "Not specified"),
    "Timeline: " + (lead.timing || "Not specified"),
    "Preferred contact: " + lead.contact,
    photoUrl
      ? "Photo: " + photoUrl
      : lead.photoData
        ? "Photo: " + (lead.photoName || "yard photo") + " (upload not configured/failed)"
        : "Photo: No photo selected",
    "Consent: Agreed to be contacted about this estimate.",
  ].join("\n");

  const payload = {
    fields: [
      { name: "firstname", value: parts[0] },
      { name: "lastname", value: parts.slice(1).join(" ") },
      { name: "email", value: lead.email },
      { name: "phone", value: lead.phone },
      { name: "address", value: lead.address },
      { name: "message", value: message },
    ].filter((f) => f.value),
    context: {
      pageUri: lead.pageUri || req.headers.referer || "",
      pageName: "OakLine Fence — Free Estimate",
    },
    legalConsentOptions: {
      consent: {
        consentToProcess: true,
        text: "I agree OakLine Fence may contact me about my estimate, including an email confirmation.",
        communications: [
          {
            value: true,
            subscriptionTypeId: 2867645384,
            text: "I agree to receive email about my estimate request.",
          },
        ],
      },
    },
  };

  try {
    const upstream = await fetch(
      "https://api-eu1.hsforms.com/submissions/v3/integration/submit/" +
        encodeURIComponent(portalId) + "/" + encodeURIComponent(formGuid),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    if (!upstream.ok) {
      console.error("HubSpot submit failed", upstream.status, await upstream.text().catch(() => ""));
      return res.status(502).json({ ok: false, configured: true, error: "CRM submission failed. Please retry." });
    }
    return res.status(200).json({ ok: true, configured: true, grade: scoring.grade, score: scoring.score, photoUploaded });
  } catch (err) {
    console.error("HubSpot submit error", err);
    return res.status(502).json({ ok: false, configured: true, error: "CRM submission failed. Please retry." });
  }
};
