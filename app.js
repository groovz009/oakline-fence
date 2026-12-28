"use strict";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ---------- Mega menus: hover intent + click ----------
   Purpose: state indication. Dropdown tier 200ms ease-out (CSS).
   Hover intent stops accidental opens; once one menu is open,
   neighbours switch instantly (tooltip recipe principle). */
const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
function setMenu(btn, menu, open) {
  menu.classList.toggle("is-open", open);
  btn.setAttribute("aria-expanded", String(open));
}
$$("[data-menu-btn]").forEach((btn) => {
  const menu = $("#menu-" + btn.dataset.menuBtn);
  const item = btn.closest(".has-menu");
  let openTimer = null, closeTimer = null;
  const anyOpen = () => $$(".mega.is-open").length > 0;
  btn.addEventListener("click", () => {
    const open = !menu.classList.contains("is-open");
    $$(".mega").forEach((m) => m.classList.remove("is-open"));
    $$("[data-menu-btn]").forEach((b) => b.setAttribute("aria-expanded", "false"));
    if (open) setMenu(btn, menu, true);
  });
  item.addEventListener("mouseenter", () => {
    if (!fineHover.matches) return;
    clearTimeout(closeTimer);
    if (anyOpen()) { /* switch instantly, no re-delay */
      $$(".mega").forEach((m) => m.classList.remove("is-open"));
      $$("[data-menu-btn]").forEach((b) => b.setAttribute("aria-expanded", "false"));
      setMenu(btn, menu, true);
    } else {
      openTimer = setTimeout(() => setMenu(btn, menu, true), 120);
    }
  });
  item.addEventListener("mouseleave", () => {
    clearTimeout(openTimer);
    closeTimer = setTimeout(() => setMenu(btn, menu, false), 250);
  });
  item.addEventListener("focusin", () => { clearTimeout(closeTimer); });
  item.addEventListener("focusout", (e) => {
    if (!item.contains(e.relatedTarget)) setMenu(btn, menu, false);
  });
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".has-menu")) {
    $$(".mega").forEach((m) => m.classList.remove("is-open"));
    $$("[data-menu-btn]").forEach((b) => b.setAttribute("aria-expanded", "false"));
  }
});
$$(".mega a").forEach((a) => a.addEventListener("click", () => {
  $$(".mega").forEach((m) => m.classList.remove("is-open"));
  if (a.dataset.material) preselectMaterial(a.dataset.material);
}));

/* ---------- Mobile menu ---------- */
const burger = $("#burger"), mobileMenu = $("#mobileMenu");
function closeMobileMenu() {
  mobileMenu.hidden = true;
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-label", "Open menu");
}
burger.addEventListener("click", () => {
  const open = mobileMenu.hidden;
  mobileMenu.hidden = !open;
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
$$("#mobileMenu a, #mobileMenu button").forEach((a) => a.addEventListener("click", closeMobileMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !mobileMenu.hidden) { closeMobileMenu(); burger.focus(); }
});
window.matchMedia("(min-width: 861px)").addEventListener("change", (e) => {
  if (e.matches) closeMobileMenu(); /* overlay never survives into desktop */
});

/* ---------- Hero video: reduced motion holds the poster ---------- */
const heroVideo = $(".hero-img");
if (heroVideo && reduceMotion.matches) { heroVideo.removeAttribute("autoplay"); heroVideo.pause(); }

/* ---------- Carousels ---------- */
$$("[data-scroll]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const track = document.getElementById(btn.dataset.scroll);
    track.scrollBy({ left: Number(btn.dataset.dir) * 584, behavior: reduceMotion.matches ? "auto" : "smooth" });
  });
});

/* ---------- Gallery filter ---------- */
$$(".filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
    const f = btn.dataset.filter;
    $$(".tile").forEach((t) => {
      const show = f === "all" || t.dataset.type === f;
      if (show) {
        t.classList.remove("is-hidden");
        requestAnimationFrame(() => { t.style.opacity = ""; t.style.transform = ""; });
      } else if (!t.classList.contains("is-hidden")) {
        t.style.opacity = "0"; t.style.transform = "scale(0.98)";
        setTimeout(() => { if (t.style.opacity === "0") t.classList.add("is-hidden"); },
          reduceMotion.matches ? 0 : 200);
      }
    });
  });
});

