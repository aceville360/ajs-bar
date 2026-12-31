/* Julius Atukunda — interactions
   Vanilla JS. No dependencies. All content lives in content.js + menu.json. */
(() => {
  "use strict";

  const CFG = window.JA_CONFIG || {};
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PLACEHOLDER_NUMBER = "256700000000";
  const waDigits = String(CFG.whatsappNumber || "").replace(/\D/g, "");
  const waDirect = Boolean(waDigits) && waDigits !== PLACEHOLDER_NUMBER;
  const QUICK_MESSAGE = "Hello Julius, I'd like a quick quote for an event. Could you help me get started?";
  const EMPTY_CATEGORY_LABELS = {
    signature: "Signature Cocktails",
    infusion: "Local Infusions",
    "zero-proof": "Zero-Proof / Mocktails"
  };
  let toastTimer;
  let menuData = null;
  let currentFilter = "all";

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const waLink = (message) => waDirect
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove("is-visible"), 3200);
  }

  /* ---------- Assets & links from content.js ---------- */
  function applyConfig() {
    if (CFG.logo) {
      $$("[data-logo-mark]").forEach((img) => { if (CFG.logo.mark) img.src = CFG.logo.mark; });
      $$("[data-logo-full]").forEach((img) => {
        if (CFG.logo.full) img.src = CFG.logo.full;
        if (CFG.logo.alt) img.alt = CFG.logo.alt;
      });
    }

    $$("[data-photo-slot]").forEach((img) => {
      const slot = img.dataset.photoSlot;
      const photo = CFG.photoSlots && CFG.photoSlots[slot];
      if (!photo || !photo.src) return;
      img.src = photo.src;
      if (img.alt.trim() && photo.alt) img.alt = photo.alt;
    });

    $$("[data-whatsapp-quick]").forEach((link) => { link.href = waLink(QUICK_MESSAGE); });

    $$("[data-social]").forEach((link) => {
      const name = link.dataset.social;
      const url = CFG.socials && CFG.socials[name];
      const placeholder = $("em", link);
      if (url) {
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.removeAttribute("aria-disabled");
        if (placeholder) placeholder.hidden = true;
      } else {
        link.href = "#";
        link.setAttribute("aria-disabled", "true");
        link.title = `${name.charAt(0).toUpperCase() + name.slice(1)} link coming soon`;
        link.addEventListener("click", (event) => {
          event.preventDefault();
          toast(`${name.charAt(0).toUpperCase() + name.slice(1)} link coming soon.`);
        });
      }
    });

    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ---------- Header, mobile menu, scroll spy ---------- */
  function initNavigation() {
    const header = $("#siteHeader");
    const menu = $("#mobileMenu");
    const toggle = $("#menuToggle");
    const closeButton = $("#menuClose");
    const navLinks = $$(".desktop-nav a[data-nav]");
    const observedSections = $$("main section[id]");
    let frameQueued = false;

    function updateOnScroll() {
      frameQueued = false;
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 22);
      let active = "home";
      observedSections.forEach((section) => {
        if (section.getBoundingClientRect().top <= 150) active = section.id;
      });
      navLinks.forEach((link) => {
        if (link.dataset.nav === active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    }

    const onScroll = () => {
      if (frameQueued) return;
      frameQueued = true;
      window.requestAnimationFrame(updateOnScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    updateOnScroll();

    if (!menu || !toggle) return;
    let closeTimer;

    function finishClose() {
      window.clearTimeout(closeTimer);
      menu.classList.remove("is-open");
      if (menu.open && typeof menu.close === "function") menu.close();
      else menu.removeAttribute("open");
    }

    function closeMenu(immediate = false) {
      if (!menu.open) return;
      window.clearTimeout(closeTimer);
      if (immediate || reduceMotion) {
        finishClose();
        return;
      }
      menu.classList.remove("is-open");
      closeTimer = window.setTimeout(finishClose, 580);
    }

    const openMenu = () => {
      window.clearTimeout(closeTimer);
      if (!menu.open) {
        menu.classList.remove("is-open");
        if (typeof menu.showModal === "function") menu.showModal();
        else menu.setAttribute("open", "");
      }
      document.body.classList.add("menu-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
      // Two frames let the browser paint the off-canvas panel before it slides in.
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => menu.classList.add("is-open")));
    };

    toggle.addEventListener("click", openMenu);
    if (closeButton) closeButton.addEventListener("click", () => closeMenu());
    menu.addEventListener("click", (event) => { if (event.target === menu) closeMenu(); });
    menu.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeMenu();
    });
    menu.addEventListener("close", () => {
      window.clearTimeout(closeTimer);
      menu.classList.remove("is-open");
      document.body.classList.remove("menu-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    });
    $$("[data-mobile-link]", menu).forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        closeMenu(true);
      });
    });
  }

  /* ---------- Scroll reveals ---------- */
  function initReveals() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const elements = $$("[data-reveal]");
    elements.forEach((element) => {
      const siblings = Array.from(element.parentElement ? element.parentElement.children : [])
        .filter((sibling) => sibling.hasAttribute("data-reveal"));
      if (siblings.length > 1) {
        element.style.setProperty("--reveal-delay", `${Math.min(siblings.indexOf(element), 3) * 75}ms`);
      }
      element.classList.add("reveal-pending");
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    elements.forEach((element) => observer.observe(element));
  }

  /* ---------- Setup tabs ---------- */
  function initSetupTabs() {
    const tabs = $$(".setup-tab");
    if (!tabs.length) return;

    function activate(index, moveFocus = false) {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.classList.toggle("is-active", selected);
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      if (moveFocus) tabs[index].focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(index));
      tab.addEventListener("keydown", (event) => {
        let next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        activate(next, true);
      });
    });
  }

  /* ---------- Menu: JSON-driven, filterable ---------- */
  async function initMenu() {
    const grid = $("#menuGrid");
    const filterHost = $("#menuFilters");
    if (!grid) return;

    function createFilterButton(id, label, count) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-btn";
      button.dataset.filter = id;
      button.setAttribute("aria-pressed", String(id === currentFilter));
      if (id === currentFilter) button.classList.add("is-active");
      button.append(document.createTextNode(`${label} `));
      const badge = document.createElement("span");
      badge.className = "filter-count";
      badge.dataset.countFor = id;
      badge.textContent = String(count);
      button.append(badge);
      return button;
    }

    function applyFilter(id, animate = false) {
      currentFilter = id;
      if (filterHost) {
        $$(".filter-btn", filterHost).forEach((button) => {
          const selected = button.dataset.filter === id;
          button.classList.toggle("is-active", selected);
          button.setAttribute("aria-pressed", String(selected));
        });
      }
      const existingEmpty = $(".menu-empty", grid);
      if (existingEmpty) existingEmpty.remove();
      let visible = 0;
      $$(".menu-card", grid).forEach((card) => {
        const show = id === "all" || card.dataset.category === id;
        card.hidden = !show;
        card.classList.remove("is-new");
        if (show) {
          visible += 1;
          if (animate) {
            void card.offsetWidth;
            card.classList.add("is-new");
          }
        }
      });
      if (!visible) {
        const empty = document.createElement("p");
        empty.className = "menu-empty";
        const label = id === "all" ? "drinks" : `drinks in ${menuData.categories.find((c) => c.id === id)?.label || "this category"}`;
        empty.textContent = `No ${label} on the menu yet. Ask Julius for something bespoke.`;
        grid.append(empty);
      }
    }

    function renderMenu(data) {
      if (!data || !Array.isArray(data.items) || !Array.isArray(data.categories)) throw new Error("Invalid menu data");
      menuData = data;
      const categories = data.categories;
      const labels = new Map(categories.map((category) => [category.id, category.label]));
      const counts = { all: data.items.length };
      categories.forEach((category) => { counts[category.id] = 0; });
      data.items.forEach((item) => { counts[item.category] = (counts[item.category] || 0) + 1; });

      grid.replaceChildren();
      if (filterHost) {
        filterHost.replaceChildren();
        filterHost.append(createFilterButton("all", "All drinks", counts.all));
        categories.forEach((category) => filterHost.append(createFilterButton(category.id, category.label, counts[category.id] || 0)));
      }

      data.items.forEach((item, index) => {
        const category = labels.get(item.category) || EMPTY_CATEGORY_LABELS[item.category] || item.category;
        const card = document.createElement("article");
        card.className = "menu-card";
        card.dataset.category = item.category;
        card.setAttribute("aria-label", `${item.name}, ${category}`);

        const photo = document.createElement("figure");
        photo.className = "menu-photo";
        if (item.image) {
          const img = document.createElement("img");
          img.src = item.image;
          img.alt = item.alt || `${item.name} — ${category}`;
          img.loading = "lazy";
          img.decoding = "async";
          img.width = 1000;
          img.height = 1000;
          photo.append(img);
        }
        const number = document.createElement("span");
        number.className = "menu-index";
        number.setAttribute("aria-hidden", "true");
        number.textContent = String(index + 1).padStart(2, "0");
        photo.append(number);

        const categoryLine = document.createElement("p");
        categoryLine.className = "menu-category";
        categoryLine.textContent = category;

        const title = document.createElement("h3");
        title.textContent = item.name;

        const ingredients = document.createElement("p");
        ingredients.className = "menu-ingredients";
        ingredients.textContent = Array.isArray(item.ingredients) ? item.ingredients.join(" · ") : String(item.ingredients || "");

        const note = document.createElement("p");
        note.className = "menu-note";
        note.textContent = item.note || "";

        const body = document.createElement("div");
        body.className = "menu-card-body";
        body.append(categoryLine, title, ingredients);
        if (item.note) body.append(note);
        card.append(photo, body);
        grid.append(card);
      });

      currentFilter = "all";
      if (filterHost) {
        filterHost.addEventListener("click", (event) => {
          const button = event.target.closest(".filter-btn");
          if (button) applyFilter(button.dataset.filter, true);
        });
      }
      applyFilter("all", false);
      grid.setAttribute("aria-busy", "false");
    }

    try {
      const response = await fetch("assets/data/menu.json", { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`Menu request failed: ${response.status}`);
      renderMenu(await response.json());
    } catch (error) {
      grid.setAttribute("aria-busy", "false");
      grid.innerHTML = '<p class="menu-empty">The menu is taking a moment to load. <a class="text-link text-link-dark" href="#quote">Request a quote</a> and we&rsquo;ll share the current menu.</p>';
    }
  }

  /* ---------- Quote flow ---------- */
  function initQuoteFlow() {
    const form = $("#quoteForm");
    const status = $("#formStatus");
    const waButton = $("#waFromForm");
    if (!form || !status) return;

    const fields = {
      fullName: $("#fullName"),
      phone: $("#phone"),
      email: $("#email"),
      eventDate: $("#eventDate"),
      eventType: $("#eventType"),
      guestCount: $("#guestCount"),
      location: $("#location"),
      barStyle: $("#barStyle"),
      notes: $("#notes"),
      website: $("#website")
    };
    const submitButton = $("#quoteSubmit");
    const fieldOrder = ["fullName", "phone", "email", "eventDate", "eventType", "guestCount", "location", "barStyle", "notes"];

    const today = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    const todayISO = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    if (fields.eventDate) fields.eventDate.min = todayISO;

    function errorFor(name) {
      const el = fields[name];
      if (!el) return "";
      const value = el.value.trim();
      switch (name) {
        case "fullName":
          return value.length >= 2 ? "" : "Please tell us your name.";
        case "phone": {
          const digits = value.replace(/\D/g, "");
          const looksAllowed = /^[+\d][\d\s().-]{5,}$/.test(value);
          return looksAllowed && digits.length >= 7 && digits.length <= 15 ? "" : "Add a phone or WhatsApp number we can reach you on.";
        }
        case "email":
          return !value || el.checkValidity() ? "" : "Please check that email address.";
        case "eventDate":
          if (!value) return "Choose your event date.";
          return value < todayISO ? "Please choose today or a future date." : "";
        case "eventType":
          return value ? "" : "Choose the type of event.";
        case "guestCount": {
          const guests = Number(value);
          return Number.isInteger(guests) && guests >= 1 && guests <= 5000 ? "" : "Enter a guest count between 1 and 5,000.";
        }
        case "location":
          return value.length >= 2 ? "" : "Tell us the venue, area or town.";
        case "barStyle":
          return value ? "" : "Choose a bar style, or let us guide you.";
        default:
          return "";
      }
    }

    function setFieldError(name, message) {
      const el = fields[name];
      if (!el) return;
      const wrapper = el.closest(".field");
      const error = document.getElementById(`${name}Error`);
      if (!wrapper) return;
      wrapper.classList.toggle("is-invalid", Boolean(message));
      el.setAttribute("aria-invalid", message ? "true" : "false");
      if (error) error.textContent = message;
    }

    function validateField(name) {
      const message = errorFor(name);
      setFieldError(name, message);
      return !message;
    }

    function clearErrors() {
      fieldOrder.forEach((name) => setFieldError(name, ""));
    }

    function validateForm() {
      let firstInvalid = null;
      fieldOrder.forEach((name) => {
        const ok = validateField(name);
        if (!ok && !firstInvalid) firstInvalid = fields[name];
      });
      return { valid: !firstInvalid, firstInvalid };
    }

    function collectData() {
      const data = {};
      Object.keys(fields).forEach((name) => { data[name] = fields[name] ? fields[name].value.trim() : ""; });
      data.guestCount = Number(data.guestCount);
      return data;
    }

    function readableDate(value) {
      const parts = String(value).split("-").map(Number);
      if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return value;
      const date = new Date(parts[0], parts[1] - 1, parts[2]);
      return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
    }

    function buildMessage(data) {
      const lines = [
        "Hello Julius, I'd like to request a quote for my event.",
        "",
        `Name: ${data.fullName}`,
        `Phone / WhatsApp: ${data.phone}`
      ];
      if (data.email) lines.push(`Email: ${data.email}`);
      lines.push(
        `Event date: ${readableDate(data.eventDate)}`,
        `Event type: ${data.eventType}`,
        `Estimated guests: ${data.guestCount}`,
        `Event location: ${data.location}`,
        `Preferred bar style: ${data.barStyle}`
      );
      if (data.notes) lines.push(`Notes: ${data.notes}`);
      lines.push("", "Thank you!");
      return lines.join("\n");
    }

    function setSelectValue(select, value) {
      if (!select) return false;
      const exists = Array.from(select.options).some((option) => option.value === value);
      if (!exists) return false;
      select.value = value;
      setFieldError(select.id, "");
      return true;
    }

    function scrollToQuote(focusName) {
      const section = $("#quote");
      if (section) section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      const target = focusName ? fields[focusName] : null;
      if (target) {
        window.setTimeout(() => target.focus({ preventScroll: true }), reduceMotion ? 40 : 650);
      }
    }

    function hideStatus() {
      status.hidden = true;
      status.className = "form-status";
      status.replaceChildren();
    }

    function showHandoff(data) {
      const message = buildMessage(data);
      const href = waLink(message);
      form.hidden = false;
      status.hidden = false;
      status.className = "form-status is-handoff";
      status.replaceChildren();
      const kicker = document.createElement("p");
      kicker.className = "status-kicker";
      kicker.textContent = "One step to send";
      const heading = document.createElement("h4");
      heading.tabIndex = -1;
      heading.textContent = "Your request is ready.";
      const copy = document.createElement("p");
      copy.textContent = "Your details are filled in below. Send them straight to Julius on WhatsApp to finish your quote request.";
      const actions = document.createElement("div");
      actions.className = "status-actions";
      const link = document.createElement("a");
      link.className = "btn btn-primary";
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener";
      link.innerHTML = 'Open WhatsApp with my details <svg class="icon" aria-hidden="true"><use href="#i-arrow-up-right"></use></svg>';
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.className = "btn btn-outline-dark";
      copyButton.dataset.copyQuote = "true";
      copyButton.textContent = "Copy details";
      actions.append(link, copyButton);
      status.append(kicker, heading, copy, actions);
      status.dataset.message = message;
      window.requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }

    function showSuccess(data) {
      const firstName = data.fullName.split(/\s+/)[0] || "there";
      form.hidden = true;
      status.hidden = false;
      status.className = "form-status is-success";
      status.replaceChildren();
      const kicker = document.createElement("p");
      kicker.className = "status-kicker";
      kicker.textContent = "Request received";
      const heading = document.createElement("h4");
      heading.tabIndex = -1;
      heading.textContent = `Thank you, ${firstName}.`;
      const copy = document.createElement("p");
      copy.textContent = "Your quote request is in. Julius will be in touch about your celebration.";
      const actions = document.createElement("div");
      actions.className = "status-actions";
      const reset = document.createElement("button");
      reset.type = "button";
      reset.className = "btn btn-outline-dark";
      reset.dataset.newQuote = "true";
      reset.textContent = "Start another request";
      actions.append(reset);
      status.append(kicker, heading, copy, actions);
      window.requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }

    async function copyText(text) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (error) { /* fall through to legacy copy */ }
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.append(helper);
      helper.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
      helper.remove();
      return ok;
    }

    fieldOrder.forEach((name) => {
      const el = fields[name];
      if (!el) return;
      const handle = () => { if (el.closest(".field")?.classList.contains("is-invalid")) validateField(name); };
      el.addEventListener("input", handle);
      el.addEventListener("change", handle);
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (fields.website && fields.website.value) return;
      hideStatus();
      const check = validateForm();
      if (!check.valid) {
        toast("Please check the highlighted fields.");
        if (check.firstInvalid) check.firstInvalid.focus();
        return;
      }
      const data = collectData();
      const configuredEndpoint = String(CFG.quoteEndpoint || "").trim();
      // GitHub Pages is static hosting: skip the guaranteed 404 and present the
      // ready-to-send WhatsApp handoff immediately. The local Node server still
      // uses the configured api/quote endpoint.
      const endpoint = (window.location.hostname.endsWith(".github.io") && configuredEndpoint === "api/quote")
        ? ""
        : configuredEndpoint;
      if (!endpoint) {
        showHandoff(data);
        return;
      }

      const originalContent = submitButton ? submitButton.innerHTML : "";
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute("aria-busy", "true");
        submitButton.textContent = "Sending request…";
        submitButton.style.opacity = "0.7";
      }
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(data),
          signal: controller.signal
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result || result.ok !== true) throw new Error(`Quote request failed: ${response.status}`);
        showSuccess(data);
      } catch (error) {
        showHandoff(data);
      } finally {
        window.clearTimeout(timeoutId);
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.removeAttribute("aria-busy");
          submitButton.innerHTML = originalContent;
          submitButton.style.opacity = "";
        }
      }
    });

    if (waButton) {
      waButton.addEventListener("click", () => {
        const check = validateForm();
        if (!check.valid) {
          toast("Please check the highlighted fields first.");
          if (check.firstInvalid) check.firstInvalid.focus();
          return;
        }
        const link = waLink(buildMessage(collectData()));
        window.open(link, "_blank", "noopener");
        toast("Opening WhatsApp with your quote details…");
      });
    }

    status.addEventListener("click", async (event) => {
      const copyButton = event.target.closest("[data-copy-quote]");
      if (copyButton) {
        const ok = await copyText(status.dataset.message || "");
        copyButton.textContent = ok ? "Details copied" : "Could not copy";
        toast(ok ? "Quote details copied." : "Could not copy — please select the details manually.");
        window.setTimeout(() => { copyButton.textContent = "Copy details"; }, 2400);
        return;
      }
      const newQuoteButton = event.target.closest("[data-new-quote]");
      if (newQuoteButton) {
        form.reset();
        clearErrors();
        hideStatus();
        form.hidden = false;
        fields.fullName?.focus();
        return;
      }
      if (event.target.closest("a[href]")) {
        // The status link already targets WhatsApp in a new tab.
      }
    });

    const applyServicePrefill = (eventType) => {
      if (!setSelectValue(fields.eventType, eventType)) return;
      hideStatus();
      scrollToQuote("eventDate");
    };

    $$(".service-card[data-event]").forEach((card) => {
      card.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        applyServicePrefill(card.dataset.event);
      });
    });

    $$("[data-select-bar]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!setSelectValue(fields.barStyle, button.dataset.selectBar)) return;
        hideStatus();
        scrollToQuote("eventDate");
      });
    });

    $$("[data-focus-notes]").forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        hideStatus();
        scrollToQuote("notes");
      });
    });

    window.JAQuote = { setSelectValue, scrollToQuote };
  }

  /* ---------- Boot ---------- */
  function init() {
    applyConfig();
    initNavigation();
    initReveals();
    initSetupTabs();
    initMenu();
    initQuoteFlow();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
