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

  $("#notif-btn").addEventListener("click", openNotifications);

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
