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
  menu.setAttribute("aria-hidden", String(!open));
  if ("inert" in menu) menu.inert = !open;
  btn.setAttribute("aria-expanded", String(open));
}
function closeAllMenus() {
  $$(".mega").forEach((m) => { m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true"); if ("inert" in m) m.inert = true; });
  $$("[data-menu-btn]").forEach((b) => b.setAttribute("aria-expanded", "false"));
}
$$(".mega").forEach((m) => { m.setAttribute("aria-hidden", "true"); if ("inert" in m) m.inert = true; });
$$("[data-menu-btn]").forEach((btn) => {
  const menu = $("#menu-" + btn.dataset.menuBtn);
  const item = btn.closest(".has-menu");
  let openTimer = null, closeTimer = null;
  const anyOpen = () => $$(".mega.is-open").length > 0;
  btn.addEventListener("click", () => {
    const open = !menu.classList.contains("is-open");
closeAllMenus();
    if (open) setMenu(btn, menu, true);
  });
  item.addEventListener("mouseenter", () => {
    if (!fineHover.matches) return;
    clearTimeout(closeTimer);
    if (anyOpen()) { /* switch instantly, no re-delay */
closeAllMenus();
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
closeAllMenus();
  }
});
$$(".mega a").forEach((a) => a.addEventListener("click", () => {
  closeAllMenus();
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


/* ---------- Header: transparent over scene, solid on scroll, hide down / return up ---------- */
const siteHeader = $(".site-header");
function syncHeaderHeight(){ document.documentElement.style.setProperty("--header-h", siteHeader.offsetHeight + "px"); }
syncHeaderHeight(); window.addEventListener("resize", syncHeaderHeight);
let lastY = window.scrollY;
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  siteHeader.classList.toggle("is-solid", y > window.innerHeight * 0.72);
  siteHeader.classList.remove("is-hidden");
  lastY = y;
}, { passive: true });

/* ---------- Scrollspy: aria-current on nav section links ---------- */
if ("IntersectionObserver" in window) {
  const spyLinks = $$('.main-nav .nav-link[href^="#"], .mobile-menu a[href^="#"]');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      spyLinks.forEach((a) => {
        if (a.getAttribute("href") === "#" + e.target.id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  ["pricing", "reviews", "faq", "areas", "gallery", "process"].forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
}

/* ---------- Hero video: reduced motion holds the poster ---------- */
const heroVideo = $("video.scene-media");
if (heroVideo && !reduceMotion.matches && fineHover.matches) {
  heroVideo.preload = "auto"; heroVideo.load();
  heroVideo.play().catch(() => { /* poster remains */ });
}

/* ---------- Gallery filter ---------- */
$$(".filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
    const f = btn.dataset.filter;
    const shown = $$(".tile").filter((t) => f === "all" || t.dataset.type === f).length;
    $("#galleryStatus").textContent = "Showing " + shown + (shown === 1 ? " fence" : " fences") + (f === "all" ? "" : " of type " + btn.textContent.trim()) + ".";
    $(".gallery-grid").classList.toggle("is-filtered", f !== "all");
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

/* ---------- Footer year / back to top ---------- */
$("#year").textContent = new Date().getFullYear();
$("#backTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" }));

/* Raleigh local time in footer */
const raleighClock = $("#raleighClock");
if (raleighClock) {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
  const tickClock = () => { raleighClock.textContent = fmt.format(new Date()) + " ET"; };
  tickClock(); setInterval(tickClock, 30000);
}

/* Interactive footer wordmark: pointer-proximity wave (Emil: transform/color
   only, fine pointer, reduced motion gets a still wordmark) */
const wordmark = $(".footer-wordmark");
if (wordmark && !reduceMotion.matches && fineHover.matches) {
  const letters = $$("span", wordmark);
  let wmTicking = false, wmX = 0;
  wordmark.addEventListener("pointermove", (e) => {
    wmX = e.clientX;
    if (wmTicking) return;
    wmTicking = true;
    requestAnimationFrame(() => {
      wmTicking = false;
      letters.forEach((letter) => {
        const r = letter.getBoundingClientRect();
        const dist = Math.abs(wmX - (r.left + r.width / 2));
        const lift = Math.max(0, 1 - dist / 300);
        letter.style.setProperty("--lift", (lift * -26).toFixed(1) + "px");
        letter.classList.toggle("is-lit", lift > 0.5);
      });
    });
  });
  wordmark.addEventListener("pointerleave", () => {
    letters.forEach((letter) => { letter.style.removeProperty("--lift"); letter.classList.remove("is-lit"); });
  });
}

/* Christmas snow over the footer wordmark: solid dots, transform-only.
   Fine pointer + motion OK only; reduced-motion / coarse stay still. */
const footerSnow = $(".footer-snow");
if (footerSnow && !reduceMotion.matches && fineHover.matches) {
  const flakeCount = Math.min(90, Math.max(40, Math.round(window.innerWidth / 18)));
  const frag = document.createDocumentFragment();
  for (let i = 0; i < flakeCount; i++) {
    const flake = document.createElement("i");
    const size = 2 + Math.random() * 4;
    flake.style.left = (Math.random() * 100).toFixed(2) + "%";
    flake.style.width = size.toFixed(1) + "px";
    flake.style.height = size.toFixed(1) + "px";
    flake.style.setProperty("--drift", (Math.random() * 72 - 36).toFixed(0) + "px");
    flake.style.setProperty("--flake-o", (0.35 + Math.random() * 0.55).toFixed(2));
    flake.style.animationDuration = (7 + Math.random() * 7).toFixed(2) + "s";
    flake.style.animationDelay = (-Math.random() * 14).toFixed(2) + "s";
    frag.appendChild(flake);
  }
  footerSnow.appendChild(frag);
}

/* ---------- Reveal on scroll ---------- */
/* Reveal gate: marketing explanation only, once, subtle.
   Functional/reading sections (pricing, FAQ, reviews) appear instantly —
   data the user acts on does not move for style. */
if (!reduceMotion.matches && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: 0.1, rootMargin: "0px 0px -60px 0px" });
  $$(".reveal-target").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  /* Staggered groups: siblings cascade, once */
  [".rail-tile", ".plinth-card", ".area-tile", ".tile", ".review", ".bento-note", ".cat-head", ".editorial-copy", ".editorial-media"].forEach((sel) => {
    $$(sel).forEach((el, i) => {
      el.style.setProperty("--rd", (i % 4) * 80 + "ms");
      el.classList.add("reveal"); io.observe(el);
    });
  });
}

/* ---------- Parallax: subtle, transform only, rAF ----------
   Fine pointer only; reduced motion and touch get still images. */
if (!reduceMotion.matches && fineHover.matches) {
  const pxEls = $$("[data-parallax]");
  let pxTicking = false;
  function updateParallax() {
    pxTicking = false;
    const vh = window.innerHeight;
    pxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      const speed = parseFloat(el.dataset.parallax) || 0.04;
      const offset = (r.top + r.height / 2 - vh / 2) * -speed;
      const clamped = Math.max(-36, Math.min(36, offset));
      el.style.setProperty("--py", clamped.toFixed(1) + "px");
    });
  }
  function queueParallax() {
    if (!pxTicking) { pxTicking = true; requestAnimationFrame(updateParallax); }
  }
  window.addEventListener("scroll", queueParallax, { passive: true });
  window.addEventListener("resize", queueParallax);
  updateParallax();
}

/* ================= Estimate drawer ================= */
const drawer = $("#drawer"), backdrop = $("#drawerBackdrop");
const state = { project: "", material: "", property: "", length: "", timing: "",
                address: "", name: "", phone: "", email: "", contact: "", photoName: "" };
let step = 1, lastFocus = null, editingFromReview = false, sending = false, formStartedAt = Date.now();
const stepTitles = { 1: "Your fence", 2: "Your property", 3: "How we reach you", 4: "Summary", 5: "Request received" };

function preselectMaterial(material) {
  state.material = material; hideError("material");
  $$('[data-group="material"] .chip').forEach((c) => {
    c.classList.toggle("is-selected", c.dataset.value === material);
    c.setAttribute("aria-checked", String(c.dataset.value === material));
  });
  syncChipTabindex($('[data-group="material"]'));
}
$$("[data-material]").forEach((el) => {
  el.addEventListener("click", () => preselectMaterial(el.dataset.material));
});

function openDrawer() {
  if (step === 5) resetForm();
  formStartedAt = Date.now();
  lastFocus = document.activeElement;
  if ("inert" in drawer) drawer.inert = false;
  backdrop.hidden = false;
  requestAnimationFrame(() => { drawer.classList.remove("is-closing"); backdrop.classList.add("is-open"); drawer.classList.add("is-open"); });
  drawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
  closeMobileMenu();
  setTimeout(() => { if (drawer.classList.contains("is-open")) $("#drawerTitle").focus({ preventScroll: true }); },
    reduceMotion.matches ? 60 : 420);
}
function closeDrawer() {
  if (sending) return;
  backdrop.classList.remove("is-open");
  drawer.classList.add("is-closing"); /* exit same path, faster: 350ms */
  drawer.classList.remove("is-open");
  if (lastFocus) lastFocus.focus();
  drawer.setAttribute("aria-hidden", "true");
  if ("inert" in drawer) drawer.inert = true;
  document.body.classList.remove("drawer-open");
  setTimeout(() => { backdrop.hidden = true; drawer.classList.remove("is-closing"); },
    reduceMotion.matches ? 180 : 360);
}
$$("[data-open-drawer]").forEach((b) => b.addEventListener("click", openDrawer));
$("#drawerClose").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);
document.addEventListener("keydown", (e) => {
  if (!drawer.classList.contains("is-open")) return;
  if (e.key === "Escape") closeDrawer();
  if (e.key === "Tab") { /* focus trap-ish */
    const focusables = $$("button:not([hidden]), input:not([hidden]), [href]", drawer)
      .filter((el) => !el.classList.contains("visually-hidden") && el.getClientRects().length);
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* Chips: radiogroup pattern — roving tabindex, arrows/Home/End move + select */
function syncChipTabindex(group) {
  const chips = $$(".chip", group);
  const sel = chips.findIndex((c) => c.classList.contains("is-selected"));
  chips.forEach((c, i) => { c.tabIndex = i === (sel >= 0 ? sel : 0) ? 0 : -1; });
}
$$(".chips").forEach((group) => {
  syncChipTabindex(group);
  group.addEventListener("keydown", (e) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const chips = $$(".chip", group).filter((c) => !c.disabled);
    const i = chips.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? chips.length - 1
      : (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + chips.length) % chips.length;
    chips[next].focus(); chips[next].click();
  });
  $$(".chip", group).forEach((chip) => {
    chip.addEventListener("click", () => {
      const optional = ["length", "timing"].includes(group.dataset.group);
      const deselect = optional && chip.classList.contains("is-selected");
      $$(".chip", group).forEach((c) => { const on = !deselect && c === chip; c.classList.toggle("is-selected", on); c.setAttribute("aria-checked", String(on)); });
      state[group.dataset.group] = deselect ? "" : chip.dataset.value;
      syncChipTabindex(group);
      hideError(group.dataset.group);
    });
  });
});

/* Photo upload */
const photoInput = $("#photo"), preview = $("#photoPreview"),
      dropText = $("#dropzoneText"), photoRemove = $("#photoRemove");
let photoFile = null;
function clearPhoto() {
  photoInput.value = ""; state.photoName = ""; photoFile = null;
  if (preview.dataset.objectUrl) { URL.revokeObjectURL(preview.dataset.objectUrl); delete preview.dataset.objectUrl; }
  preview.hidden = true; preview.removeAttribute("src");
  dropText.textContent = "Add a photo — JPG or PNG, up to 10 MB";
  photoRemove.hidden = true;
}
function handlePhoto(file) {
  hideError("photo");
  if (!file) return;
  if (!/^image\/(jpeg|png)$/.test(file.type)) { clearPhoto(); return showError("photo", "Please choose a JPG or PNG photo."); }
  if (file.size > 10 * 1024 * 1024) { clearPhoto(); return showError("photo", "That photo is over 10 MB — please choose a smaller one."); }
  state.photoName = file.name; photoFile = file;
  if (preview.dataset.objectUrl) URL.revokeObjectURL(preview.dataset.objectUrl);
  preview.dataset.objectUrl = URL.createObjectURL(file);
  preview.src = preview.dataset.objectUrl;
  preview.hidden = false;
  dropText.textContent = "Photo selected: " + file.name;
  photoRemove.hidden = false;
}
photoInput.addEventListener("change", () => handlePhoto(photoInput.files[0]));
photoRemove.addEventListener("click", clearPhoto);
const dropzone = $("#dropzone");
["dragenter", "dragover"].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("is-drag"); }));
["dragleave", "drop"].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove("is-drag"); }));
dropzone.addEventListener("drop", (e) => handlePhoto(e.dataTransfer.files[0]));
/* Resize/compress before sending: max 1600px, JPEG 0.82, base64 payload. */
function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      resolve({
        photoData: dataUrl.split(",")[1] || "",
        photoName: file.name.replace(/\.[^.]+$/, "") + ".jpg",
        photoType: "image/jpeg",
      });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("photo decode failed")); };
    img.src = url;
  });
}

