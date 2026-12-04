/* FindMate app views — devices, activity, accessibility, settings */
(function () {
  "use strict";
  const FM = window.FM;
  const {
    $, $$, icon, escapeHTML, uid, catImg, catLabel, deviceFor, deviceName,
    objectStatus, statusMeta, objBattery, needsAttention, fmtTime, fmtDate,
    timeAgo, batteryMeta, objImg, ROOMS, DEVICE_IMG, TRACKER_PATTERNS
  } = FM.helpers;

  const views = (window.FM.views = window.FM.views || {});

  function closeBtn() {
    return `<button class="icon-btn" data-close aria-label="Close">${icon("close")}</button>`;
  }
  function durationText(sec) {
    const s = Math.max(0, Math.round(sec));
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${s % 60}s`;
  }
  function switchRow(key, title, desc, opts = {}) {
    const id = `sw-${key}-${Math.random().toString(36).slice(2, 6)}`;
    return `<div class="switch-row ${opts.className || ""}">
      <label class="switch-text" for="${id}"><strong>${escapeHTML(title)}</strong><span>${escapeHTML(desc)}</span></label>
      <label class="switch"><input type="checkbox" id="${id}" data-pref="${key}" ${FM.prefs[key] ? "checked" : ""} ${opts.disabled ? "disabled" : ""} /><span class="track"></span><span class="sr-only">${escapeHTML(title)}</span></label>
    </div>`;
  }

  /* ============================================================
     Devices
     ============================================================ */
  views.devices = function (el) {
    function paint() {
      const state = FM.state();
      const devices = state.devices;
      const connected = devices.filter((d) => d.status === "connected").length;
      const low = devices.filter((d) => d.battery <= 20).length;
      el.innerHTML = `
        ${FM.ui.pageHead("Devices", "Manage your simulated FindMate trackers and their connections.", `<button class="btn" id="add-device">${icon("plus")} Add device</button>`)}
        <div class="device-summary">
          <span class="pill">${icon("tracker")} <strong>${devices.length}</strong> demo tracker${devices.length === 1 ? "" : "s"}</span>
          <span class="pill">${icon("bluetooth")} <strong>${connected}</strong> connected</span>
          <span class="pill">${icon("battery")} <strong>${low}</strong> low battery</span>
          <span class="pill">${icon("info")} Simulated hardware</span>
        </div>
        ${devices.length
          ? `<div class="device-grid">${devices
              .map((d) => {
                const batteryCls = d.battery <= 20 ? "low" : d.battery <= 35 ? "mid" : "";
                const obj = FM.helpers.objectForDevice(d);
                return `<article class="device-card">
                  <div class="device-top">
                    <span class="device-img"><img src="${DEVICE_IMG}" alt="FindMate tracker" /></span>
                    <div class="d-copy"><h3>${escapeHTML(d.name)}</h3><p>FindMate Tracker · ${d.status === "connected" ? "Connected" : "Offline"}</p></div>
                    <span class="badge ${d.status === "connected" ? "badge--ok" : "badge--danger"}">${d.status === "connected" ? "Online" : "Offline"}</span>
                  </div>
                  <div class="battery-bar"><span class="muted">Battery</span><span class="track"><span class="fill ${batteryCls}" style="width:${d.battery}%"></span></span><span>${d.battery}%</span></div>
                  <div class="device-rows">
                    <div><span>Assigned object</span><strong>${obj ? `<a href="#/find?id=${obj.id}" style="color:var(--accent)">${escapeHTML(obj.name)}</a>` : "Unassigned"}</strong></div>
                    <div><span>Last sync</span><strong>${timeAgo(d.lastSync)}</strong></div>
                    <div><span>Added</span><strong>${fmtDate(d.addedAt)}</strong></div>
                  </div>
                  <div class="device-actions">
                    <button class="btn btn--ghost btn--sm" data-sync="${d.id}" ${d.status === "connected" ? "" : "disabled"}>${icon("sync")} Sync</button>
                    <button class="btn btn--soft btn--sm" data-toggle="${d.id}">${icon("power")} ${d.status === "connected" ? "Disconnect" : "Reconnect"}</button>
                    <button class="btn btn--ghost btn--sm" data-rename="${d.id}">${icon("edit")} Rename</button>
                    <button class="icon-btn" data-remove="${d.id}" aria-label="Remove ${escapeHTML(d.name)}" title="Remove device" style="margin-left:auto;color:var(--danger)">${icon("trash")}</button>
                  </div>
                </article>`;
              })
              .join("")}</div>`
          : FM.ui.emptyState({ iconName: "tracker", title: "No demo trackers yet", text: "Add a simulated tracker to start assigning it to objects.", action: `<button class="btn" id="add-device-empty">${icon("plus")} Add demo tracker</button>` })}
        <div class="disclaimer" style="margin-top:1.4rem">${icon("info")} <span>All devices on this page are simulated. Connecting, disconnecting and syncing change demo data in your browser only — no Bluetooth or real hardware is involved.</span></div>`;
      FM.hydrateIcons(el);
      const add = $("#add-device", el);
      if (add) add.addEventListener("click", addDevice);
      const addEmpty = $("#add-device-empty", el);
      if (addEmpty) addEmpty.addEventListener("click", addDevice);
      $$("[data-sync]", el).forEach((b) =>
        b.addEventListener("click", () => {
          const d = FM.state().devices.find((x) => x.id === b.dataset.sync);
          if (!d) return;
          d.lastSync = Date.now();
          FM.save();
          FM.sound.success();
          FM.toast("Tracker synced", "success", `${d.name} is up to date.`);
          paint();
        })
      );
      $$("[data-toggle]", el).forEach((b) =>
        b.addEventListener("click", () => {
          const d = FM.state().devices.find((x) => x.id === b.dataset.toggle);
          if (!d) return;
          if (d.status === "connected") {
            d.status = "offline";
            FM.save();
            if (FM.prefs.disconnectAlerts) {
              FM.toast(`${d.name} disconnected`, "warn", "The assigned object is now marked as needing attention.");
            } else {
              FM.toast("Tracker disconnected (alerts muted)", "info");
            }
            FM.sound.error();
          } else {
            d.status = "connected";
            d.lastSync = Date.now();
            FM.save();
            FM.toast("Tracker reconnected", "success", `${d.name} is back online.`);
            FM.sound.success();
          }
          paint();
        })
      );
      $$("[data-rename]", el).forEach((b) =>
        b.addEventListener("click", () => {
          const d = FM.state().devices.find((x) => x.id === b.dataset.rename);
          if (!d) return;
          const m = FM.openModal(
            `<div class="modal-head"><div><h2>Rename device</h2><p>Give this tracker a recognisable name.</p></div>${closeBtn()}</div>
             <form id="rename-form" class="modal-body">
               <div class="field"><label for="rename-input">Device name</label><input class="input" id="rename-input" maxlength="40" value="${escapeHTML(d.name)}" autofocus /></div>
               <div class="modal-actions"><button type="button" class="btn btn--ghost" data-close>Cancel</button><button class="btn" type="submit">Save name</button></div>
             </form>`
          );
          $("#rename-form", m.el).addEventListener("submit", (e) => {
            e.preventDefault();
            const name = $("#rename-input", m.el).value.trim();
            if (!name) {
              FM.toast("Give the tracker a name first.", "warn");
              return;
            }
            d.name = name;
            FM.save();
            m.close();
            FM.toast("Device renamed", "success", name);
            paint();
          });
        })
      );
      $$("[data-remove]", el).forEach((b) =>
        b.addEventListener("click", async () => {
          const d = FM.state().devices.find((x) => x.id === b.dataset.remove);
          if (!d) return;
          const obj = FM.helpers.objectForDevice(d);
          const ok = await FM.confirm({
            title: "Remove this tracker?",
            message: obj
              ? `“${obj.name}” will lose its tracker and can’t be found until you assign another one.`
              : "This simulated tracker will be removed from your devices.",
            confirmLabel: "Remove device",
            danger: true
          });
          if (!ok) return;
          if (obj) obj.deviceId = "";
          FM.state().devices = FM.state().devices.filter((x) => x.id !== d.id);
          FM.save();
          FM.toast("Device removed", "info", d.name);
          paint();
        })
      );
    }

    function addDevice() {
      const m = FM.openModal(
        `<div class="modal-head"><div><h2>Add a demo tracker</h2><p>This simulates pairing a FindMate tracker over Bluetooth.</p></div>${closeBtn()}</div>
         <form id="add-device-form" class="modal-body">
           <div class="field"><label for="new-device-name">Tracker name</label><input class="input" id="new-device-name" maxlength="40" value="Spare Tracker" autofocus /></div>
           <div class="disclaimer">${icon("info")} <span>No real pairing occurs. The demo tracker will be created with 100% battery and assigned to no object.</span></div>
           <div class="pair-progress" id="add-progress" style="display:none"><span></span></div>
           <div class="modal-actions"><button type="button" class="btn btn--ghost" data-close>Cancel</button><button class="btn" type="submit" id="pair-submit">${icon("bluetooth")} Pair demo tracker</button></div>
         </form>`
      );
      $("#add-device-form", m.el).addEventListener("submit", (e) => {
        e.preventDefault();
        const name = $("#new-device-name", m.el).value.trim();
        if (!name) {
          FM.toast("Give the tracker a name.", "warn");
          return;
        }
        const submit = $("#pair-submit", m.el);
        submit.disabled = true;
        submit.textContent = "Pairing…";
        const prog = $("#add-progress", m.el);
        prog.style.display = "block";
        let pct = 0;
        const t = setInterval(() => {
          pct = Math.min(100, pct + 10 + Math.random() * 14);
          prog.firstElementChild.style.width = pct + "%";
          if (pct >= 100) {
            clearInterval(t);
            const st = FM.state();
            st.devices.push({
              id: uid("d"),
              name,
              battery: 100,
              status: "connected",
              objectId: null,
              lastSync: Date.now(),
              addedAt: Date.now()
            });
            FM.save();
            m.close();
            FM.sound.success();
            FM.toast("Demo tracker paired", "success", `${name} is ready to assign.`);
            paint();
          }
        }, 120);
      });
    }
    paint();
  };

  /* ============================================================
     Activity
     ============================================================ */
  views.activity = function (el) {
    let query = "";
    let result = "all";
    function paint() {
      const state = FM.state();
      const objects = state.objects;
      const list = state.activity.filter((a) => {
        const term = query.trim().toLowerCase();
        const matchQ = !term || a.name.toLowerCase().includes(term) || (a.room || "").toLowerCase().includes(term);
        const matchR = result === "all" || a.result === result;
        return matchQ && matchR;
      });
      el.innerHTML = `
        ${FM.ui.pageHead("Activity History", "Every simulated search, with its result and duration.", state.activity.length ? `<button class="btn btn--ghost" id="clear-history" style="color:var(--danger)">${icon("trash")} Clear history</button>` : "")}
        <div class="toolbar">
          <label class="search-inline">${icon("search")}<input type="search" id="act-search" value="${escapeHTML(query)}" placeholder="Search by item or room" aria-label="Search activity" /></label>
          <select class="select" id="act-result" style="max-width:190px" aria-label="Filter by result">
            <option value="all" ${result === "all" ? "selected" : ""}>All results</option>
            <option value="found" ${result === "found" ? "selected" : ""}>Found only</option>
            <option value="stopped" ${result === "stopped" ? "selected" : ""}>Stopped only</option>
          </select>
          <span class="hint" style="margin-left:auto">${list.length} of ${state.activity.length} entries</span>
        </div>
        ${list.length
          ? `<div class="activity-table">
              <div class="activity-head-row" aria-hidden="true"><span>Object</span><span>Last detected room</span><span>Duration</span><span>Date &amp; time</span><span>Result</span></div>
              ${list.map((a) => {
                const obj = objects.find((o) => o.id === a.objectId);
                return `<div class="activity-row">
                  <div class="who"><img src="${objImg(obj || { category: "keys" })}" alt="" /><div style="min-width:0"><strong>${escapeHTML(a.name)}</strong><span>${obj ? `<a href="#/find?id=${obj.id}" style="color:inherit;text-decoration:underline;text-underline-offset:2px">Find again</a>` : "Item removed"}</span></div></div>
                  <span class="cell-muted cell-room">${escapeHTML(a.room || "—")}</span>
                  <span class="cell-muted cell-duration">${durationText(a.duration)}</span>
                  <span class="cell-muted cell-date">${fmtDate(a.ts)} · ${fmtTime(a.ts)}</span>
                  <span class="cell-result"><span class="badge ${a.result === "found" ? "badge--ok" : "badge--muted"}">${a.result === "found" ? "Found" : "Stopped"}</span></span>
                </div>`;
              }).join("")}
            </div>`
          : FM.ui.emptyState({ iconName: "history", title: state.activity.length ? "No matching entries" : "No tracking history yet", text: state.activity.length ? "Try a different search term or result filter." : "When you find an object, the search and its outcome will be recorded here." })}
        <p class="disclaimer" style="margin-top:1.2rem">${icon("info")} <span>History is stored only in this browser. Simulated finds are recorded so you can review the demonstration.</span></p>`;
      FM.hydrateIcons(el);
      const search = $("#act-search", el);
      search.addEventListener("input", () => {
        query = search.value;
        const pos = search.selectionStart;
        paint();
        const next = $("#act-search", el);
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
      $("#act-result", el).addEventListener("change", (e) => {
        result = e.target.value;
        paint();
      });
      const clear = $("#clear-history", el);
      if (clear) {
        clear.addEventListener("click", async () => {
          const ok = await FM.confirm({
            title: "Clear all activity?",
            message: "Your tracking history will be permanently removed from this browser. Objects and devices are not affected.",
            confirmLabel: "Clear history",
            danger: true
          });
          if (!ok) return;
          FM.state().activity = [];
          FM.save();
          FM.toast("Activity history cleared", "info");
          paint();
        });
      }
    }
    paint();
  };

  /* ============================================================
     Accessibility
     ============================================================ */
  views.accessibility = function (el) {
    function paint() {
      const p = FM.prefs;
      const objects = FM.state().objects;
      el.innerHTML = `
        ${FM.ui.pageHead("Accessibility", "Combine any preferences. Nothing here is decorative — each option changes how FindMate works.", `<a class="btn btn--ghost" href="#/settings?tab=appearance">${icon("text")} Text &amp; display</a>`)}
        <div class="banner banner--info"><span>${icon("info")}</span><div><strong>You can combine preferences.</strong> Voice guidance, captions, visual alerts, large controls and Simple Mode all work together. Turning sound off never turns off visual feedback.</div></div>
        <div class="a11y-layout">
          <section class="card a11y-profile">
            <div class="profile-head"><span class="stat-icon">${icon("eye")}</span><div><h3>Blind &amp; low vision</h3><p>Spoken guidance, stronger contrast and larger text.</p></div></div>
            ${switchRow("voiceGuidance", "Voice guidance", "Speak actions and screen instructions aloud.")}
            ${switchRow("spokenProximity", "Spoken proximity updates", "Hear the approximate distance while finding an item.")}
            ${switchRow("highContrast", "High contrast", "Stronger borders and darker secondary text.")}
            <div class="switch-row">
              <div class="switch-text"><strong>Text size</strong><span id="font-current">Currently ${p.fontScale}% of default size.</span></div>
              <div class="segmented" role="group" aria-label="Text size">
                <button data-font="90" class="${p.fontScale === 90 ? "is-active" : ""}" aria-label="Smaller text">A−</button>
                <button data-font="100" class="${p.fontScale === 100 ? "is-active" : ""}" aria-label="Default text">A</button>
                <button data-font="110" class="${p.fontScale === 110 ? "is-active" : ""}" aria-label="Larger text">A+</button>
                <button data-font="120" class="${p.fontScale === 120 ? "is-active" : ""}" aria-label="Largest text">A++</button>
              </div>
            </div>
            <p class="settings-note">${icon("info")} All controls use clear labels and visible focus outlines for screen readers and keyboards.</p>
          </section>

          <section class="card a11y-profile">
            <div class="profile-head"><span class="stat-icon">${icon("bell")}</span><div><h3>Deaf &amp; hard of hearing</h3><p>Visual feedback replaces every sound-only cue.</p></div></div>
            ${switchRow("visualNotifications", "Visual notifications", "Show toast messages for every important event.")}
            ${switchRow("flashAlerts", "Flashing alerts", "Flash the screen when an object is found. Avoid if you are photosensitive.")}
            ${switchRow("captions", "Captions", "Show a written caption for spoken guidance.")}
            ${switchRow("vibration", "Vibration", "Vibrate on supported devices for proximity and results.")}
            <p class="settings-note">${icon("info")} FindMate never relies on sound alone. If you disable app sounds, visual alerts remain on.</p>
          </section>

          <section class="card a11y-profile">
            <div class="profile-head"><span class="stat-icon">${icon("text")}</span><div><h3>Non-speaking users</h3><p>Everything works by touch and text — voice is never required.</p></div></div>
            ${switchRow("largeControls", "Large controls", "Increase button, input and switch sizes across the app.")}
            ${switchRow("simpleMode", "Simple Mode", "Show fewer sections and only the essential navigation.")}
            <div class="switch-row" style="align-items:flex-start; flex-direction:column; gap:0.6rem">
              <div class="switch-text"><strong>Text-based command</strong><span>Find an object without speaking. Try a preset command:</span></div>
              <div style="display:flex;gap:.5rem;width:100%;flex-wrap:wrap">
                <select class="select" id="preset-object" style="flex:1;min-width:150px" aria-label="Choose an object for the command">
                  ${objects.map((o) => `<option value="${o.id}">Where are my ${escapeHTML(o.name.toLowerCase())}?</option>`).join("")}
                </select>
                <button class="btn btn--sm" id="run-preset" ${objects.length ? "" : "disabled"}>${icon("search")} Run command</button>
              </div>
            </div>
            <p class="settings-note">${icon("info")} Voice commands are optional everywhere. Every action has a touch-accessible alternative.</p>
          </section>

          <section class="card a11y-profile">
            <div class="profile-head"><span class="stat-icon">${icon("sparkle")}</span><div><h3>Everyday comfort</h3><p>Reduce visual effort without changing how the app works.</p></div></div>
            ${switchRow("reduceMotion", "Reduce motion", "Turn off floating, sweeping and pulsing animations.")}
            ${switchRow("visualNotifications", "Keep visual confirmations", "Show a short confirmation after each action.")}
            <div class="switch-row">
              <div class="switch-text"><strong>Screen reader status</strong><span>Live regions announce proximity changes and results.</span></div>
              <span class="badge badge--ok">Always on</span>
            </div>
            <p class="settings-note">${icon("accessibility")} These preferences apply across the whole demonstration, including the landing page theme.</p>
          </section>
        </div>

        <section class="a11y-try" style="margin-top:1rem">
          <div class="card-head"><h3>Try each interaction method</h3><span class="badge badge--muted">Test panel</span></div>
          <div class="a11y-try-grid">
            <div class="try-card"><strong>Voice guidance</strong><p>Hear a spoken preview using your current voice settings.</p><button class="btn btn--ghost btn--sm" id="test-voice">${icon("mic")} Test voice</button></div>
            <div class="try-card"><strong>Visual alert</strong><p>Trigger a visual notification and optional vibration.</p><button class="btn btn--ghost btn--sm" id="test-visual">${icon("bell")} Test alert</button></div>
            <div class="try-card"><strong>Flashing alert</strong><p>Simulate the screen flash used when an object is found.</p><button class="btn btn--ghost btn--sm" id="test-flash">${icon("flash")} Test flash</button></div>
            <div class="try-card"><strong>Captions</strong><p>Show a sample caption exactly as spoken guidance appears.</p><button class="btn btn--ghost btn--sm" id="test-captions">${icon("text")} Show caption</button>
              <div class="caption-demo" id="caption-demo">Captions will appear here</div>
            </div>
          </div>
          <div class="switch-row" style="margin-top:0.7rem">
            <div class="switch-text"><strong>Announce a page summary</strong><span>Test screen-reader output with the current state of your home.</span></div>
            <button class="btn btn--ghost btn--sm" id="test-summary">${icon("sound")} Announce</button>
          </div>
        </section>

        <p class="disclaimer">${icon("info")} <span>Screen-reader support uses the labels, headings and live regions built into this page. Voice playback depends on your browser’s speech synthesis; if unavailable, captions and text still work.</span></p>`;
      FM.hydrateIcons(el);

      $$("[data-pref]", el).forEach((input) =>
        input.addEventListener("change", () => {
          const key = input.dataset.pref;
          FM.setPref(key, input.checked);
          FM.srStatus(`${key} ${input.checked ? "enabled" : "disabled"}.`);
          if (key === "voiceGuidance" && input.checked) {
            FM.voice.speak("Voice guidance is on. I’ll describe what’s happening as you use FindMate.", { force: true });
          }
          if (key === "flashAlerts" && input.checked) {
            FM.toast("Flashing alerts enabled", "warn", "Avoid this option if flashing images affect you.");
          }
          if (key === "simpleMode") {
            FM.toast(input.checked ? "Simple Mode on" : "Simple Mode off", "info");
          }
          $$(`[data-pref="${key}"]`, el).forEach((other) => {
            other.checked = input.checked;
          });
        })
      );
      $$("[data-font]", el).forEach((b) =>
        b.addEventListener("click", () => {
          FM.setPref("fontScale", Number(b.dataset.font));
          $$("[data-font]", el).forEach((other) => {
            other.classList.toggle("is-active", other === b);
          });
          const current = $("#font-current", el);
          if (current) current.textContent = `Currently ${b.dataset.font}% of default size.`;
          FM.toast("Text size updated", "success", `${b.dataset.font}% of default size.`);
        })
      );
      const preset = $("#run-preset", el);
      if (preset) {
        preset.addEventListener("click", () => {
          const id = $("#preset-object", el).value;
          const obj = FM.state().objects.find((o) => o.id === id);
          if (!obj) return;
          FM.voice.speak(`Finding your ${obj.name}.`, { force: true });
          location.hash = `#/find?id=${id}`;
        });
      }
      $("#test-voice", el).addEventListener("click", () => {
        if (!FM.voice.supported()) {
          FM.toast("This browser doesn’t support speech synthesis.", "warn");
          return;
        }
        const ok = FM.voice.speak("This is FindMate voice guidance. Your house keys were last detected in the hallway.", { force: true });
        if (ok) FM.toast("Playing voice guidance", "info");
      });
      $("#test-visual", el).addEventListener("click", () => {
        FM.toast("This is a visual alert", "success", "Visual alerts work independently of sound.");
        FM.vibrate([40, 60, 40]);
        if (FM.prefs.flashAlerts) FM.flash(1500);
      });
      $("#test-flash", el).addEventListener("click", () => {
        FM.flash(2600);
        FM.toast("Flashing alert preview", "info", "This effect is used when an object is found.");
      });
      $("#test-captions", el).addEventListener("click", () => {
        const text = "Voice guidance: “Your keys are very close — about one metre away.”";
        $("#caption-demo", el).textContent = text;
        FM.showCaption(text);
      });
      $("#test-summary", el).addEventListener("click", () => {
        const st = FM.state();
        const attention = st.objects.filter(needsAttention).length;
        const summary = `You have ${st.objects.length} objects, ${st.devices.filter((d) => d.status === "connected").length} connected trackers and ${attention} item${attention === 1 ? "" : "s"} needing attention.`;
        FM.voice.speak(summary, { force: true });
        FM.toast("Page summary", "info", summary);
      });
    }
    paint();
  };

  /* ============================================================
     Settings
     ============================================================ */
  views.settings = function (el, params) {
    const tabs = [
      { id: "appearance", label: "Appearance" },
      { id: "sound", label: "Sound & notifications" },
      { id: "accessibility", label: "Accessibility" },
      { id: "devices", label: "Devices" },
      { id: "account", label: "Account" },
      { id: "security", label: "Security" }
    ];
    const active = tabs.some((t) => t.id === params.tab) ? params.tab : "appearance";

    function currentAccentHex() {
      const p = FM.prefs;
      const skin = FM.helpers.skinById(p.skin);
      if (skin) return skin.accent;
      return FM.resolveTheme(p.theme) === "dark" ? "#0da5c4" : "#087f9b";
    }
    function themePreviewHtml() {
      const p = FM.prefs;
      const skin = FM.helpers.skinById(p.skin);
      const resolved = FM.resolveTheme(p.theme);
      const bg = skin ? skin.bg : resolved === "dark" ? "#0b1622" : "#f8fafc";
      const card = skin ? skin.card : resolved === "dark" ? "#111f2d" : "#ffffff";
      return `<div class="preview-phone ${resolved === "dark" ? "pv-dark" : "pv-light"}" style="--pv-accent:${currentAccentHex()};background:${bg}">
        <div class="p-head" style="background:${card}"><span>FindMate</span><span>${skin ? skin.label : resolved === "dark" ? "Dark" : "Light"}</span></div>
        <div class="p-body">
          <div class="p-stat" style="background:${card}"><span>House Keys</span><span>Kitchen</span></div>
          <div class="p-ring" aria-hidden="true"></div>
          <div class="p-btn">Find an item</div>
        </div>
      </div>`;
    }
    function themeCardHtml({ id, label, note, bg, card, accent, active: on }) {
      return `<button class="theme-card ${on ? "is-active" : ""}" data-theme-card="${id}" role="radio" aria-checked="${on}" style="--tc-bg:${bg};--tc-card:${card};--tc-accent:${accent}">
        <span class="tc-preview" style="background:${bg}"><span class="tc-side"></span><span class="tc-main"><span class="tc-bar accent"></span><span class="tc-bar"></span><span class="tc-bar short"></span><span class="tc-bar short"></span></span></span>
        <span class="tc-name">${escapeHTML(label)} ${icon("check")}</span>
        <span class="tc-note">${escapeHTML(note)}</span>
      </button>`;
    }

    function paint() {
      const p = FM.prefs;
      let content = "";

      if (active === "appearance") {
        const skin = FM.helpers.skinById(p.skin);
        const classicActive = !skin;
        content = `
          <div class="settings-grid">
            <div>
              <section class="setting-group">
                <h3>Theme</h3>
                <p class="group-sub">Nine complete looks — three classics plus six designer skins. Changes apply instantly across the site and app.</p>
                <div class="setting-body">
                  <div class="theme-grid" role="radiogroup" aria-label="Theme">
                    ${themeCardHtml({ id: "classic-light", label: "Classic Light", note: "The original airy look", bg: "#f8fafc", card: "#ffffff", accent: "#087f9b", active: classicActive && p.theme === "light" })}
                    ${themeCardHtml({ id: "classic-dark", label: "Classic Dark", note: "The original night look", bg: "#0b1622", card: "#111f2d", accent: "#0da5c4", active: classicActive && p.theme === "dark" })}
                    ${themeCardHtml({ id: "classic-system", label: "System", note: "Follows your device", bg: "linear-gradient(120deg,#f8fafc 50%,#0b1622 50%)", card: "#94a6ba", accent: "#087f9b", active: classicActive && p.theme === "system" })}
                    ${FM.helpers.SKINS.map((s) => themeCardHtml({ id: s.id, label: s.label, note: s.note, bg: s.bg, card: s.card, accent: s.accent, active: p.skin === s.id })).join("")}
                  </div>
                </div>
              </section>
              <section class="setting-group">
                <h3>Text size</h3>
                <p class="group-sub">Adjust text across the entire experience without breaking layouts.</p>
                <div class="setting-body">
                  <div class="segmented" role="group" aria-label="Text size">
                    ${[90, 100, 110, 120].map((v) => `<button data-font-opt="${v}" class="${p.fontScale === v ? "is-active" : ""}">${v === 90 ? "Small" : v === 100 ? "Default" : v === 110 ? "Large" : "Extra large"}</button>`).join("")}
                  </div>
                  <div class="font-preview" id="font-preview">Your keys were last detected in the hallway. <span class="muted">Signal is strong.</span></div>
                </div>
              </section>
              <section class="setting-group">
                <h3>Display &amp; motion</h3>
                <div class="setting-body switch-stack">
                  ${switchRow("highContrast", "High contrast", "Increase contrast of text, borders and focus states.")}
                  ${switchRow("reduceMotion", "Reduce motion", "Disable floating, radar sweep and pulsing animations.")}
                  ${switchRow("largeControls", "Large controls", "Increase tap targets and control sizes.")}
                  ${switchRow("simpleMode", "Simple Mode", "Reduce navigation and dashboard complexity.")}
                </div>
              </section>
            </div>
            <div>
              <section class="setting-group">
                <h3>Appearance preview</h3>
                <p class="group-sub">A live preview of your selected theme.</p>
                <div class="setting-body">
                  <div class="theme-preview">${themePreviewHtml()}</div>
                  <p class="preview-note">Every skin keeps text, focus and hover states readable. Your choice is saved on this device.</p>
                </div>
              </section>
              <section class="setting-group">
                <h3>Why themes matter</h3>
                <p class="group-sub">Appearance is an accessibility feature. Every theme keeps text, links, focus and hover states readable on its own ground.</p>
              </section>
            </div>
          </div>`;
      }

      if (active === "sound") {
        content = `
          <div class="settings-grid">
            <div>
              <section class="setting-group">
                <h3>Application sound</h3>
                <p class="group-sub">Interface feedback only. These options never control the physical tracker.</p>
                <div class="setting-body switch-stack">
                  ${switchRow("appSound", "Enable app sounds", "Turn all interface sound on or off.")}
                  ${switchRow("buttonSounds", "Button sounds", "A short tone when a control is pressed.", { disabled: !p.appSound })}
                  ${switchRow("notificationSounds", "Notification sounds", "Chimes for confirms and notifications.", { disabled: !p.appSound })}
                  <div class="range-row">
                    <div class="range-head"><label for="vol-range">App volume</label><span id="vol-value">${p.volume}%</span></div>
                    <input type="range" id="vol-range" min="0" max="100" step="5" value="${p.volume}" ${p.appSound ? "" : "disabled"} />
                  </div>
                  <button class="btn btn--ghost btn--sm" id="test-ui-sound" ${p.appSound ? "" : "disabled"}>${icon("sound")} Test interface sound</button>
                </div>
                <p class="settings-note">${icon("info")} Turning app sound off does <strong>not</strong> disable visual alerts, captions or vibration.</p>
              </section>
              <section class="setting-group">
                <h3>Voice guidance</h3>
                <div class="setting-body switch-stack">
                  ${switchRow("voiceGuidance", "Enable spoken instructions", "Speak actions and page guidance aloud.")}
                  ${switchRow("spokenProximity", "Spoken proximity", "Say the approximate distance while finding items.", { disabled: !p.voiceGuidance })}
                  <div class="field" style="margin-top:.6rem"><label for="voice-select">Voice</label><select class="select" id="voice-select" ${p.voiceGuidance ? "" : "disabled"}><option value="">System default</option></select></div>
                  <div class="range-row">
                    <div class="range-head"><label for="voice-rate">Speaking rate</label><span id="rate-value">${p.voiceRate.toFixed(1)}×</span></div>
                    <input type="range" id="voice-rate" min="0.7" max="1.5" step="0.1" value="${p.voiceRate}" ${p.voiceGuidance ? "" : "disabled"} />
                  </div>
                  <button class="btn btn--ghost btn--sm" id="test-voice-engine">${icon("mic")} Test voice guidance</button>
                </div>
              </section>
              <section class="setting-group">
                <h3>Tracker sound (simulated)</h3>
                <p class="group-sub">Independent from app sounds. Represents the physical tracker’s speaker.</p>
                <div class="setting-body switch-stack">
                  ${switchRow("trackerSound", "Allow tracker ringing", "Enable the simulated tracker speaker.")}
                  <div class="range-row">
                    <div class="range-head"><label for="tracker-vol">Tracker alert volume</label><span id="tracker-vol-value">${p.trackerVolume}%</span></div>
                    <input type="range" id="tracker-vol" min="0" max="100" step="5" value="${p.trackerVolume}" ${p.trackerSound ? "" : "disabled"} />
                  </div>
                  <div class="field"><label for="tracker-pattern">Alert pattern</label>
                    <select class="select" id="tracker-pattern" ${p.trackerSound ? "" : "disabled"}>
                      ${TRACKER_PATTERNS.map((t) => `<option value="${t.id}" ${p.trackerPattern === t.id ? "selected" : ""}>${t.label}</option>`).join("")}
                    </select>
                  </div>
                  <button class="btn btn--ghost btn--sm" id="test-tracker" ${p.trackerSound ? "" : "disabled"}>${icon("flash")} Test tracker alert</button>
                </div>
              </section>
            </div>
            <div>
              <section class="setting-group">
                <h3>Notifications &amp; alerts</h3>
                <p class="group-sub">Visual feedback is always available, even with all sound disabled.</p>
                <div class="setting-body switch-stack">
                  ${switchRow("visualNotifications", "Visual notifications", "Show toast messages for actions and alerts.")}
                  ${switchRow("flashAlerts", "Flashing alerts", "Flash the screen when an object is found. Avoid if photosensitive.")}
                  ${switchRow("vibration", "Vibration", "Vibrate on supported devices.")}
                </div>
              </section>
              <section class="setting-group">
                <h3>Finding notifications</h3>
                <div class="setting-body switch-stack">
                  ${switchRow("findNotifications", "Finding result notifications", "Confirm when an object is found or a search stops.")}
                  ${switchRow("lowBatteryAlerts", "Low battery alerts", "Warn when a tracker falls below 20%.")}
                  ${switchRow("disconnectAlerts", "Disconnected device alerts", "Warn when a tracker goes offline.")}
                </div>
              </section>
              <p class="settings-note">${icon("info")} These preferences are saved on this device and persist after refreshing.</p>
            </div>
          </div>`;
      }

      if (active === "accessibility") {
        content = `
          <div class="settings-grid">
            <div>
              <section class="setting-group">
                <h3>Support profiles</h3>
                <p class="group-sub">Quickly turn on defaults for different needs. You can combine any of these.</p>
                <div class="setting-body switch-stack">
                  ${switchRow("blindLowVision", "Blind or low vision support", "Voice guidance, spoken proximity and stronger contrast.")}
                  ${switchRow("deafHardOfHearing", "Deaf or hard-of-hearing support", "Visual alerts, captions and vibration.")}
                  ${switchRow("nonSpeaking", "Non-speaking support", "Large controls and text-based commands.")}
                  ${switchRow("simpleMode", "Simple Mode", "Reduce interface complexity.")}
                </div>
              </section>
              <section class="setting-group">
                <h3>Display &amp; interaction</h3>
                <div class="setting-body switch-stack">
                  ${switchRow("highContrast", "High contrast", "Stronger text and border contrast.")}
                  ${switchRow("reduceMotion", "Reduce motion", "Disable decorative animation.")}
                  ${switchRow("largeControls", "Large controls", "Bigger buttons, inputs and switches.")}
                  ${switchRow("captions", "Captions", "Show written captions for spoken guidance.")}
                </div>
              </section>
              <a class="link-card" href="#/accessibility"><span class="stat-icon">${icon("accessibility")}</span><div><strong>Open the full accessibility centre</strong><span>Test voice, captions, flashing alerts and text commands.</span></div>${icon("arrow-right")}</a>
            </div>
            <div>
              <section class="setting-group">
                <h3>Screen-reader preferences</h3>
                <p class="group-sub">FindMate uses semantic landmarks, labelled controls and live regions. Proximity states and results are announced automatically.</p>
                <div class="setting-body">
                  <span class="badge badge--ok">${icon("check")} Live status regions enabled</span>
                  <p class="settings-note" style="margin-top:.8rem">${icon("info")} For the best experience, use a modern screen reader with your browser. Voice output uses your browser’s speech synthesis.</p>
                  <a class="btn btn--ghost btn--sm" href="#/accessibility" style="margin-top:.5rem">${icon("mic")} Test accessibility features</a>
                </div>
              </section>
              <section class="setting-group">
                <h3>Quick summary</h3>
                <p class="group-sub">Your current combination of preferences.</p>
                <div class="setting-body">
                  <p class="hint">${[
                    p.voiceGuidance && "Voice guidance",
                    p.spokenProximity && "Spoken proximity",
                    p.captions && "Captions",
                    p.flashAlerts && "Flashing alerts",
                    p.vibration && "Vibration",
                    p.largeControls && "Large controls",
                    p.simpleMode && "Simple Mode",
                    p.highContrast && "High contrast"
                  ].filter(Boolean).join(" · ") || "Standard defaults"}</p>
                </div>
              </section>
            </div>
          </div>`;
      }

      if (active === "devices") {
        const devices = FM.state().devices;
        const st = FM.state();
        let divaRaw = "";
        try { divaRaw = localStorage.getItem("findmate.diva.v1") || ""; } catch (e) {}
        let divaCount = 0;
        try { divaCount = (JSON.parse(divaRaw || "[]") || []).length; } catch (e) {}
        let mainRaw = "";
        try { mainRaw = localStorage.getItem("findmate.v1") || ""; } catch (e) {}
        const bytes = mainRaw.length + divaRaw.length;
        const storageLabel = bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";
        content = `
          <section class="setting-group">
            <h3>Connected devices</h3>
            <p class="group-sub">All trackers are simulated demonstration devices.</p>
            <div class="setting-body device-mini-list">
              ${devices.length
                ? devices.map((d) => `<div class="device-mini"><img src="${DEVICE_IMG}" alt="" /><strong>${escapeHTML(d.name)}</strong><span>${d.status === "connected" ? "Online" : "Offline"} · ${d.battery}%</span><span class="badge ${d.status === "connected" ? "badge--ok" : "badge--danger"}">${d.status === "connected" ? "Connected" : "Offline"}</span></div>`).join("")
                : `<p class="hint">No devices yet. Add one from the Devices page.</p>`}
            </div>
            <div class="preview-actions"><a class="btn btn--sm" href="#/devices">${icon("tracker")} Manage devices</a><a class="btn btn--ghost btn--sm" href="#/devices">${icon("plus")} Add device</a></div>
          </section>
          <section class="setting-group">
            <h3>Connection preferences</h3>
            <div class="setting-body switch-stack">
              ${switchRow("lowBatteryAlerts", "Low battery alerts", "Notify when a tracker drops below 20%.")}
              ${switchRow("disconnectAlerts", "Disconnected device alerts", "Notify when a tracker loses connection.")}
            </div>
          </section>
          <section class="setting-group">
            <h3>This device</h3>
            <p class="group-sub">What this browser holds so FindMate keeps working without a connection.</p>
            <div class="setting-body device-tiles">
              <div class="device-tile"><span>Saved items</span><strong>${st.objects.length}</strong></div>
              <div class="device-tile"><span>Paired trackers</span><strong>${devices.length}</strong></div>
              <div class="device-tile"><span>DIVA messages saved here</span><strong>${divaCount}</strong></div>
              <div class="device-tile"><span>Storage used</span><strong>${storageLabel}</strong></div>
            </div>
            <div class="preview-actions">
              <button class="btn btn--ghost btn--sm" id="clear-diva" ${divaCount ? "" : "disabled"}>${icon("trash")} Clear saved DIVA answers</button>
              <a class="btn btn--ghost btn--sm" href="#/onboarding">${icon("reset")} Replay setup</a>
            </div>
            <p class="hint">Signed in as ${escapeHTML(st.user.email)}. Offline copies stay on this device until you reset the demo data.</p>
          </section>`;
      }

      if (active === "account") {
        const st = FM.state();
        const guest = FM.auth.mode() === "guest";
        const finds = st.activity.filter((a) => a.result === "found").length;
        const successRate = st.activity.length ? Math.round((finds / st.activity.length) * 100) : null;
        const memberSince = st.auth.createdAt ? FM.helpers.fmtDate(st.auth.createdAt) : null;
        content = `
          <div class="profile-identity">
            <button type="button" class="profile-avatar" id="avatar-change" aria-label="View or adjust your profile photo">
              ${st.user.avatar ? `<img src="${st.user.avatar}" alt="" />` : `<span>${initials()}</span>`}
              <span class="avatar-veil">${icon("camera")}<span>Edit</span></span>
            </button>
            <div class="profile-id-copy">
              <p class="eyebrow">Account holder</p>
              <h3>${escapeHTML(st.user.name)}</h3>
              <div class="profile-email">${escapeHTML(st.user.email)}</div>
              <div class="profile-badges">
                <span class="badge ${guest ? "badge--muted" : "badge--ok"}">${icon(guest ? "user" : "shield")} ${guest ? "Guest session" : "Local account"}</span>
                ${memberSince ? `<span class="badge badge--muted">${icon("history")} Since ${memberSince}</span>` : ""}
                <span class="badge badge--muted">${icon("info")} Demo profile</span>
              </div>
            </div>
            <div class="profile-id-actions">
              <button class="btn btn--ghost btn--sm" id="avatar-upload-btn">${icon("camera")} ${st.user.avatar ? "Choose photo" : "Add photo"}</button>
              ${st.user.avatar ? `<button class="btn btn--ghost btn--sm" id="avatar-remove" style="color:var(--danger)">${icon("trash")} Remove</button>` : ""}
              <span class="hint">JPG, PNG or WebP, up to 8 MB. You can zoom and reposition the photo before saving.</span>
            </div>
            <input type="file" id="avatar-file" accept="image/png,image/jpeg,image/webp" hidden />
          </div>
          <div class="settings-grid">
            <div>
              <section class="setting-group">
                <h3>Your details</h3>
                <p class="group-sub">Keep the name and phone number on your account current. Your email identifies this local account.</p>
                <form id="profile-form" class="setting-body">
                  <div class="form-grid">
                    <div class="field"><label for="profile-name">Display name</label><input class="input" id="profile-name" maxlength="40" value="${escapeHTML(st.user.name)}" required /></div>
                    <div class="field"><label for="profile-email">Email address</label><input class="input" id="profile-email" type="email" value="${escapeHTML(st.user.email)}" disabled /><span class="hint">Your sign-in identity. Create a new account to use a different email.</span></div>
                    <div class="field"><label for="profile-phone">Phone number</label><input class="input" id="profile-phone" type="tel" value="${escapeHTML(st.user.phone || "")}" autocomplete="tel" /><span class="hint">Optional. Kept on this device only.</span></div>
                  </div>
                  <button class="btn btn--sm" type="submit" style="margin-top:.8rem">Save details</button>
                </form>
              </section>
              <section class="setting-group">
                <h3>Privacy</h3>
                <p class="group-sub">Your objects, history, preferences and account details stay in this browser’s local storage. The password is kept only as a salted hash. DIVA conversations are also stored locally; only the messages you send to DIVA reach the AI service.</p>
                <div class="preview-actions"><button class="btn btn--ghost btn--sm" id="privacy-btn">${icon("lock")} Read privacy note</button></div>
              </section>
            </div>
            <div>
              <section class="setting-group">
                <h3>Account summary</h3>
                <p class="group-sub">The record behind your sign-in.</p>
                <div class="setting-body profile-stats">
                  <div class="profile-stat-row"><span>Account type</span><strong>${guest ? "Guest session" : "Local account"}</strong></div>
                  <div class="profile-stat-row"><span>Status</span><strong><span class="badge badge--ok">Active</span></strong></div>
                  <div class="profile-stat-row"><span>Last sign-in</span><strong>${st.auth.lastLoginAt ? escapeHTML(FM.helpers.timeAgo(st.auth.lastLoginAt)) : "—"}</strong></div>
                  ${memberSince ? `<div class="profile-stat-row"><span>Member since</span><strong>${memberSince}</strong></div>` : ""}
                </div>
              </section>
              <section class="setting-group">
                <h3>Your FindMate</h3>
                <p class="group-sub">A snapshot of this workspace.</p>
                <div class="setting-body profile-stats">
                  <div class="profile-stat-row"><span>Registered items</span><strong>${st.objects.length}</strong></div>
                  <div class="profile-stat-row"><span>Trackers</span><strong>${st.devices.length}</strong></div>
                  <div class="profile-stat-row"><span>Successful finds</span><strong>${finds}</strong></div>
                  <div class="profile-stat-row"><span>Find success rate</span><strong>${successRate == null ? "—" : successRate + "%"}</strong></div>
                  <div class="profile-stat-row"><span>Searches logged</span><strong>${st.activity.length}</strong></div>
                </div>
              </section>
              <section class="setting-group">
                <h3>Language &amp; DIVA</h3>
                <p class="group-sub">The interface is English. DIVA, your AI assistant, understands and replies in English, French, Spanish, Chinese, Krio and more — by text or voice.</p>
                <div class="preview-actions"><a class="btn btn--ghost btn--sm" href="#/diva">${icon("sparkle")} Talk to DIVA</a></div>
              </section>
              <section class="setting-group">
                <h3>Help &amp; support</h3>
                <div class="setting-body" style="display:grid;gap:.5rem">
                  <a class="link-card" href="#/accessibility"><span class="stat-icon">${icon("accessibility")}</span><div><strong>Accessibility centre</strong><span>Test and combine support options.</span></div>${icon("arrow-right")}</a>
                  <a class="link-card" href="#/onboarding"><span class="stat-icon">${icon("reset")}</span><div><strong>Replay setup</strong><span>Walk through onboarding again.</span></div>${icon("arrow-right")}</a>
                  <a class="link-card" href="#/diva"><span class="stat-icon">${icon("sparkle")}</span><div><strong>Ask DIVA</strong><span>Find anything or jump to a screen.</span></div>${icon("arrow-right")}</a>
                  <button class="link-card" data-tour-start style="text-align:left;font:inherit;cursor:pointer"><span class="stat-icon">${icon("help")}</span><div><strong>Take the guided tour</strong><span>A spotlight walk through every screen.</span></div>${icon("arrow-right")}</button>
                  <button class="link-card" data-feedback-open style="text-align:left;font:inherit;cursor:pointer"><span class="stat-icon">${icon("chat")}</span><div><strong>Share feedback</strong><span>Rate the design and tell us what to change.</span></div>${icon("arrow-right")}</button>
                  <button class="link-card" data-feedback-inbox style="text-align:left;font:inherit;cursor:pointer"><span class="stat-icon">${icon("star")}</span><div><strong>Your feedback</strong><span>Review, export or delete saved responses.</span></div>${icon("arrow-right")}</button>
                  <button class="link-card" id="help-btn" style="text-align:left;font:inherit;cursor:pointer"><span class="stat-icon">${icon("help")}</span><div><strong>Help centre</strong><span>Answers about setup, trackers and privacy.</span></div>${icon("arrow-right")}</button>
                </div>
              </section>
              <section class="setting-group">
                <h3>Demo data</h3>
                <p class="group-sub">Reset objects, devices, history and preferences to the original demo.</p>
                <button class="btn btn--ghost btn--sm" id="reset-demo" style="color:var(--danger)">${icon("reset")} Reset demo data</button>
              </section>
              <p class="settings-note">${icon("info")} FindMate demo · version 1.1 · simulated tracking only</p>
            </div>
          </div>`;
      }

      if (active === "security") {
        const st = FM.state();
        const guest = FM.auth.mode() === "guest";
        content = `
          <div class="settings-grid">
            <div>
              <section class="setting-group">
                <div class="security-head">
                  <div>
                    <h3>Password</h3>
                    <p class="group-sub">${guest
                      ? "You’re exploring as a guest. Create a local account to protect this workspace with a password."
                      : "Choose a password you do not use on another site. Your current password is required before a change is saved."}</p>
                  </div>
                  <span class="security-mark" aria-hidden="true">${icon("lock")}</span>
                </div>
                ${guest
                  ? `<div class="preview-actions"><a class="btn btn--ghost btn--sm" href="#/auth?mode=signup">${icon("lock")} Create an account</a></div>`
                  : `<form id="password-form" class="setting-body">
                      <div class="field"><label for="pw-current">Current password</label><input class="input" id="pw-current" type="password" autocomplete="current-password" /></div>
                      <div class="form-grid">
                        <div class="field"><label for="pw-new">New password</label><input class="input" id="pw-new" type="password" minlength="8" autocomplete="new-password" /></div>
                        <div class="field"><label for="pw-confirm">Confirm new password</label><input class="input" id="pw-confirm" type="password" minlength="8" autocomplete="new-password" /></div>
                      </div>
                      <ul class="security-policy" aria-label="Password requirements">
                        <li>At least 8 characters</li>
                        <li>One uppercase letter</li>
                        <li>One lowercase letter</li>
                        <li>One number</li>
                      </ul>
                      <button class="btn btn--sm" type="submit" style="margin-top:.8rem">${icon("lock")} Update password</button>
                    </form>`}
              </section>
              <section class="setting-group">
                <h3>Session</h3>
                <div class="session-row">
                  <div class="session-copy">
                    <strong>${guest ? "Demo guest session" : "Local account"}</strong>
                    <span>${guest ? "You’re exploring FindMate without an account. Everything is still stored in this browser." : "Signed in as " + escapeHTML(st.user.email) + " on this device."}</span>
                  </div>
                  <button class="btn btn--ghost btn--sm" id="signout-btn">${icon("logout")} Sign out</button>
                </div>
                <p class="group-sub">Signing out returns you to the local sign-in screen. Your demo data stays on this device until you reset it.</p>
              </section>
            </div>
            <div>
              <section class="setting-group">
                <h3>Account protection</h3>
                <p class="group-sub">How this sign-in is currently protected.</p>
                <div class="setting-body profile-stats">
                  <div class="profile-stat-row"><span>Account status</span><strong><span class="badge ${guest ? "badge--muted" : "badge--ok"}">${guest ? "Guest" : "Active"}</span></strong></div>
                  <div class="profile-stat-row"><span>Last sign-in</span><strong>${st.auth.lastLoginAt ? escapeHTML(FM.helpers.timeAgo(st.auth.lastLoginAt)) : "—"}</strong></div>
                  <div class="profile-stat-row"><span>Email</span><strong>${escapeHTML(st.user.email)}</strong></div>
                  <div class="profile-stat-row"><span>Access level</span><strong>${guest ? "Guest session" : "Local account"}</strong></div>
                </div>
              </section>
              <section class="setting-group">
                <h3>Stay secure</h3>
                <ul class="security-note-list">
                  <li><span aria-hidden="true">01</span><p>Your password is stored only as a salted hash in this browser — never as plain text.</p></li>
                  <li><span aria-hidden="true">02</span><p>Removing a photo, resetting data or signing out always asks for confirmation first.</p></li>
                  <li><span aria-hidden="true">03</span><p>Only this device holds your account. Clearing browser storage removes it completely.</p></li>
                </ul>
              </section>
            </div>
          </div>`;
      }

      el.innerHTML = `
        ${FM.ui.pageHead("Settings", "Preferences are saved automatically and persist after refresh.")}
        <div class="settings-tabs" role="tablist" aria-label="Settings sections">
          ${tabs.map((t) => `<button class="settings-tab ${active === t.id ? "is-active" : ""}" data-tab="${t.id}" role="tab" aria-selected="${active === t.id}">${t.label}</button>`).join("")}
        </div>
        ${content}`;
      FM.hydrateIcons(el);
      bind();
    }

    function initials() {
      const n = FM.state().user.name.trim().split(/\s+/);
      return ((n[0] || "F")[0] + (n[1] || "")[0] || "").toUpperCase();
    }

    function bind() {
      $$("[data-tab]", el).forEach((b) =>
        b.addEventListener("click", () => {
          location.hash = `#/settings?tab=${b.dataset.tab}`;
        })
      );
      $$("[data-pref]", el).forEach((input) =>
        input.addEventListener("change", () => {
          const key = input.dataset.pref;
          FM.setPref(key, input.checked);
          FM.srStatus(`${key} updated.`);
          if (key === "appSound") {
            FM.toast(
              input.checked ? "App sounds on" : "App sounds off",
              "info",
              input.checked ? "Interface sounds are enabled." : "Visual alerts and captions stay on."
            );
            paint();
          } else if (key === "flashAlerts" && input.checked) {
            FM.toast("Flashing alerts on", "warn", "Avoid this option if flashing images affect you.");
          } else if (key === "simpleMode") {
            FM.toast(input.checked ? "Simple Mode on" : "Simple Mode off", "info");
          } else if (key === "trackerSound") {
            paint();
          } else if (key === "voiceGuidance") {
            paint();
            if (input.checked) {
              FM.voice.speak("Voice guidance is on.", { force: true });
            }
          } else if (key === "highContrast" || key === "reduceMotion" || key === "largeControls" || key === "captions" || key === "spokenProximity") {
            /* applied globally by FM.setPref — no re-render needed */
          }
        })
      );

      /* appearance */
      $$("[data-theme-card]", el).forEach((b) =>
        b.addEventListener("click", () => {
          const id = b.dataset.themeCard;
          if (id === "classic-light") { FM.setPref("skin", "classic"); FM.setPref("theme", "light"); }
          else if (id === "classic-dark") { FM.setPref("skin", "classic"); FM.setPref("theme", "dark"); }
          else if (id === "classic-system") { FM.setPref("skin", "classic"); FM.setPref("theme", "system"); }
          else { FM.setPref("skin", id); }
          const skin = FM.helpers.skinById(id);
          FM.toast("Theme applied", "success", skin ? `${skin.label} is now active.` : "Classic theme updated.");
          FM.srStatus("Theme updated.");
          paint();
        })
      );
      $$("[data-font-opt]", el).forEach((b) =>
        b.addEventListener("click", () => {
          FM.setPref("fontScale", Number(b.dataset.fontOpt));
          FM.srStatus(`Text size set to ${b.dataset.fontOpt} percent.`);
          paint();
        })
      );

      /* sound */
      const vol = $("#vol-range", el);
      if (vol) {
        vol.addEventListener("input", () => {
          $("#vol-value", el).textContent = vol.value + "%";
        });
        vol.addEventListener("change", () => FM.setPref("volume", Number(vol.value)));
      }
      const testUI = $("#test-ui-sound", el);
      if (testUI) testUI.addEventListener("click", () => {
        FM.sound.notify();
        FM.toast("Interface sound played", "info");
      });
      const voiceSel = $("#voice-select", el);
      if (voiceSel) {
        const voices = FM.voice.voices();
        voiceSel.innerHTML = `<option value="">System default</option>` + voices.map((v) => `<option value="${escapeHTML(v.name)}" ${v.name === FM.prefs.voiceName ? "selected" : ""}>${escapeHTML(v.name)}</option>`).join("");
        voiceSel.addEventListener("change", () => {
          FM.setPref("voiceName", voiceSel.value);
          FM.srStatus("Voice updated.");
        });
      }
      const rate = $("#voice-rate", el);
      if (rate) {
        rate.addEventListener("input", () => {
          $("#rate-value", el).textContent = Number(rate.value).toFixed(1) + "×";
        });
        rate.addEventListener("change", () => FM.setPref("voiceRate", Number(rate.value)));
      }
      const testVoice = $("#test-voice-engine", el);
      if (testVoice) testVoice.addEventListener("click", () => {
        if (!FM.voice.supported()) {
          FM.toast("This browser doesn’t support speech synthesis.", "warn");
          return;
        }
        FM.setPref("voiceGuidance", true);
        const ok = FM.voice.speak("This is how FindMate will guide you. Your wallet is very close, about one metre away.", { force: true });
        if (ok) FM.toast("Playing voice sample", "info");
        paint();
      });
      const tvol = $("#tracker-vol", el);
      if (tvol) {
        tvol.addEventListener("input", () => {
          $("#tracker-vol-value", el).textContent = tvol.value + "%";
        });
        tvol.addEventListener("change", () => FM.setPref("trackerVolume", Number(tvol.value)));
      }
      const pattern = $("#tracker-pattern", el);
      if (pattern) pattern.addEventListener("change", () => {
        FM.setPref("trackerPattern", pattern.value);
        FM.sound.tracker(pattern.value);
        FM.srStatus("Tracker alert pattern updated.");
      });
      const testTracker = $("#test-tracker", el);
      if (testTracker) testTracker.addEventListener("click", () => {
        FM.sound.tracker(FM.prefs.trackerPattern);
        FM.toast("Tracker alert played", "info", "Simulated speaker only.");
      });

      /* account */
      const profile = $("#profile-form", el);
      if (profile) {
        profile.addEventListener("submit", (e) => {
          e.preventDefault();
          const name = $("#profile-name", el).value.trim();
          const phone = $("#profile-phone", el).value.trim();
          if (!name) {
            FM.toast("A display name is required.", "warn");
            return;
          }
          FM.setState({ user: { ...FM.state().user, name, phone } });
          FM.toast("Details saved", "success", `Hello, ${name.split(" ")[0]}.`);
          paint();
        });
      }
      const avatarFile = $("#avatar-file", el);
      const avatarTriggers = [$("#avatar-change", el), $("#avatar-upload-btn", el)].filter(Boolean);
      if (avatarFile) {
        avatarTriggers.forEach((b) => b.addEventListener("click", () => avatarFile.click()));
        avatarFile.addEventListener("change", () => {
          const file = avatarFile.files && avatarFile.files[0];
          avatarFile.value = "";
          if (!file) return;
          if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
            FM.toast("Use a PNG, JPG or WebP image.", "warn");
            return;
          }
          if (file.size > 8 * 1024 * 1024) {
            FM.toast("That image is over 8 MB. Choose a smaller one.", "warn");
            return;
          }
          openAvatarEditor(file, (dataUrl) => {
            FM.setState({ user: { ...FM.state().user, avatar: dataUrl } });
            FM.toast("Photo updated", "success", "Looking good.");
            paint();
          });
        });
      }
      const avatarRemove = $("#avatar-remove", el);
      if (avatarRemove) avatarRemove.addEventListener("click", async () => {
        const ok = await FM.confirm({ title: "Remove profile photo?", message: "Your initials will be shown instead.", confirmLabel: "Remove photo", danger: true });
        if (!ok) return;
        FM.setState({ user: { ...FM.state().user, avatar: "" } });
        FM.toast("Photo removed", "info");
        paint();
      });
      const pwForm = $("#password-form", el);
      if (pwForm) pwForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const current = $("#pw-current", el).value;
        const next = $("#pw-new", el).value;
        const confirm = $("#pw-confirm", el).value;
        if (next !== confirm) {
          FM.toast("The new passwords don’t match.", "warn");
          return;
        }
        const res = await FM.auth.changePassword({ current, next });
        if (!res.ok) {
          FM.toast(res.error, "error");
          return;
        }
        FM.toast("Password updated", "success", "Use the new password next time you sign in.");
        paint();
      });
      const signout = $("#signout-btn", el);
      if (signout) signout.addEventListener("click", async () => {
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
      const help = $("#help-btn", el);
      if (help) help.addEventListener("click", () => openHelp());
      const clearDiva = $("#clear-diva", el);
      if (clearDiva) clearDiva.addEventListener("click", async () => {
        const ok = await FM.confirm({
          title: "Clear saved DIVA answers?",
          message: "The conversation saved on this device will be removed. Your items, trackers and preferences are not changed.",
          confirmLabel: "Clear answers",
          danger: true
        });
        if (!ok) return;
        try { localStorage.removeItem("findmate.diva.v1"); } catch (e) {}
        FM.toast("DIVA history cleared", "info", "The next chat starts fresh.");
        paint();
      });
      const privacy = $("#privacy-btn", el);
      if (privacy) privacy.addEventListener("click", () => openPrivacy());
      const reset = $("#reset-demo", el);
      if (reset) reset.addEventListener("click", async () => {
        const ok = await FM.confirm({
          title: "Reset all demo data?",
          message: "Objects, devices, activity, profile and every preference will return to their original demo values. This cannot be undone.",
          confirmLabel: "Reset everything",
          danger: true
        });
        if (!ok) return;
        FM.resetAll();
        FM.toast("Demo reset", "success", "Everything is back to the original demonstration data.");
        location.hash = "#/onboarding";
      });
    }

    function openAvatarEditor(file, onSave) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const m = FM.openModal(
          `<div class="modal-head"><div><h2>Adjust your photo</h2><p>Drag to reposition, zoom to fit the circle.</p></div>
            <button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
          <div class="modal-body">
            <div class="avatar-editor-stage" id="avatar-stage" tabindex="0" aria-label="Photo position. Drag or use arrow keys.">
              <canvas id="avatar-canvas" width="640" height="640"></canvas>
            </div>
            <div class="avatar-editor-controls">
              <span class="hint">Zoom</span>
              <input type="range" id="avatar-zoom" min="1" max="3" step="0.02" value="1" aria-label="Zoom photo" />
            </div>
            <div class="modal-actions">
              <button class="btn btn--ghost" data-close>Cancel</button>
              <button class="btn" id="avatar-save">${icon("check")} Save photo</button>
            </div>
          </div>`,
          { onClose: () => URL.revokeObjectURL(url) }
        );
        const canvas = $("#avatar-canvas", m.el);
        const ctx = canvas.getContext("2d");
        const stage = $("#avatar-stage", m.el);
        const base = Math.max(640 / img.width, 640 / img.height);
        let zoom = 1, ox = 0, oy = 0;
        function draw() {
          const s = base * zoom;
          const w = img.width * s, h = img.height * s;
          const maxX = (w - 640) / 2, maxY = (h - 640) / 2;
          ox = Math.max(-maxX, Math.min(maxX, ox));
          oy = Math.max(-maxY, Math.min(maxY, oy));
          ctx.fillStyle = "#0b1622";
          ctx.fillRect(0, 0, 640, 640);
          ctx.drawImage(img, (640 - w) / 2 + ox, (640 - h) / 2 + oy, w, h);
        }
        draw();
        let dragging = false, px = 0, py = 0;
        stage.addEventListener("pointerdown", (e) => {
          dragging = true; px = e.clientX; py = e.clientY;
          stage.setPointerCapture(e.pointerId);
        });
        stage.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          const k = 640 / stage.getBoundingClientRect().width;
          ox += (e.clientX - px) * k;
          oy += (e.clientY - py) * k;
          px = e.clientX; py = e.clientY;
          draw();
        });
        stage.addEventListener("pointerup", () => { dragging = false; });
        stage.addEventListener("keydown", (e) => {
          const step = 14;
          if (e.key === "ArrowLeft") { ox -= step; draw(); e.preventDefault(); }
          else if (e.key === "ArrowRight") { ox += step; draw(); e.preventDefault(); }
          else if (e.key === "ArrowUp") { oy -= step; draw(); e.preventDefault(); }
          else if (e.key === "ArrowDown") { oy += step; draw(); e.preventDefault(); }
        });
        $("#avatar-zoom", m.el).addEventListener("input", (e) => {
          zoom = Number(e.target.value);
          draw();
        });
        $("#avatar-save", m.el).addEventListener("click", () => {
          const out = document.createElement("canvas");
          out.width = 256; out.height = 256;
          out.getContext("2d").drawImage(canvas, 0, 0, 256, 256);
          onSave(out.toDataURL("image/jpeg", 0.85));
          m.close();
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        FM.toast("Couldn’t read that image file.", "error");
      };
      img.src = url;
    }

    function openHelp() {
      FM.openModal(
        `<div class="modal-head"><div><h2>Help centre</h2><p>Guides for this demonstration</p></div>${closeBtn()}</div>
         <div class="modal-body">
           <div class="link-card"><span class="stat-icon">${icon("tracker")}</span><div><strong>Setting up a tracker</strong><span>Open Devices → Add device to simulate pairing, then assign it from My Items.</span></div></div>
           <div class="link-card"><span class="stat-icon">${icon("radar")}</span><div><strong>Finding an object</strong><span>Open Find an Item, select an object and press Start Finding. Proximity is simulated in four states.</span></div></div>
           <div class="link-card"><span class="stat-icon">${icon("accessibility")}</span><div><strong>Accessibility</strong><span>Visit the Accessibility centre to combine voice, captions, visual alerts and Simple Mode.</span></div></div>
           <a class="link-card" href="#/diva" data-close style="width:100%"><span class="stat-icon">${icon("sparkle")}</span><div><strong>Ask DIVA</strong><span>Describe what you need and DIVA will answer or take you there.</span></div>${icon("arrow-right")}</a>
           <p class="hint">This is a student HCI prototype. Support requests are not monitored, but every feature in this help centre is interactive.</p>
           <div class="modal-actions"><button class="btn btn--ghost" data-close>Close</button><a class="btn" href="#/accessibility" data-close>Open accessibility ${icon("arrow-right")}</a></div>
         </div>`
      );
    }
    function openPrivacy() {
      FM.openModal(
        `<div class="modal-head"><div><h2>Privacy</h2><p>Local-first demonstration</p></div>${closeBtn()}</div>
         <div class="modal-body">
           <p class="hint" style="font-size:.88rem;line-height:1.7">All objects, devices, history, preferences and account details are stored in your browser’s local storage under <code>findmate.v1</code>. The demo password is kept only as a salted hash. No data leaves this device and no real location information is collected.</p>
           <p class="hint" style="font-size:.88rem;line-height:1.7">Tracker readings, sounds and connections on this site are simulations for an academic HCI project. Clearing browser storage or resetting demo data removes everything.</p>
           <div class="modal-actions"><button class="btn" data-close>Understood</button></div>
         </div>`
      );
    }

    paint();
  };
})();