/* ---------- Before / after slider ---------- */
const ba = $("#beforeAfter");
if (ba) {
  const range = $(".ba-range", ba), wrap = $(".ba-after-wrap", ba),
        handle = $(".ba-handle", ba), divider = $(".ba-divider", ba);
  /* Comparison-slider recipe: clip the top image, track pointer 1:1, no transition */
  const sync = () => {
    const v = Number(range.value);
    wrap.style.clipPath = "inset(0 " + (100 - v) + "% 0 0)";
    handle.style.left = v + "%";
    if (divider) divider.style.left = v + "%";
  };
  range.addEventListener("input", sync);
  sync();
}

/* ---------- Testimonial stories ---------- */
const stories = [
  { quote: "“Measured Tuesday. Quoted in writing. Fence up by <span class=\"hl-gold\">Friday.</span>”",
    body: "No chasing, no surprises — the estimate form already had our yard photo, so the visit was quick and the price matched the final bill.",
    name: "Sarah M.", meta: "Raleigh, NC — vinyl privacy",
    img: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80" },
  { quote: "“They already knew my yard <span class=\"hl-gold\">before the visit.</span>”",
    body: "The photo upload sold it. The crew arrived knowing the fence line, and the written quote matched the final bill to the dollar.",
    name: "James T.", meta: "Cary, NC — wood privacy",
    img: "assets/hero-cedar.jpg" },
  { quote: "“Gate fixed in <span class=\"hl-gold\">one visit.</span> Clear price first.”",
    body: "Clear price before work started, cleaned up after. Rare these days — I have already sent two neighbours their way.",
    name: "Priya K.", meta: "Wake Forest, NC — gate repair",
    img: "https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?w=1200&auto=format&fit=crop&q=80" }
];
let storyIdx = 0, storyTimer = null;
function showStory(i) {
  const next = (i + stories.length) % stories.length;
  const apply = () => {
    storyIdx = next;
    const s = stories[storyIdx];
    $("#storyQuote").innerHTML = s.quote;
    $("#storyBody").textContent = s.body;
    $("#storyName").textContent = s.name;
    $("#storyMeta").textContent = s.meta;
    $("#storyImg").src = s.img;
    $("#storyCount").textContent = (storyIdx + 1) + " of " + stories.length + " homeowner stories";
  };
  const box = $(".testimonial");
  clearTimeout(storyTimer); /* interruptible: rapid clicks retarget, never stack */
  if (reduceMotion.matches) { apply(); return; }
  box.classList.add("is-swapping");
  storyTimer = setTimeout(() => {
    apply();
    requestAnimationFrame(() => box.classList.remove("is-swapping"));
  }, 200);
}
$("#storyPrev").addEventListener("click", () => showStory(storyIdx - 1));
$("#storyNext").addEventListener("click", () => showStory(storyIdx + 1));

/* ---------- FAQ accordion ---------- */
$$(".acc-item").forEach((item) => {
  const btn = $(".acc-btn", item);
  btn.addEventListener("click", () => {
    const willOpen = !item.classList.contains("is-open");
    $$(".acc-item").forEach((other) => {
      other.classList.remove("is-open");
      $(".acc-btn", other).setAttribute("aria-expanded", "false");
    });
    if (willOpen) {
      item.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    }
  });
});

/* ---------- Footer clock / year / back to top ---------- */
$("#year").textContent = new Date().getFullYear();
function tickClock() {
  $("#raleighClock").textContent = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).format(new Date()) + " ET";
}
tickClock(); setInterval(tickClock, 1000);
$("#backTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" }));

/* ---------- Reveal on scroll ---------- */
/* Reveal gate: marketing explanation only, once, subtle.
   Functional/reading sections (pricing, FAQ, reviews) appear instantly —
   data the user acts on does not move for style. */
if (!reduceMotion.matches) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -80px 0px" });
  $$(".pain-copy, .process-left, .final-copy").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
}

/* ================= Estimate drawer ================= */
const drawer = $("#drawer"), backdrop = $("#drawerBackdrop");
const state = { project: "", material: "", property: "", length: "", timing: "",
                address: "", name: "", phone: "", email: "", contact: "", photoName: "" };
let step = 1, lastFocus = null;
const stepTitles = { 1: "Your fence", 2: "Your property", 3: "How we reach you", 4: "Booking summary", 5: "Request received" };