/* Validation */
function showError(key, msg) {
  const el = document.querySelector('[data-error="' + key + '"]');
  if (el) { el.textContent = msg; el.hidden = false; const wrap = el.closest("fieldset,.field") || (key === "consent" ? $("#consent").closest(".consent") : null); if (wrap) wrap.classList.add("has-error"); }
  const input = document.getElementById(key);
  if (input) input.setAttribute("aria-invalid", "true");
  return false;
}
function hideError(key) {
  const el = document.querySelector('[data-error="' + key + '"]');
  if (el) { el.hidden = true; const wrap = el.closest("fieldset,.field") || (key === "consent" ? $("#consent").closest(".consent") : null); if (wrap) wrap.classList.remove("has-error"); }
  const input = document.getElementById(key);
  if (input) input.removeAttribute("aria-invalid");
}
function focusFirstError() {
  const err = $(".form-step.is-active .error:not([hidden])", drawer);
  if (!err) return;
  const key = err.dataset.error;
  const target = document.getElementById(key) || $('[data-group="' + key + '"] .chip[tabindex="0"]', drawer) || $('[data-group="' + key + '"] .chip', drawer);
  if (target) { target.scrollIntoView({ block: "center", behavior: reduceMotion.matches ? "auto" : "smooth" }); setTimeout(() => target.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 250); }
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
    if (state.address.length < 8 || !/\b\d{5}(?:-\d{4})?\b/.test(state.address))
      ok = showError("address", "Add your street address and 5-digit ZIP so we can measure and check permits.");
    else hideError("address");
  }
  if (n === 3) {
    state.name = $("#name").value.trim();
    state.phone = $("#phone").value.trim();
    state.email = $("#email").value.trim();
    if (!/[A-Za-z]{2,}/.test(state.name)) ok = showError("name", "Add your name so we know who to ask for."); else hideError("name");
    if (!/^(?:1)?\d{10}$/.test(state.phone.replace(/\D/g, ""))) ok = showError("phone", "Add a 10-digit phone number."); else hideError("phone");
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(state.email)) ok = showError("email", "Add a valid email for your written quote."); else hideError("email");
    if (!state.contact) ok = showError("contact", "Pick how we should reply.");
    if (!$("#consent").checked) ok = showError("consent", "Please agree so we may contact you about this estimate.");
    else hideError("consent");
  }
  return ok;
}

