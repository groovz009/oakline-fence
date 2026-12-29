/* OakLine estimate lead -> HubSpot Forms API (free CRM).
   Env: HUBSPOT_PORTAL_ID, HUBSPOT_FORM_GUID (see HUBSPOT-SETUP.md).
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

/* Best-effort in-memory rate limit (per warm instance): 5 leads / 10 min / IP. */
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
  if (lead.pageUri && !/^https?:\/\//.test(lead.pageUri)) lead.pageUri = "";
  return { lead, errors };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed." });

  let body = req.body;
  if (typeof body === "string") {
    if (body.length > 20000) return res.status(413).json({ ok: false, error: "Payload too large." });
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: "Invalid JSON." }); }
  }
  if (!body || typeof body !== "object") return res.status(400).json({ ok: false, error: "Invalid payload." });

  /* Honeypot: real users never see/fill this field. */
  if (clean(body.company_website, 200)) return res.status(422).json({ ok: false, error: "Submission rejected." });
  /* Too-fast submit sanity (form opened timestamp from frontend). */
  const startedAt = Number(body.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2500) {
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
  const message = [
    "OakLine free estimate request",
    "Project: " + lead.project,
    "Fence type: " + lead.material,
    "Property: " + lead.property,
    "Address & ZIP: " + lead.address,
    "Approximate length: " + (lead.length || "Not specified"),
    "Timeline: " + (lead.timing || "Not specified"),
    "Preferred contact: " + lead.contact,
    "Photo filename (not uploaded): " + (lead.photoName || "No photo selected"),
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
    return res.status(200).json({ ok: true, configured: true });
  } catch (err) {
    console.error("HubSpot submit error", err);
    return res.status(502).json({ ok: false, configured: true, error: "CRM submission failed. Please retry." });
  }
};
