/* FindMate app views — onboarding, dashboard, items, find */
(function () {
  "use strict";
  const FM = window.FM;
  const {
    $, $$, icon, escapeHTML, uid, catImg, catLabel, deviceFor, deviceName,
    objectStatus, statusMeta, objBattery, needsAttention, addActivity, fmtTime,
    timeAgo, greeting, firstName, batteryMeta, objImg, ROOMS, CATEGORIES, DEVICE_IMG
  } = FM.helpers;

  const views = (window.FM.views = window.FM.views || {});

  /* ---------------- shared UI helpers ---------------- */
  function batteryPill(level) {
    if (level == null) return `<span class="battery-pill low" title="No tracker assigned">—</span>`;
    const cls = level <= 20 ? "low" : level <= 35 ? "mid" : "";
    return `<span class="battery-pill ${cls}">${icon("battery")} ${level}%</span>`;
  }
  function itemCard(obj, opts = {}) {
    const sm = statusMeta(objectStatus(obj));
    return `<article class="item-card">
      <div class="item-thumb">
        <img src="${objImg(obj)}" class="${obj.photo ? "item-photo" : ""}" alt="${escapeHTML(obj.photo ? obj.name : catLabel(obj.category))}" />
        <span class="badge ${sm.cls}">${sm.label}</span>
      </div>
      <div class="item-name"><strong>${escapeHTML(obj.name)}</strong><span>${catLabel(obj.category)}</span></div>
      <div class="item-meta">
        <span class="meta-left">${icon("pin")}<span>${escapeHTML(obj.room || "Room unknown")}</span></span>
        ${batteryPill(objBattery(obj))}
      </div>
      <div class="item-actions">
        <a class="btn btn--sm" href="#/find?id=${encodeURIComponent(obj.id)}">Find</a>
        ${opts.manage ? `<button class="icon-btn" data-edit="${obj.id}" aria-label="Manage ${escapeHTML(obj.name)}" title="Manage item">${icon("edit")}</button>` : ""}
        ${opts.select ? `<button class="btn btn--ghost btn--sm" data-pick="${obj.id}">Select</button>` : ""}
      </div>
    </article>`;
  }
  function emptyState({ iconName = "box", title, text, action = "" }) {
    return `<div class="empty">
      <span class="empty-icon">${icon(iconName)}</span>
      <strong>${escapeHTML(title)}</strong>
      <p>${escapeHTML(text)}</p>
      ${action}
    </div>`;
  }
  function pageHead(title, sub, actions = "") {
    return `<div class="page-head">
      <div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ""}
    </div>`;
  }
  function attentionReason(obj) {
    const d = deviceFor(obj);
    if (!d) return "No tracker assigned yet";
    if (d.status === "offline") return `${d.name} is offline · last seen in ${obj.room}`;
    if (d.battery <= 20) return `${d.name} battery is at ${d.battery}%`;
    return "Requires a quick check";
  }
  function deviceOptions(selectedId, allowNone = true, includeId = null) {
    const devices = FM.state().devices;
    let opts = allowNone ? `<option value="">No tracker</option>` : "";
    devices.forEach((d) => {
      const free = !d.objectId || d.id === includeId;
      if (!free) return;
      opts += `<option value="${d.id}" ${d.id === selectedId ? "selected" : ""}>${escapeHTML(d.name)} · ${d.battery}%</option>`;
    });
    return opts;
  }

  function openItemModal(obj, onDone) {
    const editing = !!obj;
    const m = FM.openModal(
      `<div class="modal-head"><div><h2>${editing ? "Manage item" : "Register a new item"}</h2>
        <p>${editing ? "Update details or remove this item from FindMate." : "Give it a name, choose a category and assign a tracker."}</p></div>
        <button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
      <form id="item-form" class="modal-body" novalidate>
        <div class="field">
          <label for="item-name">Item name</label>
          <input class="input" id="item-name" name="name" maxlength="48" required value="${editing ? escapeHTML(obj.name) : ""}" placeholder="e.g. House Keys" autofocus />
          <span class="form-error" data-error="name">Please give this item a name.</span>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="item-category">Category</label>
            <select class="select" id="item-category" name="category">
              ${CATEGORIES.map((c) => `<option value="${c.id}" ${editing ? (obj.category === c.id ? "selected" : "") : c.id === "keys" ? "selected" : ""}>${c.label}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="item-room">Usual room</label>
            <select class="select" id="item-room" name="room">
              ${ROOMS.map((r) => `<option value="${r}" ${editing && obj.room === r ? "selected" : ""}>${r}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field">
          <label for="item-device">Assigned tracker</label>
          <select class="select" id="item-device" name="device">
            ${deviceOptions(editing ? obj.deviceId : "", true, editing ? obj.deviceId : null)}
          </select>
          <span class="hint">Only unassigned trackers are listed. Manage trackers on the Devices page.</span>
        </div>
        <div class="onb-preview-card" style="margin-top: 0">
          <img id="item-preview" src="${editing ? objImg(obj) : catImg("keys")}" alt="" />
          <div><strong id="item-preview-title">${editing && obj.photo ? escapeHTML(obj.name) : catLabel(editing ? obj.category : "keys")}</strong><span id="item-preview-hint">${editing && obj.photo ? "Your photo is shown across FindMate." : "Add a photo of the real object, or keep the category icon."}</span>
            <div class="item-photo-actions">
              <button type="button" class="btn btn--ghost btn--sm" id="item-photo-btn">${icon("camera")} ${editing && obj.photo ? "Change photo" : "Add photo"}</button>
              ${editing && obj.photo ? `<button type="button" class="btn btn--ghost btn--sm" id="item-photo-remove">${icon("trash")} Remove</button>` : ""}
              <input type="file" id="item-photo-file" accept="image/png,image/jpeg,image/webp" hidden />
            </div>
          </div>
        </div>
        <div class="modal-actions">
          ${editing ? `<button type="button" class="btn btn--ghost" data-delete style="color: var(--danger)">${icon("trash")} Delete item</button>` : ""}
          <button type="button" class="btn btn--ghost" data-close>Cancel</button>
          <button type="submit" class="btn">${editing ? "Save changes" : "Register item"}</button>
        </div>
      </form>`,
      { wide: true }
    );
    const form = $("#item-form", m.el);
    const nameInput = $("#item-name", m.el);
    const categorySel = $("#item-category", m.el);
    let photo = editing && obj.photo ? obj.photo : "";

    function paintPreview() {
      $("#item-preview", m.el).src = photo || catImg(categorySel.value);
      $("#item-preview-title", m.el).textContent = photo ? nameInput.value.trim() || "Your photo" : catLabel(categorySel.value);
      $("#item-preview-hint", m.el).textContent = photo ? "Your photo is shown across FindMate." : "Add a photo of the real object, or keep the category icon.";
      $("#item-photo-btn", m.el).innerHTML = `${icon("camera")} ${photo ? "Change photo" : "Add photo"}`;
      let rm = $("#item-photo-remove", m.el);
      if (photo && !rm) {
        rm = document.createElement("button");
        rm.type = "button";
        rm.className = "btn btn--ghost btn--sm";
        rm.id = "item-photo-remove";
        rm.innerHTML = `${icon("trash")} Remove`;
        rm.addEventListener("click", removePhoto);
        $(".item-photo-actions", m.el).insertBefore(rm, $("#item-photo-file", m.el));
      } else if (!photo && rm) {
        rm.remove();
      }
      FM.hydrateIcons(m.el);
    }
    function removePhoto() {
      photo = "";
      paintPreview();
    }
    $("#item-photo-btn", m.el).addEventListener("click", () => $("#item-photo-file", m.el).click());
    const rmBtn = $("#item-photo-remove", m.el);
    if (rmBtn) rmBtn.addEventListener("click", removePhoto);
    $("#item-photo-file", m.el).addEventListener("change", (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
        FM.toast("Unsupported image", "warn", "Choose a PNG, JPEG or WebP photo.");
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        FM.toast("Photo too large", "warn", "Keep photos under 8 MB.");
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const ctx = c.getContext("2d");
        const s = Math.max(256 / img.width, 256 / img.height);
        ctx.drawImage(img, (256 - img.width * s) / 2, (256 - img.height * s) / 2, img.width * s, img.height * s);
        photo = c.toDataURL("image/jpeg", 0.85);
        paintPreview();
        FM.toast("Photo added", "success", "It will be saved with the item.");
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        FM.toast("Could not read that image", "warn");
      };
      img.src = url;
    });
    categorySel.addEventListener("change", () => {
      paintPreview();
    });
    nameInput.addEventListener("input", () => {
      nameInput.removeAttribute("aria-invalid");
      $('[data-error="name"]', m.el).classList.remove("is-visible");
    });
    if (editing) {
      $("[data-delete]", m.el).addEventListener("click", async () => {
        const ok = await FM.confirm({
          title: "Delete this item?",
          message: `“${obj.name}” will be removed from the dashboard. Its tracker becomes available to assign again. History entries are kept.`,
          confirmLabel: "Delete item",
          danger: true
        });
        if (!ok) return;
        const st = FM.state();
        const dev = st.devices.find((d) => d.id === obj.deviceId);
        if (dev) dev.objectId = null;
        st.objects = st.objects.filter((o) => o.id !== obj.id);
        FM.save();
        m.close();
        FM.toast("Item deleted", "success");
        if (onDone) onDone();
      });
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.setAttribute("aria-invalid", "true");
        $('[data-error="name"]', m.el).classList.add("is-visible");
        nameInput.focus();
        return;
      }
      const st = FM.state();
      const category = categorySel.value;
      const room = $("#item-room", m.el).value;
      const deviceId = $("#item-device", m.el).value;
      if (editing) {
        const oldDevice = st.devices.find((d) => d.id === obj.deviceId);
        if (oldDevice && oldDevice.id !== deviceId) oldDevice.objectId = null;
        const newDevice = st.devices.find((d) => d.id === deviceId);
        if (newDevice) newDevice.objectId = obj.id;
        Object.assign(obj, { name, category, room, deviceId, photo, lastSeen: room });
        FM.save();
        FM.toast("Item updated", "success");
      } else {
        const newObj = {
          id: uid("o"),
          name,
          category,
          room,
          deviceId,
          photo,
          battery: deviceId ? st.devices.find((d) => d.id === deviceId).battery : null,
          status: deviceId ? "connected" : "attention",
          lastSeen: room,
          addedAt: Date.now()
        };
        if (deviceId) {
          const dev = st.devices.find((d) => d.id === deviceId);
          if (dev) dev.objectId = newObj.id;
        }
        st.objects.push(newObj);
        FM.save();
        FM.toast("Item registered", "success", `${name} is ready to find`);
      }
      m.close();
      if (onDone) onDone();
    });
  }

  FM.ui = { itemCard, emptyState, pageHead, batteryPill, attentionReason, openItemModal };

  /* ============================================================
     Dashboard
     ============================================================ */
  views.dashboard = function (el) {
    const state = FM.state();
    const objects = state.objects;
    const devices = state.devices;
    const connectedCount = devices.filter((d) => d.status === "connected").length;
    const nearbyCount = objects.filter((o) => objectStatus(o) === "nearby").length;
    const attention = objects.filter(needsAttention);
    const recent = state.activity.slice(0, 4);
    const cats = ["all", ...Array.from(new Set(objects.map((o) => o.category)))];
    let filter = "all";
    let query = "";

    const hour = new Date().getHours();
    const daypart = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

    el.innerHTML = `
      ${pageHead(
        `${greeting()}, ${escapeHTML(firstName())}.`,
        `It’s a quiet ${daypart} — here’s where your things are.`,
        `<a class="btn btn--ghost" href="#/items">${icon("plus")} Add item</a>
         <a class="btn" href="#/find">${icon("radar")} Find an Item</a>`
      )}
      ${attention.length ? `<div class="banner"><span>${icon("alert")}</span><div><strong>${attention.length} item${attention.length > 1 ? "s" : ""} need${attention.length > 1 ? "" : "s"} attention.</strong> Check the tracker battery or connection before your next search.
        <div class="banner-actions"><a class="link-arrow" href="#/devices">Review devices ${icon("arrow-right")}</a></div></div></div>` : ""}
      <div class="stat-grid">
        <div class="stat-card"><span class="stat-icon">${icon("box")}</span><div><strong>${objects.length}</strong><span>Registered objects</span></div></div>
        <div class="stat-card"><span class="stat-icon">${icon("tracker")}</span><div><strong>${connectedCount}<span class="muted" style="display:inline;font-size:.8rem"> / ${devices.length}</span></strong><span>Trackers connected</span></div></div>
        <div class="stat-card"><span class="stat-icon">${icon("waves")}</span><div><strong>${nearbyCount || "—"}</strong><span>Reporting nearby</span></div></div>
        <div class="stat-card"><span class="stat-icon">${icon("alert")}</span><div><strong>${attention.length}</strong><span>Need attention</span></div></div>
      </div>
      <div class="dash-grid">
        <div class="dash-main">
          <section class="card" aria-labelledby="dash-items-title">
            <div class="card-head"><h3 id="dash-items-title">Your items</h3><a class="link-arrow" href="#/items">View all ${icon("arrow-right")}</a></div>
            <div class="toolbar">
              <label class="search-inline">${icon("search")}<input type="search" id="dash-search" placeholder="Search by name or room" aria-label="Search your items" /></label>
              <div class="chip-group" id="dash-filters">
                ${cats.map((c) => `<button class="filter-chip ${c === "all" ? "is-active" : ""}" data-cat="${c}">${c === "all" ? "All" : escapeHTML(catLabel(c))}</button>`).join("")}
              </div>
            </div>
            <div class="items-grid" id="dash-grid"></div>
          </section>
        </div>
        <aside class="dash-side">
          <section class="card" aria-labelledby="dash-attn-title">
            <div class="card-head"><h3 id="dash-attn-title">Needs attention</h3><span class="badge ${attention.length ? "badge--warn" : "badge--ok"}">${attention.length ? attention.length + " items" : "All good"}</span></div>
            ${attention.length
              ? `<div class="alert-list">${attention.slice(0, 4).map((o) => `<div class="alert-row"><img src="${objImg(o)}" alt="" /><div class="alert-copy"><strong>${escapeHTML(o.name)}</strong><span>${escapeHTML(attentionReason(o))}</span></div><a class="btn btn--ghost btn--sm" href="#/find?id=${o.id}">Find</a></div>`).join("")}</div>`
              : `<div class="empty" style="padding: 1.4rem 1rem; border: 0; background: transparent"><span class="empty-icon" style="background: var(--success-soft); color: var(--success)">${icon("check")}</span><strong>Everything is reporting in</strong><p>Batteries are healthy and all trackers are connected.</p></div>`}
          </section>
          <section class="card" aria-labelledby="dash-recent-title">
            <div class="card-head"><h3 id="dash-recent-title">Recent activity</h3><a class="link-arrow" href="#/activity">All ${icon("arrow-right")}</a></div>
            ${recent.length ? `<div class="activity-list">${recent.map((a) => `<div class="activity-item"><img src="${objImg(objects.find((o) => o.id === a.objectId) || { category: "keys" })}" alt="" /><div class="a-copy"><strong>${escapeHTML(a.name)}</strong><span>${a.result === "found" ? "Found" : "Stopped"} · ${escapeHTML(a.room || "")}</span></div><time datetime="${new Date(a.ts).toISOString()}">${timeAgo(a.ts)}</time></div>`).join("")}</div>` : `<p class="hint">No finds yet. Your search history will appear here.</p>`}
          </section>
          <section class="map-promo" aria-labelledby="map-promo-title">
            <div class="map-promo-copy">
              <h3 id="map-promo-title">${icon("map")} Home map</h3>
              <p>See every room at a glance and where your things were last detected.</p>
              <a class="btn btn--ghost btn--sm" href="#/map">Open the map ${icon("arrow-right")}</a>
            </div>
            <div class="map-promo-mini" aria-hidden="true">
              <span class="mp-room mp-a"></span><span class="mp-room mp-b"></span><span class="mp-room mp-c"></span><span class="mp-room mp-d"></span>
              <span class="mp-dot mp-dot--1"></span><span class="mp-dot mp-dot--2"></span><span class="mp-dot mp-dot--3"></span>
            </div>
          </section>
          <section class="quickfind" aria-labelledby="quickfind-title">
            <h3 id="quickfind-title">Misplaced something?</h3>
            <p>Start with one tap. FindMate will show how close you are and ring the tracker.</p>
            <a class="btn" href="#/find">${icon("radar")} Find an Item</a>
          </section>
        </aside>
      </div>`;

    function paintGrid() {
      const list = objects.filter((o) => {
        const matchCat = filter === "all" || o.category === filter;
        const term = query.trim().toLowerCase();
        const matchQ = !term || o.name.toLowerCase().includes(term) || (o.room || "").toLowerCase().includes(term) || catLabel(o.category).toLowerCase().includes(term);
        return matchCat && matchQ;
      });
      $("#dash-grid", el).innerHTML = list.length
        ? list.map((o) => itemCard(o)).join("")
        : emptyState({ iconName: "search", title: "No items match this view", text: "Try a different category or clear your search." });
    }
    paintGrid();

    const search = $("#dash-search", el);
    search.addEventListener("input", () => {
      query = search.value;
      paintGrid();
    });
    $$("#dash-filters .filter-chip", el).forEach((b) =>
      b.addEventListener("click", () => {
        filter = b.dataset.cat;
        $$("#dash-filters .filter-chip", el).forEach((x) => x.classList.toggle("is-active", x === b));
        paintGrid();
      })
    );
  };

  /* ============================================================
     My items
     ============================================================ */
  views.items = function (el) {
    let query = "";
    let filter = "all";

    function paint() {
      const state = FM.state();
      const objects = state.objects;
      const cats = ["all", ...Array.from(new Set(objects.map((o) => o.category)))];
      const list = objects.filter((o) => {
        const term = query.trim().toLowerCase();
        const matchQ = !term || o.name.toLowerCase().includes(term) || (o.room || "").toLowerCase().includes(term) || deviceName(o).toLowerCase().includes(term);
        return (filter === "all" || o.category === filter) && matchQ;
      });
      el.innerHTML = `
        ${pageHead("My Items", `${objects.length} registered object${objects.length === 1 ? "" : "s"} in your home.`, `<button class="btn" id="add-item">${icon("plus")} Register item</button>`)}
        <div class="toolbar">
          <label class="search-inline">${icon("search")}<input type="search" id="items-search" value="${escapeHTML(query)}" placeholder="Search items, rooms or trackers" aria-label="Search items" /></label>
          <div class="chip-group" id="items-filters">${cats.map((c) => `<button class="filter-chip ${c === filter ? "is-active" : ""}" data-cat="${c}">${c === "all" ? "All" : escapeHTML(catLabel(c))}</button>`).join("")}</div>
        </div>
        ${list.length
          ? `<div class="items-grid">${list.map((o) => itemCard(o, { manage: true })).join("")}</div>`
          : emptyState({ iconName: "box", title: objects.length ? "No items match" : "No items registered yet", text: objects.length ? "Try another search or category." : "Register your first object and attach a demo tracker to start finding it.", action: `<button class="btn" data-add>${icon("plus")} Register item</button>` })}`;
      paintIconsAndBind();
    }

    function paintIconsAndBind() {
      FM.hydrateIcons(el);
      const search = $("#items-search", el);
      if (search) {
        search.addEventListener("input", () => {
          query = search.value;
          const pos = search.selectionStart;
          paint();
          const next = $("#items-search", el);
          if (next) {
            next.focus();
            next.setSelectionRange(pos, pos);
          }
        });
      }
      $$("#items-filters .filter-chip", el).forEach((b) =>
        b.addEventListener("click", () => {
          filter = b.dataset.cat;
          paint();
        })
      );
      $$("[data-add]", el).forEach((b) => b.addEventListener("click", () => addItem()));
      const add = $("#add-item", el);
      if (add) add.addEventListener("click", () => addItem());
      $$("[data-edit]", el).forEach((b) =>
        b.addEventListener("click", () => {
          const obj = FM.state().objects.find((o) => o.id === b.dataset.edit);
          if (obj) openItemModal(obj, paint);
        })
      );
    }
    function addItem() {
      openItemModal(null, paint);
    }
    paint();
  };

  /* ============================================================
     Find an item
     ============================================================ */
  const PROX = [
    { label: "Far Away", hint: "The signal is weak. Move around slowly and try different rooms." },
    { label: "Getting Closer", hint: "You’re heading the right way. Keep moving towards the strongest signal." },
    { label: "Very Close", hint: "It’s nearby. Check around furniture, cushions and drawers." },
    { label: "Object Found", hint: "You’ve reached the object’s location." }
  ];

  views.find = function (el, params) {
    const state = FM.state();
    let obj = params.id ? state.objects.find((o) => o.id === params.id) : null;

    if (!obj) {
      renderPicker();
      return;
    }
    return renderFinder(obj);

    function renderPicker() {
      const objects = state.objects;
      el.innerHTML = `
        ${pageHead("Find an Item", "Choose an object below to start simulated proximity guidance.", `<a class="btn btn--ghost" href="#/items">${icon("box")} Manage items</a>`)}
        ${objects.length
          ? `<div class="toolbar"><label class="search-inline">${icon("search")}<input type="search" id="find-search" placeholder="Search your items" aria-label="Search items" /></label></div>
             <div class="items-grid" id="find-picker">${objects.map((o) => itemCard(o, { select: true })).join("")}</div>`
          : emptyState({ iconName: "radar", title: "Nothing to find yet", text: "Register an item first, then come back to start a simulated search.", action: `<a class="btn" href="#/items">${icon("plus")} Register an item</a>` })}
      `;
      $$("[data-pick]", el).forEach((b) =>
        b.addEventListener("click", () => {
          location.hash = `#/find?id=${b.dataset.pick}`;
        })
      );
      const search = $("#find-search", el);
      if (search) {
        search.addEventListener("input", () => {
          const term = search.value.trim().toLowerCase();
          $$("#find-picker .item-card", el).forEach((card) => {
            const obj = FM.state().objects.find((o) => o.id === $("[data-pick]", card)?.dataset.pick);
            const match = !term || (obj && (obj.name.toLowerCase().includes(term) || (obj.room || "").toLowerCase().includes(term)));
            card.style.display = match ? "" : "none";
          });
        });
      }
    }

    function renderFinder(object) {
      const device = deviceFor(object);
      const status = objectStatus(object);
      const offline = status === "offline";
      const unassigned = status === "unassigned";

      el.innerHTML = `
        <a class="back-link" href="#/find">${icon("arrow-left")} All items</a>
        ${pageHead("Find an Item", "Approximate proximity guidance — no GPS and no exact indoor positioning.", `<span class="sim-chip">${icon("info")} Simulated tracking</span>`)}
        ${offline ? `<div class="banner"><span>${icon("bluetoothOff")}</span><div><strong>This tracker is offline.</strong> ${escapeHTML(device ? device.name : "The tracker")} isn’t responding, so the object can’t be found right now.<div class="banner-actions"><a class="link-arrow" href="#/devices">Reconnect the tracker ${icon("arrow-right")}</a></div></div></div>` : ""}
        ${unassigned ? `<div class="banner"><span>${icon("info")}</span><div><strong>No tracker is assigned to this item.</strong> Assign one from My Items to enable finding.<div class="banner-actions"><a class="link-arrow" href="#/items">Manage items ${icon("arrow-right")}</a></div></div></div>` : ""}
        <div class="find-layout">
          <section class="find-visual" id="find-visual" aria-label="Proximity radar">
            <div class="find-top">
              <span class="find-room">${icon("pin")} Last seen in ${escapeHTML(object.lastSeen || object.room)}</span>
              <span class="badge">Simulated</span>
            </div>
            <div class="radar-stage" id="radar-stage">
              <span class="radar-ring r4"></span><span class="radar-ring r3"></span><span class="radar-ring r2"></span><span class="radar-ring r1"></span>
              <span class="radar-sweep"></span>
              <span class="radar-pulse"></span><span class="radar-pulse p2"></span>
              <div class="radar-core" id="radar-core"><img src="${objImg(object)}" alt="${escapeHTML(object.name)}" /></div>
            </div>
            <div class="find-readout">
              <div class="find-state" id="find-state">${PROX[0].label}</div>
              <div class="find-distance" id="find-distance">Distance unknown — start finding to begin.</div>
              <div><span class="signal" id="find-signal" aria-hidden="true"><i class="on"></i><i></i><i></i><i></i></span><span class="signal-label" id="find-signal-label">Weak signal</span></div>
            </div>
            <p class="find-sim-note">${icon("info")} Signal strength is simulated and can vary in real homes</p>
          </section>

          <div class="find-panel">
            <section class="card">
              <div class="find-object">
                <img src="${objImg(object)}" alt="" />
                <div style="min-width:0"><h2>${escapeHTML(object.name)}</h2><p>${catLabel(object.category)} · ${escapeHTML(object.room)}</p></div>
                <span class="badge ${statusMeta(status).cls}" style="margin-left:auto">${statusMeta(status).label}</span>
              </div>
              <div class="find-status" style="margin-top:0.9rem">
                <span>Tracker: <strong>${escapeHTML(device ? device.name : "None assigned")}</strong></span>
                <span id="find-battery">${device ? `<span class="battery-pill ${device.battery <= 20 ? "low" : device.battery <= 35 ? "mid" : ""}">${icon("battery")} ${device.battery}%</span>` : "—"}</span>
              </div>
              <a class="link-arrow" style="margin-top:0.7rem" href="#/map?focus=${encodeURIComponent(object.id)}">${icon("map")} View on home map ${icon("arrow-right")}</a>
            </section>
            <section class="card">
              <div class="card-head"><h3>Proximity</h3><span class="badge badge--muted" id="prox-badge">Not started</span></div>
              <div class="prox-track" id="prox-track">
                ${PROX.map((p, i) => `<div class="prox-step ${i === 0 ? "active" : ""}" data-step="${i}"><span class="prox-dot">${icon("check")}</span><span>${p.label}</span></div>`).join("")}
              </div>
              <p class="hint" id="prox-hint" style="margin-top:0.8rem">${PROX[0].hint}</p>
            </section>
            <section class="card">
              <div class="find-actions">
                <button class="btn wide" id="start-find" ${offline || unassigned ? "disabled" : ""}>${icon("radar")} Start Finding</button>
                <button class="btn btn--ghost" id="play-sound" disabled>${icon("sound")} Play Sound</button>
                <button class="btn btn--ghost" id="flash-light" ${offline || unassigned ? "disabled" : ""}>${icon("flash")} Flash Light</button>
                <button class="btn btn--soft" id="mark-found" disabled>${icon("check")} Mark as Found</button>
                <button class="btn btn--ghost" id="stop-find" disabled>${icon("close")} Stop Finding</button>
              </div>
              <p class="hint" style="margin-top:0.85rem">${icon("info")} Simulated demo: no real Bluetooth or hardware is used. Sound and light effects respect your settings.</p>
            </section>
          </div>
        </div>`;
      FM.hydrateIcons(el);

      const stateEl = $("#find-state", el);
      const distEl = $("#find-distance", el);
      const signalEl = $("#find-signal", el);
      const signalLabel = $("#find-signal-label", el);
      const proxBadge = $("#prox-badge", el);
      const hintEl = $("#prox-hint", el);
      const startBtn = $("#start-find", el);
      const stopBtn = $("#stop-find", el);
      const soundBtn = $("#play-sound", el);
      const flashBtn = $("#flash-light", el);
      const foundBtn = $("#mark-found", el);
      const core = $("#radar-core", el);
      const radar = $("#radar-stage", el);

      let timer = null;
      let running = false;
      let finished = false;
      let distance = 8.5;
      let stage = 0;
      let startTs = 0;
      let lastStage = 0;
      let tickCount = 0;

      function announce(text, proximity = true) {
        FM.showCaption(text);
        FM.srStatus(text);
        FM.voice.speak(text, { proximity });
      }
      function setStage(next, speak = true) {
        stage = next;
        $$(".prox-step", el).forEach((n, i) => {
          n.classList.toggle("done", i < next);
          n.classList.toggle("active", i === next);
        });
        stateEl.textContent = PROX[next].label;
        hintEl.textContent = PROX[next].hint;
        proxBadge.textContent = PROX[next].label;
        proxBadge.className = "badge " + (next === 3 ? "badge--ok" : next === 0 ? "badge--muted" : "badge--warn");
        $$("i", signalEl).forEach((bar, i) => bar.classList.toggle("on", i <= next));
        signalLabel.textContent = ["Weak signal", "Fair signal", "Strong signal", "Very strong"][next];
        radar.classList.toggle("is-found", next === 3);
        if (speak && running) {
          announce(next === 3 ? `Found your ${object.name} in the ${object.room}.` : `${PROX[next].label}. About ${distance.toFixed(1)} metres away.`);
        }
      }
      function paintDistance() {
        if (stage === 3) return;
        distEl.innerHTML = `<strong>${distance.toFixed(1)} m</strong> approximate distance`;
      }
      function setRunningUI(isRunning) {
        startBtn.disabled = isRunning;
        startBtn.style.display = isRunning ? "none" : "";
        stopBtn.disabled = !isRunning;
        soundBtn.disabled = !isRunning && !finished;
        foundBtn.disabled = !isRunning;
      }
      function start() {
        if (offline) {
          FM.toast("This tracker is offline. Reconnect it in Devices first.", "warn");
          return;
        }
        if (unassigned) {
          FM.toast("Assign a tracker to this item first.", "warn");
          return;
        }
        FM.sound.stop();
        running = true;
        finished = false;
        distance = 8.5;
        tickCount = 0;
        startTs = Date.now();
        lastStage = -1;
        setStage(0, false);
        paintDistance();
        setRunningUI(true);
        announce(`Finding your ${object.name}. Last seen in the ${object.room}. Far away.`);
        if (FM.prefs.trackerSound) FM.sound.tracker("pulse");
        timer = setInterval(tick, 1050);
      }
      function tick() {
        if (!running) return;
        tickCount++;
        const step = 0.38 + Math.random() * 0.55;
        distance = Math.max(0, distance - step);
        paintDistance();
        FM.srStatus(`${PROX[stage].label}. ${distance.toFixed(1)} metres approximate distance.`);
        const next = distance <= 0.4 ? 3 : distance <= 2.4 ? 2 : distance <= 4.8 ? 1 : 0;
        if (next !== lastStage) {
          lastStage = next;
          setStage(next, true);
          if (FM.prefs.trackerSound) FM.sound.tracker(FM.prefs.trackerPattern);
          FM.vibrate(next === 2 ? [30, 60, 30] : 30);
          if (next === 3) {
            complete(true);
            return;
          }
        }
        if (tickCount % 4 === 0 && FM.prefs.trackerSound) FM.sound.tracker("pulse");
      }
      function finishTimer() {
        clearInterval(timer);
        timer = null;
        running = false;
      }
      function complete(auto) {
        if (!running && !auto) return;
        finishTimer();
        finished = true;
        distance = 0;
        setStage(3, false);
        distEl.innerHTML = `<strong>Found in the ${escapeHTML(object.room)}</strong>`;
        setRunningUI(false);
        soundBtn.disabled = false;
        foundBtn.disabled = true;
        startBtn.disabled = false;
        startBtn.style.display = "";
        startBtn.innerHTML = `${icon("radar")} Find again`;
        const st = FM.state();
        const live = st.objects.find((o) => o.id === object.id);
        if (live) {
          live.status = "connected";
          live.lastSeen = live.room;
          const dev = st.devices.find((d) => d.id === live.deviceId);
          if (dev) {
            dev.battery = Math.max(1, dev.battery - 1);
            if (dev.battery <= 20 && FM.prefs.lowBatteryAlerts) {
              FM.toast("Tracker battery low", "warn", `${dev.name} is at ${dev.battery}%. Recharge it before the next search.`);
            }
          }
        }
        FM.save();
        const duration = Math.max(1, Math.round((Date.now() - startTs) / 1000));
        addActivity({ objectId: object.id, name: object.name, room: object.room, duration, result: "found" });
        FM.sound.success();
        FM.vibrate([40, 80, 60]);
        announce(`Found your ${object.name} in the ${object.room}.`);
        if (FM.prefs.flashAlerts) FM.flash(3500);
        const m = FM.openModal(
          `<div style="text-align:center; padding: 0.6rem 0.2rem 0">
            <div class="onb-done-orb" style="margin-inline:auto">${icon("check")}</div>
            <h2 style="font-size:1.4rem;font-weight:800;letter-spacing:-.02em">Found your ${escapeHTML(object.name)}</h2>
            <p class="muted" style="margin-top:.4rem;font-size:.9rem">Detected in the ${escapeHTML(object.room)} after ${duration} second${duration === 1 ? "" : "s"}.</p>
            <div class="modal-actions" style="justify-content:center">
              <button class="btn btn--ghost" data-close>Done</button>
              <a class="btn" href="#/find" data-close>Find another item</a>
            </div>
          </div>`
        );
        m.el.addEventListener("click", (e) => {
          if (e.target.closest("[data-close]")) m.close();
        });
      }
      function stop() {
        if (!running) return;
        finishTimer();
        running = false;
        const duration = Math.max(1, Math.round((Date.now() - startTs) / 1000));
        addActivity({ objectId: object.id, name: object.name, room: object.room, duration, result: "stopped" });
        setRunningUI(false);
        soundBtn.disabled = true;
        foundBtn.disabled = true;
        startBtn.disabled = false;
        startBtn.style.display = "";
        startBtn.innerHTML = `${icon("radar")} Start Finding`;
        proxBadge.textContent = "Stopped";
        proxBadge.className = "badge badge--muted";
        announce("Finding stopped.");
        if (FM.prefs.findNotifications) {
          FM.toast("Finding stopped", "info", "You can start again whenever you’re ready.");
        }
      }
      startBtn.addEventListener("click", start);
      stopBtn.addEventListener("click", stop);
      foundBtn.addEventListener("click", () => complete(false));
      soundBtn.addEventListener("click", () => {
        if (!FM.prefs.trackerSound) {
          FM.toast("Tracker ringing is disabled in Settings → Sound & notifications.", "warn");
          return;
        }
        FM.sound.tracker(FM.prefs.trackerPattern);
        const prev = FM.prefs.trackerPattern;
        core.classList.add("is-ringing");
        setTimeout(() => core.classList.remove("is-ringing"), 1600);
        announce("Playing a sound on the tracker.");
        FM.toast("Playing simulated tracker sound", "info", `Pattern: ${prev}`);
      });
      flashBtn.addEventListener("click", () => {
        FM.flash(4000);
        announce("Flashing the tracker light.");
        FM.toast("Simulated tracker light flashing", "info");
      });
      announce(`Ready to find your ${object.name}.`, false);

      return () => {
        finishTimer();
        FM.voice.stop();
      };
    }
  };

  /* ============================================================
     Onboarding
     ============================================================ */
  views.onboarding = function (el) {
    let step = 0;
    let pairedDevice = null;
    let createdObject = null;
    const timers = [];
    const initial = FM.prefs;
    const a11yChoice = {
      blindLowVision: !!initial.blindLowVision,
      deafHardOfHearing: !!initial.deafHardOfHearing,
      nonSpeaking: !!initial.nonSpeaking,
      simpleMode: !!initial.simpleMode
    };

    function finishToDashboard() {
      FM.setState({ onboarded: true });
      if (FM.auth.isSignedIn()) {
        location.hash = "#/dashboard";
        FM.toast("You’re all set", "success", `Welcome to FindMate, ${firstName()}.`);
        return;
      }
      location.hash = "#/auth?next=dashboard";
      FM.toast("One last step", "info", "Sign in or create a local account to open your dashboard.");
    }
    function advance(next) {
      step = Math.max(0, Math.min(4, next));
      paint();
    }
    function logo() {
      return `<a class="logo" href="index.html"><span class="logo-mark"><span data-icon="logo"></span></span> FindMate</a>`;
    }
    function shell(content) {
      el.innerHTML = `<div class="onb"><div class="container">
        <div class="onb-top">
          ${logo()}
          <div class="onb-progress" aria-label="Setup progress">
            <div class="onb-bar"><span style="width:${((step + 1) / 5) * 100}%"></span></div>
            <span class="onb-stepcount">Step ${step + 1} of 5</span>
          </div>
          <a class="onb-exit" href="#/dashboard">Exit setup</a>
        </div>
        <div class="onb-main">${content}</div>
      </div></div>`;
      FM.hydrateIcons(el);
      const h1 = $("h1", el);
      if (h1) {
        h1.setAttribute("tabindex", "-1");
        h1.focus({ preventScroll: true });
      }
    }

    function visual() {
      return `<div class="onb-visual"><span class="orbit-s"></span><span class="orbit-s two"></span><img src="${DEVICE_IMG}" alt="FindMate tracker" /></div>`;
    }

    function paint() {
      if (step === 0) {
        shell(`<div class="onb-card"><div class="onb-grid">
          <div>
            <span class="onb-kicker">Welcome to FindMate</span>
            <h1>Let’s give your essentials a place to be found.</h1>
            <p class="lead">A quick setup — about a minute. You can skip any optional step and change everything later.</p>
            <div class="onb-actions">
              <button class="btn btn--lg" data-next>Start setup ${icon("arrow-right")}</button>
              <button class="onb-skip" data-skip>Skip to dashboard</button>
            </div>
            <div class="onb-summary" style="margin-top:1.6rem">
              <div class="onb-summary-row"><span>Accessibility preferences</span><strong>Optional</strong></div>
              <div class="onb-summary-row"><span>Demo tracker pairing</span><strong>Simulated</strong></div>
              <div class="onb-summary-row"><span>First object</span><strong>Optional</strong></div>
            </div>
          </div>
          ${visual()}
        </div></div>`);
        $("[data-next]", el).addEventListener("click", () => advance(1));
        $("[data-skip]", el).addEventListener("click", finishToDashboard);
        return;
      }

      if (step === 1) {
        const choices = [
          { key: "blindLowVision", iconName: "eye", title: "Blind or low vision", text: "Voice guidance, spoken proximity and high contrast." },
          { key: "deafHardOfHearing", iconName: "bell", title: "Deaf or hard of hearing", text: "Visual alerts, flashing notifications and captions." },
          { key: "nonSpeaking", iconName: "text", title: "Non-speaking", text: "Large touch controls and text-based commands." },
          { key: "simpleMode", iconName: "sparkle", title: "Keep it simple", text: "Reduce clutter and show only the essentials." }
        ];
        shell(`<div class="onb-card narrow">
          <span class="onb-kicker">Accessibility</span>
          <h1>How can FindMate support you?</h1>
          <p class="lead">Choose any that apply. This only turns on helpful defaults — you can fine-tune every setting later.</p>
          <div class="onb-choice-grid">
            ${choices.map((c) => `<label class="onb-choice"><input type="checkbox" data-a11y="${c.key}" ${a11yChoice[c.key] ? "checked" : ""} /><span data-icon="${c.iconName}"></span><span><strong>${c.title}</strong><span>${c.text}</span></span></label>`).join("")}
          </div>
          <div class="onb-actions">
            <button class="btn btn--ghost" data-back>${icon("arrow-left")} Back</button>
            <button class="btn" data-next>Continue ${icon("arrow-right")}</button>
            <button class="onb-skip" data-skip>Skip optional</button>
          </div>
        </div>`);
        $$("[data-a11y]", el).forEach((input) =>
          input.addEventListener("change", () => {
            a11yChoice[input.dataset.a11y] = input.checked;
          })
        );
        $("[data-back]", el).addEventListener("click", () => advance(0));
        $("[data-skip]", el).addEventListener("click", () => advance(2));
        $("[data-next]", el).addEventListener("click", () => {
          FM.setState({ prefs: { ...FM.prefs, ...a11yChoice } });
          FM.applyPrefs();
          if (a11yChoice.blindLowVision && !FM.prefs.voiceGuidance) {
            FM.setPref("voiceGuidance", true);
            FM.setPref("spokenProximity", true);
          }
          if (a11yChoice.deafHardOfHearing) {
            FM.setPref("visualNotifications", true);
            FM.setPref("captions", true);
          }
          advance(2);
        });
        return;
      }

      if (step === 2) {
        shell(`<div class="onb-card narrow">
          <span class="onb-kicker">Your tracker</span>
          <h1>${pairedDevice ? "Tracker paired." : "Pair a demo tracker."}</h1>
          <p class="lead">${pairedDevice ? `${escapeHTML(pairedDevice.name)} is ready to be assigned to an object.` : "This simulates connecting a FindMate tracker. No Bluetooth or hardware is used."}</p>
          <div class="pair-box">
            <img src="${DEVICE_IMG}" alt="" />
            <div class="pair-copy">
              <strong>${pairedDevice ? escapeHTML(pairedDevice.name) : "FindMate Tracker"}</strong>
              <span>${pairedDevice ? `Connected · 100% battery · Demo device` : "Waiting to pair · simulated connection"}</span>
              <div class="pair-progress" ${pairedDevice ? 'style="display:none"' : ""}><span id="pair-fill"></span></div>
            </div>
            ${pairedDevice ? `<span class="badge badge--ok">${icon("check")} Paired</span>` : `<button class="btn btn--sm" data-pair>Pair device</button>`}
          </div>
          ${!pairedDevice ? `<div class="onb-form"><div class="field"><label for="onb-device-name">Tracker name</label><input class="input" id="onb-device-name" maxlength="40" value="My FindMate Tracker" /></div></div>` : ""}
          <div class="onb-actions">
            <button class="btn btn--ghost" data-back>${icon("arrow-left")} Back</button>
            <button class="btn" data-next ${pairedDevice ? "" : "disabled"}>Continue ${icon("arrow-right")}</button>
            <button class="onb-skip" data-skip>Skip this step</button>
          </div>
        </div>`);
        $("[data-back]", el).addEventListener("click", () => advance(1));
        $("[data-skip]", el).addEventListener("click", () => advance(3));
        $("[data-next]", el).addEventListener("click", () => advance(3));
        const pairBtn = $("[data-pair]", el);
        if (pairBtn) {
          pairBtn.addEventListener("click", () => {
            const input = $("#onb-device-name", el);
            const name = (input && input.value.trim()) || "My FindMate Tracker";
            pairBtn.disabled = true;
            pairBtn.textContent = "Pairing…";
            const fill = $("#pair-fill", el);
            let pct = 0;
            const t = setInterval(() => {
              pct = Math.min(100, pct + 8 + Math.random() * 12);
              if (fill) fill.style.width = pct + "%";
              if (pct >= 100) {
                clearInterval(t);
                const st = FM.state();
                pairedDevice = {
                  id: uid("d"),
                  name,
                  battery: 100,
                  status: "connected",
                  objectId: null,
                  lastSync: Date.now(),
                  addedAt: Date.now()
                };
                st.devices.push(pairedDevice);
                FM.save();
                FM.sound.success();
                FM.toast("Demo tracker paired", "success", name);
                paint();
              }
            }, 140);
            timers.push(t);
          });
        }
        return;
      }

      if (step === 3) {
        const devices = FM.state().devices.filter((d) => !d.objectId);
        shell(`<div class="onb-card narrow">
          <span class="onb-kicker">First object</span>
          <h1>What do you misplace most?</h1>
          <p class="lead">Register one object now. You can add the rest from My Items at any time.</p>
          <form class="onb-form" id="onb-object-form" novalidate>
            <div class="field">
              <label for="onb-obj-name">Item name</label>
              <input class="input" id="onb-obj-name" maxlength="48" placeholder="e.g. House Keys" autofocus />
              <span class="form-error" data-error="onb-name">Please give this item a name.</span>
            </div>
            <div class="form-grid">
              <div class="field">
                <label for="onb-obj-cat">Category</label>
                <select class="select" id="onb-obj-cat">
                  ${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === "keys" ? "selected" : ""}>${c.label}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label for="onb-obj-room">Usual room</label>
                <select class="select" id="onb-obj-room">
                  ${ROOMS.map((r) => `<option ${r === "Hallway" ? "selected" : ""}>${r}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="field">
              <label for="onb-obj-device">Assign tracker</label>
              <select class="select" id="onb-obj-device">
                <option value="">No tracker for now</option>
                ${devices.map((d) => `<option value="${d.id}" ${pairedDevice && d.id === pairedDevice.id ? "selected" : ""}>${escapeHTML(d.name)} · ${d.battery}%</option>`).join("")}
              </select>
            </div>
          </form>
          <div class="onb-actions">
            <button class="btn btn--ghost" data-back>${icon("arrow-left")} Back</button>
            <button class="btn" data-next>Register &amp; continue ${icon("arrow-right")}</button>
            <button class="onb-skip" data-skip>Skip for now</button>
          </div>
        </div>`);
        $("[data-back]", el).addEventListener("click", () => advance(2));
        $("[data-skip]", el).addEventListener("click", () => advance(4));
        $("[data-next]", el).addEventListener("click", () => {
          const nameInput = $("#onb-obj-name", el);
          const name = nameInput.value.trim();
          if (!name) {
            nameInput.setAttribute("aria-invalid", "true");
            $('[data-error="onb-name"]', el).classList.add("is-visible");
            nameInput.focus();
            return;
          }
          const category = $("#onb-obj-cat", el).value;
          const room = $("#onb-obj-room", el).value;
          const deviceId = $("#onb-obj-device", el).value;
          const st = FM.state();
          const dev = st.devices.find((d) => d.id === deviceId);
          createdObject = {
            id: uid("o"),
            name,
            category,
            room,
            deviceId,
            battery: dev ? dev.battery : null,
            status: dev ? "connected" : "attention",
            lastSeen: room,
            addedAt: Date.now()
          };
          if (dev) dev.objectId = createdObject.id;
          st.objects.push(createdObject);
          FM.save();
          FM.toast("First item registered", "success", name);
          advance(4);
        });
        return;
      }

      const chosen = [
        a11yChoice.blindLowVision && "Low vision support",
        a11yChoice.deafHardOfHearing && "Visual alerts",
        a11yChoice.nonSpeaking && "Touch-only controls",
        a11yChoice.simpleMode && "Simple Mode"
      ].filter(Boolean);
      shell(`<div class="onb-card narrow">
        <div class="onb-done-orb">${icon("check")}</div>
        <span class="onb-kicker">You’re ready</span>
        <h1>Everything is set up.</h1>
        <p class="lead">Your dashboard is ready. Remember: every search in this prototype is simulated, and all preferences can be changed later.</p>
        <div class="onb-summary">
          <div class="onb-summary-row"><span>Demo tracker</span><strong>${pairedDevice ? escapeHTML(pairedDevice.name) : "Skipped"}</strong></div>
          <div class="onb-summary-row"><span>First object</span><strong>${createdObject ? escapeHTML(createdObject.name) : "Skipped"}</strong></div>
          <div class="onb-summary-row"><span>Accessibility defaults</span><strong>${chosen.length ? escapeHTML(chosen.join(", ")) : "Standard"}</strong></div>
        </div>
        <div class="onb-actions">
          <button class="btn btn--lg" data-enter>Enter dashboard ${icon("arrow-right")}</button>
          <a class="btn btn--ghost" href="#/settings">Review settings</a>
        </div>
      </div>`);
      $("[data-enter]", el).addEventListener("click", finishToDashboard);
    }

    paint();
    return () => timers.forEach((t) => clearInterval(t));
  };

  /* ============================================================
     Sign in / Create account
     ============================================================ */
  const AUTH_ROUTES = new Set([
    "dashboard", "items", "find", "devices", "activity",
    "accessibility", "settings", "onboarding"
  ]);

  views.auth = function (el, params) {
    let mode = params.mode === "signup" ? "signup" : "login";
    const rawNext = String(params.next || "").trim();
    const nextBase = rawNext.split("?")[0];
    const next = /^[a-z]+(\?[\w%&=.-]*)?$/.test(rawNext) && AUTH_ROUTES.has(nextBase)
      ? rawNext
      : FM.state().onboarded
        ? "dashboard"
        : "onboarding";

    function logo() {
      return `<a class="logo" href="index.html"><span class="logo-mark"><span data-icon="logo"></span></span> FindMate</a>`;
    }

    function switchMode(m, presetEmail) {
      mode = m;
      const qs = new URLSearchParams({ mode, next });
      history.replaceState(null, "", `#/auth?${qs.toString()}`);
      paint(presetEmail);
    }

    function paint(presetEmail = "") {
      const signedUp = FM.state().user.email === "alex@findmate.demo" && FM.auth.hasAccount();
      const isSignup = mode === "signup";
      el.innerHTML = `<div class="onb auth-screen"><div class="container">
        <div class="onb-top">
          ${logo()}
          <span class="auth-status">${icon("lock")} Local account</span>
        </div>
        <div class="onb-main">
          <div class="onb-card auth-card">
            <div class="auth-grid">
              <div class="auth-copy">
                <span class="onb-kicker">${isSignup ? "Join FindMate" : "Your workspace"}</span>
                <h1>${isSignup ? "Create your account." : "Welcome back."}</h1>
                <p class="lead">${isSignup
                  ? "One local account keeps your objects, trackers and accessibility settings together in this browser."
                  : "Sign in to open your dashboard, or start a demo session without creating an account."}</p>

                <div class="auth-tabs" role="group" aria-label="Account access">
                  <button type="button" data-mode="login" aria-pressed="${!isSignup}" class="${!isSignup ? "is-active" : ""}">Sign in</button>
                  <button type="button" data-mode="signup" aria-pressed="${isSignup}" class="${isSignup ? "is-active" : ""}">Create account</button>
                </div>

                <form id="auth-form" class="auth-form" novalidate>
                  ${isSignup ? `<div class="field">
                    <label for="auth-name">Your name</label>
                    <input class="input" id="auth-name" name="name" type="text" autocomplete="name" maxlength="40" placeholder="e.g. Sam Taylor" required />
                  </div>` : ""}
                  <div class="field">
                    <label for="auth-email">Email address</label>
                    <input class="input" id="auth-email" name="email" type="email" inputmode="email" autocomplete="${isSignup ? "email" : "username"}" placeholder="you@example.com" value="${escapeHTML(presetEmail)}" required />
                  </div>
                  <div class="field">
                    <label for="auth-password">Password</label>
                    <div class="auth-password">
                      <input class="input" id="auth-password" name="password" type="password" autocomplete="${isSignup ? "new-password" : "current-password"}" placeholder="${isSignup ? "8+ chars, upper, lower & a number" : "Your password"}" required />
                      <button type="button" class="auth-reveal" data-reveal aria-label="Show password" aria-pressed="false">Show</button>
                    </div>
                  </div>
                  <div class="auth-error" id="auth-error" role="alert" hidden></div>
                  <button class="btn btn--lg auth-submit" type="submit">${isSignup ? `Create account ${icon("arrow-right")}` : `Sign in ${icon("arrow-right")}`}</button>
                </form>

                <div class="auth-switch">
                  ${isSignup ? "Already have an account?" : "New to FindMate?"}
                  <button type="button" data-switch="${isSignup ? "login" : "signup"}">${isSignup ? "Sign in" : "Create one"}</button>
                </div>
                ${!isSignup && signedUp ? `<p class="hint auth-demo">${icon("info")} Demo login: <strong>alex@findmate.demo</strong> / <code>findmate</code></p>` : ""}
                ${isSignup && signedUp ? `<p class="hint auth-demo">${icon("info")} Creating an account replaces the sample Alex Morgan login in this browser.</p>` : ""}

                <button type="button" class="btn btn--ghost auth-guest" data-guest>${icon("user")} Continue without signing in</button>
                <p class="hint auth-note">${icon("shield")} Demonstration only: your details stay in this browser and the password is stored only as a salted hash.</p>
              </div>

              <aside class="auth-side">
                <div class="onb-visual" style="min-height:210px">
                  <span class="orbit-s"></span><span class="orbit-s two"></span>
                  <img src="${DEVICE_IMG}" alt="" />
                </div>
                <div class="auth-points">
                  <div class="auth-point">${icon("lock")}<span>Everything stays on this device — nothing is uploaded.</span></div>
                  <div class="auth-point">${icon("accessibility")}<span>Every screen, including this one, works with a keyboard and screen reader.</span></div>
                  <div class="auth-point">${icon("info")}<span>Tracker pairing, sounds and proximity are simulated for this HCI prototype.</span></div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div></div>`;
      FM.hydrateIcons(el);

      const form = $("#auth-form", el);
      const emailInput = $("#auth-email", el);
      const passInput = $("#auth-password", el);
      const nameInput = $("#auth-name", el);
      const errorBox = $("#auth-error", el);
      const submitBtn = $(".auth-submit", el);
      const submitHTML = submitBtn.innerHTML;

      function clearError() {
        errorBox.hidden = true;
        errorBox.innerHTML = "";
        $$(".input", form).forEach((i) => i.removeAttribute("aria-invalid"));
      }
      function showError(message, field) {
        clearError();
        errorBox.hidden = false;
        errorBox.innerHTML = `${icon("alert")}<span>${escapeHTML(message)}</span>`;
        FM.hydrateIcons(errorBox);
        if (field) {
          field.setAttribute("aria-invalid", "true");
          field.focus();
        }
        FM.srStatus(message);
      }

      $$("[data-mode]", el).forEach((b) =>
        b.addEventListener("click", () => {
          if (b.dataset.mode === mode) return;
          switchMode(b.dataset.mode, emailInput.value.trim());
        })
      );
      $("[data-switch]", el).addEventListener("click", (e) =>
        switchMode(e.currentTarget.dataset.switch, emailInput.value.trim())
      );
      $("[data-reveal]", el).addEventListener("click", (e) => {
        const btn = e.currentTarget;
        const show = passInput.type === "password";
        passInput.type = show ? "text" : "password";
        btn.textContent = show ? "Hide" : "Show";
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        btn.setAttribute("aria-pressed", String(show));
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearError();
        const name = nameInput ? nameInput.value.trim() : "";
        const email = emailInput.value.trim();
        const password = passInput.value;

        if (isSignup && !name) return showError("Please enter your name.", nameInput);
        if (!email) return showError("Please enter your email address.", emailInput);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return showError("That email address doesn’t look right. Check it and try again.", emailInput);
        }
        if (!password) return showError("Please enter your password.", passInput);
        if (isSignup) {
          const issue = FM.helpers.passwordIssue(password);
          if (issue) return showError(issue, passInput);
        }

        submitBtn.disabled = true;
        submitBtn.textContent = isSignup ? "Creating account…" : "Signing in…";
        const result = isSignup
          ? await FM.auth.signUp({ name, email, password })
          : await FM.auth.signIn({ email, password });
        submitBtn.disabled = false;
        submitBtn.innerHTML = submitHTML;
        FM.hydrateIcons(submitBtn);

        if (!result.ok) {
          showError(result.error);
          return;
        }
        FM.sound.success();
        const who = firstName();
        if (isSignup) {
          FM.toast("Account created", "success", `Welcome to FindMate, ${who}.`);
        } else {
          FM.toast("Signed in", "success", `Welcome back, ${who}.`);
        }
        location.hash = `#/${next}`;
      });

      $("[data-guest]", el).addEventListener("click", () => {
        FM.auth.signInAsGuest();
        FM.toast("Demo session started", "success", "Explore every feature — nothing is sent anywhere.");
        location.hash = `#/${next}`;
      });

      const firstField = nameInput || emailInput;
      if (firstField) setTimeout(() => firstField.focus({ preventScroll: true }), 40);
    }

    paint();
  };
})();
