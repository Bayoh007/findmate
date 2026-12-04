/* FindMate app router + shell */
(function () {
  "use strict";
  const FM = window.FM;
  const { $, $$, icon, escapeHTML, needsAttention, catImg, DEVICE_IMG } = FM.helpers;

  FM.wireCommon();

  const META = {
    dashboard: ["Dashboard", "Your home, at a glance"],
    items: ["My Items", "Register, edit and assign trackers"],
    find: ["Find an Item", "Approximate proximity guidance"],
    map: ["Home Map", "Where everything was last detected"],
    diva: ["DIVA AI", "Your smart FindMate assistant"],
    devices: ["Devices", "Manage simulated trackers"],
    activity: ["Activity History", "Every search and result"],
    accessibility: ["Accessibility", "Support that actually works"],
    settings: ["Settings", "Appearance, sound and account"],
    onboarding: ["Setup", "Get started with FindMate"],
    auth: ["Sign in", "Access your FindMate workspace"]
  };

  const PUBLIC_ROUTES = new Set(["onboarding", "auth"]);

  let cleanup = null;

  function parseHash() {
    let raw = location.hash.replace(/^#\/?/, "");
    if (!raw) raw = "dashboard";
    const [name, qs] = raw.split("?");
    const route = META[name] ? name : "dashboard";
    const params = {};
    new URLSearchParams(qs || "").forEach((v, k) => (params[k] = v));
    return { route, params };
  }

  function updateChrome(route) {
    const state = FM.state();
    const meta = META[route] || META.dashboard;
    $("#page-title").textContent = meta[0];
    $("#page-sub").textContent = meta[1];
    document.title = `${meta[0]} · FindMate`;
    $$("[data-route]").forEach((a) =>
      a.classList.toggle("is-active", a.dataset.route === route)
    );

    const initials = (state.user.name || "FM")
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    const avatar = $("#avatar-link");
    if (avatar) {
      if (state.user.avatar) {
        avatar.innerHTML = `<img src="${state.user.avatar}" alt="" />`;
      } else {
        avatar.textContent = initials || "FM";
      }
      avatar.setAttribute("aria-label", `Account settings for ${state.user.name}`);
    }

    const alerts = buildAlerts();
    const dot = $("#notif-dot");
    if (dot) dot.hidden = alerts.length === 0;
    const notifBtn = $("#notif-btn");
    if (notifBtn) notifBtn.setAttribute("aria-label", alerts.length ? `Notifications, ${alerts.length} alerts` : "Notifications");

    const navCount = $("#device-alert-count");
    const deviceAlerts = state.devices.filter((d) => d.status === "offline" || d.battery <= 20).length;
    if (navCount) {
      navCount.hidden = deviceAlerts === 0;
      navCount.textContent = deviceAlerts;
    }

    /* sidebar device summary + sign out */
    const foot = $("#sidebar-foot");
    if (foot) {
      const primary = state.devices[0];
      foot.innerHTML = `<div class="sidebar-device">
        <div class="sidebar-device-top">
          <img src="${DEVICE_IMG}" alt="" />
          <div><strong>${primary ? escapeHTML(primary.name) : "No tracker yet"}</strong><span>${primary ? (primary.status === "connected" ? `Connected · ${primary.battery}% battery` : "Offline · reconnect needed") : "Add a demo tracker"}</span></div>
        </div>
        <span class="sim-chip">${icon("info")} Simulation</span>
        <a class="btn btn--soft btn--sm" href="#/devices">Manage devices</a>
      </div>
      <button class="sidebar-feedback" data-feedback-open>${icon("chat")} Share feedback</button>
      <button class="sidebar-signout" id="sidebar-signout">${icon("logout")} Sign out</button>`;
      FM.hydrateIcons(foot);
      $("#sidebar-signout", foot).addEventListener("click", async () => {
        const ok = await FM.confirm({
          title: "Sign out of FindMate?",
          message: "You’ll return to the sign-in screen. Your objects, trackers and preferences stay saved in this browser.",
          confirmLabel: "Sign out",
          danger: true
        });
        if (!ok) return;
        FM.auth.signOut();
        FM.toast("Signed out", "info", "You can sign back in any time.");
        location.hash = "#/auth?mode=login";
      });
    }
  }

  function buildAlerts() {
    const state = FM.state();
    const alerts = [];
    state.objects.forEach((o) => {
      const d = FM.helpers.deviceFor(o);
      if (!d) {
        alerts.push({
          iconName: "info",
          title: `${o.name} has no tracker`,
          text: "Assign a tracker to enable finding.",
          href: "#/items",
          action: "Assign"
        });
        return;
      }
      if (d.status === "offline") {
        if (!FM.prefs.disconnectAlerts) return;
        alerts.push({
          iconName: "bluetoothOff",
          title: `${d.name} is offline`,
          text: `${o.name} was last seen in the ${o.room}.`,
          href: "#/devices",
          action: "Reconnect"
        });
      } else if (d.battery <= 20) {
        if (!FM.prefs.lowBatteryAlerts) return;
        alerts.push({
          iconName: "batteryLow",
          title: `${o.name} tracker battery low`,
          text: `${d.battery}% remaining on ${d.name}.`,
          href: "#/devices",
          action: "Review"
        });
      }
    });
    return alerts;
  }

  function openNotifications() {
    const alerts = buildAlerts();
    const m = FM.openModal(
      `<div class="modal-head"><div><h2>Notifications</h2><p>${alerts.length ? `${alerts.length} thing${alerts.length > 1 ? "s" : ""} worth checking` : "You’re all caught up"}</p></div>
        <button class="icon-btn" data-close aria-label="Close notifications">${icon("close")}</button></div>
      <div class="modal-body">
        ${alerts.length
          ? alerts.map((a) => `<div class="link-card"><span class="stat-icon">${icon(a.iconName)}</span><div><strong>${escapeHTML(a.title)}</strong><span>${escapeHTML(a.text)}</span></div><a class="btn btn--ghost btn--sm" href="${a.href}" data-close>${a.action}</a></div>`).join("")
          : `<div class="empty" style="border:0"><span class="empty-icon" style="background:var(--success-soft);color:var(--success)">${icon("check")}</span><strong>No alerts right now</strong><p>Low battery and disconnected tracker alerts will appear here.</p></div>`}
        <p class="hint">${icon("info")} These are simulated demonstration alerts.</p>
      </div>`
    );
    FM.hydrateIcons(m.el);
    $("#notif-btn").blur();
  }

  function render() {
    let { route, params } = parseHash();

    if (!PUBLIC_ROUTES.has(route) && !FM.auth.isSignedIn()) {
      const qs = new URLSearchParams(params).toString();
      const next = encodeURIComponent(route + (qs ? `?${qs}` : ""));
      history.replaceState(null, "", `#/auth?next=${next}`);
      return render();
    }
    if (route === "auth" && FM.auth.isSignedIn()) {
      history.replaceState(null, "", "#/dashboard");
      return render();
    }

    if (cleanup) {
      try {
        cleanup();
      } catch (e) {}
      cleanup = null;
    }
    const view = $("#view");
    document.body.classList.toggle(
      "onboarding-mode",
      route === "onboarding" || route === "auth"
    );
    updateChrome(route);
    try {
      const result = FM.views[route](view, params);
      cleanup = typeof result === "function" ? result : null;
    } catch (err) {
      console.error(err);
      view.innerHTML = `<div class="card" style="margin:2rem auto;max-width:560px;text-align:center">
        <h2 style="font-weight:800">Something went wrong</h2>
        <p class="hint" style="margin:.5rem 0 1rem">This page couldn’t be rendered. Your saved data is safe.</p>
        <button class="btn" onclick="location.hash='#/dashboard'">Back to dashboard</button>
      </div>`;
    }
    FM.hydrateIcons(view);
    if (!document.body.classList.contains("no-scroll")) {
      window.scrollTo({ top: 0, behavior: FM.prefs.reduceMotion ? "auto" : "smooth" });
    }
  }

  /* ---------- connection pill (DL parity) ---------- */
  function initNetStatus() {
    const pill = $("#net-pill");
    if (!pill) return;
    let reachable = true;
    let probing = false;
    function paint() {
      const online = navigator.onLine && reachable;
      pill.dataset.state = online ? "online" : "offline";
      $(".net-text", pill).textContent = online ? "Online" : "Offline";
      pill.setAttribute("aria-label", online
        ? "Online and up to date."
        : "Offline. FindMate keeps working on this device.");
    }
    function probe() {
      if (probing || !navigator.onLine) return;
      probing = true;
      let settled = false;
      const ctl = new AbortController();
      function done(ok) {
        if (settled) return;
        settled = true;
        probing = false;
        clearTimeout(timer);
        if (reachable !== ok) { reachable = ok; paint(); }
      }
      const timer = setTimeout(() => { ctl.abort(); done(false); }, 6000);
      fetch(location.pathname, { method: "HEAD", cache: "no-store", signal: ctl.signal })
        .then(() => done(true))
        .catch(() => done(false));
    }
    window.addEventListener("online", () => { reachable = true; paint(); probe(); });
    window.addEventListener("offline", () => { reachable = false; paint(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) probe(); });
    setInterval(probe, 60000);
    paint();
    probe();
  }

  /* ---------- guided tour (DL parity) ---------- */
  const TOUR_PAGES = {
    dashboard: [".stat-grid", "Start with the numbers", "Each card is a shortcut into the record behind it. Attention alerts list exactly what needs fixing."],
    items: [".items-grid", "Your registered items", "Photos, rooms and assigned trackers. Register an item with a real photo and it appears across the app."],
    find: [".radar-stage", "The proximity radar", "Four honest states from Far Away to Found, with signal, sound and captions. All of it is simulated."],
    map: [".map-plan", "Your home floor plan", "Every room with the last-detected dot for each item. Tap a dot to jump straight to its finder."],
    diva: [".diva-shell", "Chat, voice and web", "Type or record in seven languages. DIVA detects the language, can search the internet, and drives the app for you."],
    devices: [".device-tiles", "This device", "Storage, DIVA history and tracker health for the browser you are using right now."],
    activity: [".activity-list", "Every find, recorded", "Search and filter the simulated history of finds and outcomes."],
    accessibility: [".setting-group", "Support that combines", "Voice, captions, high contrast, large text and Simple Mode work together, not instead of each other."],
    settings: [".settings-tabs", "Six settings tabs", "Appearance, sound, accessibility, devices, account and security — each with its own page."]
  };

  function initTour() {
    const base = [
      { target: '[data-tour="brand"]', title: "Welcome to FindMate", body: "A simulated smart-home tracker for keys, wallet, phone and bag. The logo always returns you to the landing page." },
      { target: '[data-tour="nav"]', title: "Your workspace", body: "Dashboard, My Items, Find an Item, Home Map, DIVA and Devices live here. The badge counts trackers that need attention." },
      { target: '[data-tour="search"]', title: "Search anything", body: "Press Ctrl K anywhere to jump straight to an item by name or category." },
      { target: '[data-tour="notifications"]', title: "Alerts worth checking", body: "The bell collects low-battery and offline tracker alerts, each with a one-tap fix." },
      { target: '[data-tour="net"]', title: "Online or offline", body: "This pill probes the connection. Offline, FindMate still works — items and history live on this device." },
      { target: '[data-tour="theme"]', title: "Make it readable", body: "Light, dark or system, plus six designer skins. Every skin is contrast-tested on its own ground." },
      { target: '[data-tour="diva"]', title: "Meet DIVA", body: "Ask in English, Krio, French, Spanish, Chinese, Portuguese or Arabic — by text or voice. She can open screens and start a find." },
      { target: '[data-tour="profile"]', title: "Your account", body: "Photo, details, password policy and session controls live in Settings under Account and Security." }
    ];
    let layer = null, spot = null, bubble = null, index = 0, lastFocus = null, steps = [];

    function targets() {
      const list = [];
      steps.forEach((step) => {
        const node = document.querySelector(step.target);
        if (!node) return;
        const r = node.getBoundingClientRect();
        if (r.width > 1 && r.height > 1 && r.right > 8 && r.left < window.innerWidth - 8) list.push({ step, node });
      });
      return list;
    }
    function build() {
      layer = document.createElement("div");
      layer.className = "tour-layer";
      spot = document.createElement("div");
      spot.className = "tour-spot";
      bubble = document.createElement("div");
      bubble.className = "tour-bubble";
      bubble.setAttribute("role", "dialog");
      bubble.setAttribute("aria-modal", "true");
      bubble.setAttribute("aria-label", "Guided tour");
      layer.appendChild(spot);
      layer.appendChild(bubble);
      document.body.appendChild(layer);
      document.body.classList.add("tour-open");
    }
    function position(ensure) {
      const list = targets();
      if (!list.length) { finish(); return; }
      if (index >= list.length) index = list.length - 1;
      const item = list[index];
      const pad = 8;
      let rect = item.node.getBoundingClientRect();
      if (ensure) {
        const root = document.documentElement;
        const prev = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        item.node.scrollIntoView({ block: "nearest", inline: "nearest" });
        rect = item.node.getBoundingClientRect();
        if (rect.top < 12 || rect.bottom > window.innerHeight - 12) {
          const room = Math.max(12, (window.innerHeight - Math.min(rect.height, window.innerHeight - 24)) / 2);
          window.scrollTo(0, Math.max(0, window.scrollY + rect.top - room));
          rect = item.node.getBoundingClientRect();
        }
        root.style.scrollBehavior = prev;
      }
      const top = Math.max(6, rect.top - pad);
      const left = Math.max(6, rect.left - pad);
      const width = Math.max(24, Math.min(window.innerWidth - 12, rect.width + pad * 2));
      const height = Math.max(24, Math.min(window.innerHeight - 12, rect.height + pad * 2));
      spot.style.top = top + "px";
      spot.style.left = left + "px";
      spot.style.width = width + "px";
      spot.style.height = height + "px";

      bubble.innerHTML = "";
      const progress = document.createElement("span");
      progress.className = "tour-step";
      progress.textContent = `Step ${index + 1} of ${list.length}`;
      const heading = document.createElement("h3");
      heading.textContent = item.step.title;
      const copy = document.createElement("p");
      copy.textContent = item.step.body;
      const actions = document.createElement("div");
      actions.className = "tour-actions";
      const skip = document.createElement("button");
      skip.type = "button";
      skip.className = "btn btn--ghost btn--sm";
      skip.textContent = "Skip tour";
      skip.addEventListener("click", finish);
      const right = document.createElement("div");
      right.className = "tour-actions-right";
      if (index > 0) {
        const back = document.createElement("button");
        back.type = "button";
        back.className = "btn btn--ghost btn--sm";
        back.textContent = "Back";
        back.addEventListener("click", () => { index--; position(true); });
        right.appendChild(back);
      }
      const next = document.createElement("button");
      next.type = "button";
      next.className = "btn btn--sm";
      next.textContent = index === list.length - 1 ? "Finish" : "Next";
      next.addEventListener("click", () => {
        if (index === list.length - 1) { finish(); return; }
        index++;
        position(true);
      });
      right.appendChild(next);
      actions.appendChild(skip);
      actions.appendChild(right);
      bubble.appendChild(progress);
      bubble.appendChild(heading);
      bubble.appendChild(copy);
      bubble.appendChild(actions);

      let bubbleTop = top + height + 12;
      if (bubbleTop + 260 > window.innerHeight) bubbleTop = Math.max(14, top - 260);
      const bubbleLeft = Math.min(Math.max(14, left), window.innerWidth - Math.min(360, window.innerWidth - 28) - 14);
      bubble.style.top = bubbleTop + "px";
      bubble.style.left = bubbleLeft + "px";
      next.focus({ preventScroll: true });
    }
    function start() {
      const { route } = parseHash();
      steps = base.slice();
      const page = TOUR_PAGES[route];
      if (page) steps.splice(1, 0, { target: "#view " + page[0], title: page[1], body: page[2] });
      if (!targets().length) {
        FM.toast("Nothing to point at yet", "info", "Open a section of the app, then take the tour.");
        return;
      }
      lastFocus = document.activeElement;
      index = 0;
      if (!layer) build();
      position(true);
    }
    function finish() {
      document.body.classList.remove("tour-open");
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
      layer = null; spot = null; bubble = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-tour-start]");
      if (trigger) { e.preventDefault(); start(); }
    });
    document.addEventListener("keydown", (e) => {
      if (!layer) return;
      const list = targets();
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") { index = Math.min(list.length - 1, index + 1); position(true); }
      if (e.key === "ArrowLeft") { index = Math.max(0, index - 1); position(true); }
    });
    window.addEventListener("resize", () => { if (layer) position(false); });
    window.addEventListener("hashchange", () => { if (layer) finish(); });
  }

  $("#notif-btn").addEventListener("click", openNotifications);
  initNetStatus();
  initTour();

  window.addEventListener("hashchange", render);
  FM.onChange(() => {
    const { route } = parseHash();
    updateChrome(route);
  });

  if (!location.hash) {
    history.replaceState(null, "", "#/dashboard");
  }
  render();
})();