["address", "name", "phone", "email"].forEach((id) =>
  $("#" + id).addEventListener("input", (e) => { state[id] = e.target.value.trim(); hideError(id); }));
$("#consent").addEventListener("change", (e) => { if (e.target.checked) hideError("consent"); });

/* Summary */
const fmtPhone = (v) => { const d = String(v).replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); return d.length === 10 ? "(" + d.slice(0,3) + ") " + d.slice(3,6) + "-" + d.slice(6) : v; };
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function summaryHTML(editable) {
  const rows = (pairs) => pairs.map(([k, v]) =>
    "<div><dt>" + esc(k) + "</dt><dd>" + esc(v || "—") + "</dd></div>").join("");
  const block = (title, stepNo, pairs) =>
    '<div class="summary-block"><header><h3>' + title + "</h3>" +
    (editable ? '<button type="button" class="edit-btn" data-edit="' + stepNo + '" aria-label="Edit ' + title.toLowerCase() + '">Edit</button>' : "") +
    "</header><dl>" + rows(pairs) + "</dl></div>";
  return block("Your fence", 1, [["Project", state.project], ["Fence type", state.material], ["Property", state.property]]) +
    block("Your property", 2, [["Address", state.address], ["Length", state.length || "Not specified"],
      ["Timeline", state.timing || "Not specified"], ["Photo", state.photoName || "No photo"]]) +
    block("How we reach you", 3, [["Name", state.name], ["Phone", fmtPhone(state.phone)], ["Email", state.email],
      ["Preferred contact", state.contact]]);
}
drawer.addEventListener("click", (e) => {
  const edit = e.target.closest("[data-edit]"), gotoBtn = e.target.closest("[data-goto]");
  if (edit) { editingFromReview = true; goToStep(Number(edit.dataset.edit), true); }
  else if (gotoBtn) goToStep(Number(gotoBtn.dataset.goto), true);
});

