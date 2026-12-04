/* FindMate views — home map */
(function () {
  "use strict";
  const FM = window.FM;
  const {
    $, $$, icon, escapeHTML, objImg, catLabel, objectStatus, statusMeta,
    objBattery, ROOMS
  } = FM.helpers;
  const views = (window.FM.views = window.FM.views || {});

  const ROOM_ICONS = {
    "Living Room": "home",
    "Dining Room": "home",
    "Kitchen": "home",
    "Hallway": "arrow-right",
    "Bedroom": "moon",
    "Study": "text",
    "Garage": "box"
  };
  const AREA = {
    "Living Room": "living", "Dining Room": "dining", "Kitchen": "kitchen",
    "Hallway": "hall", "Bedroom": "bed", "Study": "study", "Garage": "garage"
  };

  views.map = function (el, params) {
    const state = FM.state();
    const objects = state.objects;
    const focus = params.focus ? objects.find((o) => o.id === params.focus) : null;

    function roomHtml(room) {
      const items = objects.filter((o) => (o.lastSeen || o.room) === room);
      const isFocus = focus && (focus.lastSeen || focus.room) === room;
      return `<div class="map-room ${isFocus ? "is-focus" : ""}" style="grid-area:${AREA[room]}" data-room="${escapeHTML(room)}">
        <div class="map-room-head">
          <span class="map-room-name">${icon(ROOM_ICONS[room] || "home")} ${escapeHTML(room)}</span>
          <span class="map-room-count">${items.length || ""}</span>
        </div>
        <div class="map-items">
          ${items.map((o) => {
            const st = objectStatus(o);
            const dot = st === "offline" ? "danger" : st === "attention" || st === "unassigned" ? "warn" : st === "nearby" ? "pulse" : "ok";
            return `<a class="map-chip ${focus && focus.id === o.id ? "is-focus" : ""}" href="#/find?id=${encodeURIComponent(o.id)}" aria-label="Find ${escapeHTML(o.name)} in ${escapeHTML(room)}">
              <span class="map-dot map-dot--${dot}"></span>
              <img src="${objImg(o)}" alt="" />
              <span>${escapeHTML(o.name)}</span>
            </a>`;
          }).join("")}
          ${!items.length ? `<span class="map-empty">Nothing here</span>` : ""}
        </div>
        ${isFocus ? `<span class="map-focus-ring" aria-hidden="true"></span>` : ""}
      </div>`;
    }

    const unplaced = objects.filter((o) => !ROOMS.includes(o.lastSeen || o.room));
    el.innerHTML = `
      ${FM.ui.pageHead("Home Map", "A room-level picture of where your things were last detected.", `<a class="btn btn--ghost" href="#/items">${icon("box")} Manage items</a><a class="btn" href="#/find">${icon("radar")} Find an Item</a>`)}
      ${focus ? `<div class="banner"><span>${icon("pin")}</span><div><strong>${escapeHTML(focus.name)}</strong> was last detected in the ${escapeHTML(focus.lastSeen || focus.room)}. The room is highlighted below.<div class="banner-actions"><a class="link-arrow" href="#/find?id=${encodeURIComponent(focus.id)}">Start finding ${icon("arrow-right")}</a></div></div></div>` : ""}
      <div class="map-layout">
        <section class="card map-card" aria-label="Floor plan of your home">
          <div class="map-plan">
            ${ROOMS.map(roomHtml).join("")}
          </div>
          <div class="map-legend">
            <span><span class="map-dot map-dot--ok"></span> Connected</span>
            <span><span class="map-dot map-dot--pulse"></span> Nearby</span>
            <span><span class="map-dot map-dot--warn"></span> Needs attention</span>
            <span><span class="map-dot map-dot--danger"></span> Tracker offline</span>
            <span class="sim-chip">${icon("info")} Simulated rooms</span>
          </div>
        </section>
        <aside class="map-side">
          <section class="card">
            <div class="card-head"><h3>Room summary</h3></div>
            <div class="map-summary">
              ${ROOMS.map((r) => {
                const items = objects.filter((o) => (o.lastSeen || o.room) === r);
                const attention = items.filter((o) => ["offline", "attention", "unassigned"].includes(objectStatus(o))).length;
                return `<div class="map-summary-row"><span>${escapeHTML(r)}</span><span class="map-summary-meta">${items.length} item${items.length === 1 ? "" : "s"}${attention ? ` · <span class="map-warn">${attention} to check</span>` : ""}</span></div>`;
              }).join("")}
            </div>
          </section>
          ${unplaced.length ? `<section class="card"><div class="card-head"><h3>Room unknown</h3></div><div class="map-summary">${unplaced.map((o) => `<div class="map-summary-row"><span>${escapeHTML(o.name)}</span><a class="link-arrow" href="#/find?id=${encodeURIComponent(o.id)}">Find</a></div>`).join("")}</div></section>` : ""}
          <section class="card">
            <div class="card-head"><h3>About this map</h3></div>
            <p class="hint" style="line-height:1.7">Rooms show the <strong>last-detected</strong> location reported by each simulated tracker — not a live GPS position. Tap any item to start finding it. Real Bluetooth proximity is approximate and affected by walls and furniture.</p>
          </section>
        </aside>
      </div>`;
    FM.hydrateIcons(el);
  };
})();