function preselectMaterial(material) {
  state.material = material;
  $$('[data-group="material"] .chip').forEach((c) => {
    c.classList.toggle("is-selected", c.dataset.value === material);
    c.setAttribute("aria-pressed", String(c.dataset.value === material));
  });
}
$$("[data-material]").forEach((el) => {
  el.addEventListener("click", () => preselectMaterial(el.dataset.material));
});

function openDrawer() {
  lastFocus = document.activeElement;
  backdrop.hidden = false;
  requestAnimationFrame(() => { drawer.classList.remove("is-closing"); backdrop.classList.add("is-open"); drawer.classList.add("is-open"); });
  drawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
  closeMobileMenu();
  const first = $(".form-step.is-active .chip, .form-step.is-active input", drawer) || $("#drawerClose");
  setTimeout(() => first.focus(), reduceMotion.matches ? 60 : 420);
}
function closeDrawer() {
  backdrop.classList.remove("is-open");
  drawer.classList.add("is-closing"); /* exit same path, faster: 350ms */
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
  setTimeout(() => { backdrop.hidden = true; drawer.classList.remove("is-closing"); },
    reduceMotion.matches ? 180 : 360);
  if (lastFocus) lastFocus.focus();
}
$$("[data-open-drawer]").forEach((b) => b.addEventListener("click", openDrawer));
$("#drawerClose").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);
document.addEventListener("keydown", (e) => {
  if (!drawer.classList.contains("is-open")) return;
  if (e.key === "Escape") closeDrawer();
  if (e.key === "Tab") { /* focus trap-ish */
    const focusables = $$("button:not([hidden]), input:not([hidden]), [href]", drawer)
      .filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* Chips */
$$(".chips").forEach((group) => {
  $$(".chip", group).forEach((chip) => {
    chip.addEventListener("click", () => {
      $$(".chip", group).forEach((c) => { c.classList.toggle("is-selected", c === chip); c.setAttribute("aria-pressed", String(c === chip)); });
      state[group.dataset.group] = chip.dataset.value;
      hideError(group.dataset.group);
    });
  });
});

/* Photo upload */
const photoInput = $("#photo"), preview = $("#photoPreview"),
      dropText = $("#dropzoneText"), photoRemove = $("#photoRemove");
photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  hideError("photo");
  if (!file) return;
  if (!/^image\/(jpeg|png)$/.test(file.type)) return showError("photo", "Please choose a JPG or PNG photo.");
  if (file.size > 10 * 1024 * 1024) return showError("photo", "That photo is over 10 MB — please choose a smaller one.");
  state.photoName = file.name;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  dropText.textContent = "Photo attached: " + file.name;
  photoRemove.hidden = false;
});
photoRemove.addEventListener("click", () => {
  photoInput.value = ""; state.photoName = "";
  preview.hidden = true; preview.removeAttribute("src");
  dropText.textContent = "Add a photo — JPG or PNG, up to 10 MB";
  photoRemove.hidden = true;
});

/* Validation */
function showError(key, msg) {
  const el = document.querySelector('[data-error="' + key + '"]');
  if (el) { el.textContent = msg; el.hidden = false; }
  return false;
}
function hideError(key) {
  const el = document.querySelector('[data-error="' + key + '"]');
  if (el) el.hidden = true;
}
function validateStep(n) {
  let ok = true;
  if (n === 1) {
    if (!state.project) ok = showError("project", "Choose what you need so we bring the right crew.");
    if (!state.material) ok = showError("material", "Pick a fence type — “Not sure yet” is fine.");
    if (!state.property) ok = showError("property", "Tell us if this is a home or a commercial property.");
  }
  if (n === 2) {
    state.address = $("#address").value.trim();
    if (state.address.length < 8 || !/\d{5}/.test(state.address))
      ok = showError("address", "Add your street address and 5-digit ZIP so we can measure and check permits.");
    else hideError("address");
  }
  if (n === 3) {
    state.name = $("#name").value.trim();
    state.phone = $("#phone").value.trim();
    state.email = $("#email").value.trim();
    if (state.name.length < 2) ok = showError("name", "Add your name so we know who to ask for."); else hideError("name");
    if (state.phone.replace(/\D/g, "").length < 10) ok = showError("phone", "Add a 10-digit phone number."); else hideError("phone");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) ok = showError("email", "Add a valid email for your written quote."); else hideError("email");
    if (!state.contact) ok = showError("contact", "Pick how we should reply.");
    if (!$("#consent").checked) ok = showError("consent", "Please agree so we may contact you about this estimate.");
    else hideError("consent");
  }
  return ok;
}