function resetForm() {
  $$("input, .chip, #photoRemove", drawer).forEach((el) => { el.disabled = false; });
  Object.keys(state).forEach((k) => state[k] = "");
  $$(".chip", drawer).forEach((c) => { c.classList.remove("is-selected"); c.setAttribute("aria-checked", "false"); });
  $$(".chips", drawer).forEach(syncChipTabindex);
  ["address", "name", "phone", "email"].forEach((id) => $("#" + id).value = "");
  $("#consent").checked = false;
  if ($("#companyWebsite")) $("#companyWebsite").value = "";
  if ($("#submitError")) $("#submitError").hidden = true;
  clearPhoto();
  $$(".error", drawer).forEach((e) => e.hidden = true);
  editingFromReview = false;
  goToStep(1);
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
    const label = li.dataset.label;
    li.innerHTML = (done && n !== 5
      ? '<button type="button" data-goto="' + s + '" aria-label="Go back to step ' + s + ": " + label + ' (done)">' + label + "</button>"
      : label) + "<em>" + (done ? "Done" : current ? "In progress" : "Pending") + "</em>";
  });
  /* Back icon lives in header, steps 2-4 only — never step 1, not on receipt */
  $("#backBtn").hidden = n < 2 || n > 4;
  $("#drawerFoot").hidden = n === 5;
  $("#nextBtn").innerHTML = n === 4 ? "Request Free Estimate" : 'Continue<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
  if (n === 4) { $("#summary").innerHTML = summaryHTML(true); }
  drawer.scrollTop = 0;
  if (moveFocus) $("#drawerTitle").focus({ preventScroll: true });
}
$("#backBtn").addEventListener("click", () => goToStep(Math.max(1, step - 1), true));
$("#estimateForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (sending || step === 5) return;
  if (step < 4) {
    if (!validateStep(step)) { focusFirstError(); return; }
    if (editingFromReview) { editingFromReview = false; goToStep(4, true); }
    else goToStep(step + 1, true);
    return;
  }
  /* Step 4: real submit to /api/lead (HubSpot). 501 = backend not
     configured yet -> clearly labelled simulated demo receipt.
     Any other failure shows a retry message, never a receipt. */
  const btn = $("#nextBtn"), submitError = $("#submitError");
  sending = true; drawer.setAttribute("aria-busy", "true");
  btn.disabled = true; $("#backBtn").disabled = true; $("#drawerClose").disabled = true;
  btn.textContent = "Sending…";
  if (submitError) submitError.hidden = true;
  const finishSending = () => {
    sending = false; drawer.removeAttribute("aria-busy");
    btn.disabled = false; $("#backBtn").disabled = false; $("#drawerClose").disabled = false;
    btn.textContent = "Request Free Estimate";
  };
  const showReceipt = (demo, photoUploaded) => {
    const first = state.name.split(" ")[0] || "there";
    const how = { Call: "call you", Text: "text you", Email: "email you" }[state.contact] || "contact you";
    $("#successTitle").textContent = demo
      ? "Demo only — request not sent."
      : "Thanks, " + first + " — request received.";
    $("#successBody").textContent = demo
      ? "This is a simulated demo receipt. The lead backend is not configured yet, so nothing was sent or stored. Once HubSpot is connected, this step sends your request for real."
      : "We will " + how + " within 1 business day to schedule your free on-site estimate for your " +
        state.material.toLowerCase() + " fence. Your written quote follows the visit — no pressure, no hidden fees.";
    $("#successNote").textContent = demo
      ? "Simulated in your browser — not sent. See HUBSPOT-SETUP.md to connect the real CRM."
      : "Sent to OakLine." + (photoUploaded ? " Your photo was received." : state.photoName ? " We could not attach your photo this time — we will ask for it when we reply." : "");
    $("#successSummary").innerHTML = summaryHTML(false);
    $$("input, .chip, #photoRemove", drawer).forEach((el) => { el.disabled = true; });
    goToStep(5, true);
  };
  (async () => {
    let photo = {};
    if (photoFile) {
      try { photo = await compressPhoto(photoFile); } catch { photo = {}; }
    }
    return fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...state,
        ...photo,
        consent: $("#consent").checked,
        oak_hp_9x: $("#companyWebsite") ? $("#companyWebsite").value : "",
        startedAt: formStartedAt,
        pageUri: window.location.href,
      }),
    });
  })().then(async (res) => {
    finishSending();
    if (res.ok) {
      let data = {};
      try { data = await res.json(); } catch {}
      return showReceipt(false, data.photoUploaded === true);
    }
    if (res.status === 501) return showReceipt(true);
    let msg = "Something went wrong sending your request. Please check your connection and tap Request Free Estimate to retry.";
    try { const data = await res.json(); if (data && data.error) msg = data.error + " Please retry."; } catch {}
    if (submitError) { submitError.textContent = msg; submitError.hidden = false; submitError.scrollIntoView({ block: "center" }); }
  }).catch(() => {
    finishSending();
    if (submitError) {
      submitError.textContent = "We could not reach the server. Please check your connection and tap Request Free Estimate to retry.";
      submitError.hidden = false; submitError.scrollIntoView({ block: "center" });
    }
  });
});
if ("inert" in drawer) drawer.inert = true;
goToStep(1);

/* ---------- Sticky chat: demo assistant ----------
   Keyword answers from site facts only. No live agent is claimed;
   the estimate drawer is the real next step. */
const chatFab = $("#chatFab"), chatPanel = $("#chatPanel"), chatLog = $("#chatLog"),
      chatInput = $("#chatInput");
let chatOpen = false, chatGreeted = false;
const CHAT_ANSWERS = [
  [/price|cost|how much|quote|budget|\$/,
   "Starting figures on this demo: wood privacy from $8,450, vinyl privacy from $12,359, aluminum ornamental from $14,900 and chain link from $4,650. Your written quote follows the free on-site measure — tap Get free estimate and we reply within 1 business day."],
  [/area|where|serve|location|raleigh|cary|wake|town|near/,
   "OakLine serves Raleigh, Cary and Wake Forest, plus nearby communities. Add your address in the estimate form and we will confirm."],
  [/long|time|when|fast|soon|reply|respond|wait|schedule/,
   "Every structured estimate request is answered within 1 business day, by your preferred contact. The on-site measure is free, and your written quote follows the visit."],
  [/estimate|book|visit|measure|start|request|free/,
   "The estimate is free and on site: tell us the fence, your property and how to reach you — about two minutes. Tap Get free estimate below to open the form."],
  [/wood|cedar|vinyl|aluminum|aluminium|chain|material|style/,
   "Four materials on this demo: wood privacy (from $8,450), vinyl privacy (from $12,359, most chosen), aluminum ornamental (from $14,900) and chain link (from $4,650). Not sure? Pick “Not sure yet” in the form."],
  [/gate|photo|picture|yard/,
   "Gates are part of the estimate — mention yours in the form. You can also add a yard photo in step 2 — it helps us quote faster. No photo is no problem, we measure on site."],
  [/phone|call|contact|email|human|person|agent/,
   "This is a demo assistant, not a live agent. The fastest real route is the free estimate form — replies come within 1 business day. Demo phone on this site: (919) 555-0142."],
  [/hi|hello|hey|morning|afternoon/,
   "Hello — ask me about prices, areas or timing, or tap a quick question below."],
];
const CHAT_FALLBACK = "I am a demo assistant, so I only know this site: prices, areas, timing and the free estimate. Try a quick question below, or tap Get free estimate and a reply comes within 1 business day.";
function chatAnswer(text) {
  const t = text.toLowerCase();
  const hit = CHAT_ANSWERS.find(([re]) => re.test(t));
  return hit ? hit[1] : CHAT_FALLBACK;
}
function chatAdd(text, who) {
  const div = document.createElement("div");
  div.className = "chat-msg " + who;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
  return div;
}
function chatAsk(text) {
  chatAdd(text, "user");
  const typing = chatAdd("•••", "bot typing");
  setTimeout(() => {
    typing.remove();
    chatAdd(chatAnswer(text), "bot");
  }, reduceMotion.matches ? 60 : 420);
}
function setChat(open) {
  chatOpen = open;
  chatFab.setAttribute("aria-expanded", String(open));
  chatFab.setAttribute("aria-label", open ? "Close OakLine demo assistant chat" : "Open OakLine demo assistant chat");
  if (open) {
    chatPanel.hidden = false;
    if ("inert" in chatPanel) chatPanel.inert = false;
    requestAnimationFrame(() => chatPanel.classList.add("is-open"));
    if (!chatGreeted) {
      chatGreeted = true;
      chatAdd("Hi, I am the OakLine demo assistant. Ask about prices, areas or timing — or tap Get free estimate when you are ready.", "bot");
    }
    setTimeout(() => chatInput.focus({ preventScroll: true }), reduceMotion.matches ? 30 : 180);
  } else {
    chatPanel.classList.remove("is-open");
    if ("inert" in chatPanel) chatPanel.inert = true;
    setTimeout(() => { if (!chatOpen) chatPanel.hidden = true; }, reduceMotion.matches ? 30 : 240);
    chatFab.focus({ preventScroll: true });
  }
}
if ("inert" in chatPanel) chatPanel.inert = true;
chatFab.addEventListener("click", () => setChat(!chatOpen));
$("#chatClose").addEventListener("click", () => setChat(false));
$$("[data-chat-q]").forEach((b) => b.addEventListener("click", () => {
  $$("[data-chat-q]").forEach((x) => { x.classList.toggle("is-selected", x === b); x.setAttribute("aria-pressed", String(x === b)); });
  const quick = $(".chat-quick"), qlabel = $("#chatQuickLabel");
  [quick, qlabel].forEach((el) => { if (el) { el.classList.add("is-gone"); setTimeout(() => { el.hidden = true; }, 260); } });
  setTimeout(() => $("#chatInput")?.focus(), 280);
  chatAsk(b.textContent.trim());
}));
$("#chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = "";
  chatAsk(text);
});
$("#chatEstimate").addEventListener("click", () => {
  setChat(false);
  openDrawer();
});
chatPanel.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.stopPropagation(); setChat(false); return; }
  if (e.key !== "Tab") return;
  const focusables = $$("button, input", chatPanel).filter((el) => el.getClientRects().length);
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