/* Summary */
function summaryHTML(editable) {
  const rows = (pairs) => pairs.map(([k, v]) =>
    "<div><dt>" + k + "</dt><dd>" + (v || "—") + "</dd></div>").join("");
  const block = (title, stepNo, pairs) =>
    '<div class="summary-block"><header><h3>' + title + "</h3>" +
    (editable ? '<button type="button" class="edit-btn" data-edit="' + stepNo + '">Edit</button>' : "") +
    "</header><dl>" + rows(pairs) + "</dl></div>";
  return block("Your fence", 1, [["Project", state.project], ["Fence type", state.material], ["Property", state.property]]) +
    block("Your property", 2, [["Address", state.address], ["Length", state.length || "Not specified"],
      ["Timeline", state.timing || "Not specified"], ["Photo", state.photoName ? "Photo attached" : "No photo"]]) +
    block("How we reach you", 3, [["Name", state.name], ["Phone", state.phone], ["Email", state.email],
      ["Preferred contact", state.contact]]);
}
function bindEditButtons() {
  $$("[data-edit]", drawer).forEach((b) =>
    b.addEventListener("click", () => goToStep(Number(b.dataset.edit), true)));
}

/* Step navigation */
function goToStep(n, moveFocus) {
  const dir = n > step ? "enter-fwd" : n < step ? "enter-back" : "";
  step = n;
  $$(".form-step").forEach((s) => {
    const active = Number(s.dataset.step) === n;
    s.classList.toggle("is-active", active);
    s.hidden = !active;
    if (active && dir && !reduceMotion.matches) {
      s.classList.add(dir);
      requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove(dir)));
    }
  });
  $("#drawerTitle").textContent = stepTitles[n];
  $$("#stepStatus li").forEach((li) => {
    const s = Number(li.dataset.step);
    const done = n === 5 || s < n, current = s === n;
    li.classList.toggle("is-done", done);
    li.classList.toggle("is-current", current);
    if (current) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    const label = li.childNodes[0].textContent;
    li.innerHTML = (done && n !== 5
      ? '<button type="button" data-goto="' + s + '">' + label + "</button>"
      : label) + "<em>" + (done ? "Done" : current ? "In progress" : "Pending") + "</em>";
  });
  $$("[data-goto]", drawer).forEach((b) =>
    b.addEventListener("click", () => goToStep(Number(b.dataset.goto), true)));
  /* Back icon lives in header, steps 2-4 only — never step 1, not on receipt */
  $("#backBtn").hidden = n < 2 || n > 4;
  $("#nextBtn").hidden = n === 5;
  $("#nextBtn").innerHTML = n === 4 ? "Request Free Estimate" : 'Continue<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
  if (n === 4) { $("#summary").innerHTML = summaryHTML(true); bindEditButtons(); }
  drawer.scrollTop = 0;
  if (moveFocus) $("#drawerTitle").focus({ preventScroll: true });
}
$("#backBtn").addEventListener("click", () => goToStep(Math.max(1, step - 1), true));
$("#nextBtn").addEventListener("click", () => {
  if (step < 4) {
    if (validateStep(step)) goToStep(step + 1, true);
    return;
  }
  /* Step 4: simulated submit (demo — no backend yet, see README) */
  const btn = $("#nextBtn");
  btn.disabled = true;
  btn.textContent = "Sending…";
  setTimeout(() => {
    btn.disabled = false;
    const first = state.name.split(" ")[0] || "there";
    const how = { Call: "call you", Text: "text you", Email: "email you" }[state.contact] || "contact you";
    $("#successTitle").textContent = "Thanks, " + first + " — request received.";
    $("#successBody").textContent =
      "We will " + how + " within 1 business day to schedule your free on-site estimate for your " +
      state.material.toLowerCase() + " fence. Your written quote follows the visit — no pressure, no hidden fees.";
    $("#successSummary").innerHTML = summaryHTML(false);
    goToStep(5, true);
  }, 1100);
});
goToStep(1);
