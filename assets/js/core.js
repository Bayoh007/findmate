/* FindMate core: icons, state, preferences, sound, voice, overlays */
(function () {
  "use strict";

  const STORE_KEY = "findmate.v1";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const ICONS = {
    logo: '<path d="M12 21s6.8-5.9 6.8-11.5a6.8 6.8 0 1 0-13.6 0C5.2 15.1 12 21 12 21z"/><circle cx="12" cy="9.3" r="2.4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16.2 16.2 4.3 4.3"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    bag: '<path d="M6 8.5h12l1 12H5l1-12z"/><path d="M9 8.5V6a3 3 0 0 1 6 0v2.5"/>',
    sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>',
    moon: '<path d="M20 14.4A8.6 8.6 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4z"/>',
    "arrow-right": '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
    "arrow-left": '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
    chat: '<path d="M21 11.6a8.4 8.4 0 0 1-8.5 8.4 8.8 8.8 0 0 1-3.5-.7L3 21l1.7-4.5A8.4 8.4 0 1 1 21 11.6z"/>',
    send: '<path d="m21.5 2.5-7.3 19-3.6-8.1-8.1-3.6 19-7.3z"/><path d="M21.5 2.5 10.6 13.4"/>',
    play: '<path d="M8 5.4v13.2L19 12 8 5.4z" fill="currentColor" stroke="none"/>',
    bluetooth: '<path d="M7.5 7.5 16.5 16.5 12 20.5V3.5l4.5 4L7.5 16.5"/>',
    pin: '<path d="M12 21s6.8-5.9 6.8-11.5a6.8 6.8 0 1 0-13.6 0C5.2 15.1 12 21 12 21z"/><circle cx="12" cy="9.3" r="2.4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
    waves: '<path d="M5 12a10 10 0 0 1 14 0"/><path d="M8 15a5.8 5.8 0 0 1 8 0"/><circle cx="12" cy="18" r="1.1" fill="currentColor" stroke="none"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 19a6.2 6.2 0 0 1 12.4 0"/><circle cx="17.6" cy="9.4" r="2.3"/><path d="M16.6 15.2a5 5 0 0 1 4.6 4"/>',
    shield: '<path d="M12 3l7 2.7v5.4c0 4.4-2.9 7.6-7 9.4-4.1-1.8-7-5-7-9.4V5.7L12 3z"/><path d="m8.9 11.8 2.2 2.2 4.1-4.4"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.8L12 3.5z"/>',
    "chevron-left": '<path d="m14.5 6-6 6 6 6"/>',
    "chevron-right": '<path d="m9.5 6 6 6-6 6"/>',
    "chevron-down": '<path d="m6 9.5 6 6 6-6"/>',
    "chevron-up": '<path d="m6 14.5 6-6 6 6"/>',
    home: '<path d="M3.5 11.2 12 4l8.5 7.2V20a1 1 0 0 1-1 1h-4.7v-6H9.2v6H4.5a1 1 0 0 1-1-1v-8.8z"/>',
    box: '<path d="M21 8.2 12 3 3 8.2v7.6L12 21l9-5.2V8.2z"/><path d="m3.3 8.3 8.7 5.1 8.7-5.1M12 21v-7.6"/>',
    radar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><path d="M12 12 18.4 5.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    tracker: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5.2"/><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="6.6" r=".7" fill="currentColor" stroke="none"/>',
    history: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4V12l3.1 2.1"/>',
    settings: '<path d="M3.5 7h9M17 7h3.5M3.5 17h3.5M11.5 17h9"/><circle cx="14.8" cy="7" r="2.2"/><circle cx="9.2" cy="17" r="2.2"/>',
    accessibility: '<circle cx="12" cy="4.2" r="2"/><path d="M4.5 9h15M12 9v5l-3.6 7M12 14l3.6 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    battery: '<rect x="2.5" y="7.5" width="16" height="9" rx="2.4"/><path d="M21.5 10.6v2.8"/>',
    signal: '<path d="M4.5 20v-3.5M9.3 20v-7M14.1 20V9M19 20V4.5" stroke-width="2.4"/>',
    bell: '<path d="M18 9.2a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.2 18 9.2z"/><path d="M10 18.8a2.2 2.2 0 0 0 4 0"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    trash: '<path d="M4 7h16M9.2 7V4.4h5.6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    edit: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17l-1 3z"/><path d="m14.4 6.6 3 3"/>',
    sound: '<path d="M4 9.5v5h3.4L12 18.4V5.6L7.4 9.5H4z"/><path d="M15.4 9.2a4.4 4.4 0 0 1 0 5.6M18 6.6a8 8 0 0 1 0 10.8"/>',
    mute: '<path d="M4 9.5v5h3.4L12 18.4V5.6L7.4 9.5H4z"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>',
    vibrate: '<rect x="8.4" y="5.5" width="7.2" height="13" rx="2"/><path d="M4.8 9v6M2.4 10.2v3.6M19.2 9v6M21.6 10.2v3.6"/>',
    eye: '<path d="M2.6 12S6.2 5.7 12 5.7 21.4 12 21.4 12 17.8 18.3 12 18.3 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="3"/>',
    text: '<path d="M4 6h16M4 12h10.5M4 18h13"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.6V21M9 21h6"/>',
    flash: '<path d="M13.2 2.5 4.5 14h6l-1.2 7.5L19 10h-6l.2-7.5z"/>',
    power: '<path d="M12 3v8"/><path d="M6.4 6.3a8 8 0 1 0 11.2 0"/>',
    sync: '<path d="M20 7h-5V2"/><path d="M20 7a9 9 0 0 0-15.6 3.1"/><path d="M4 17h5v5"/><path d="M4 17a9 9 0 0 0 15.6-3.1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.6"/><path d="M8 10V7.4a4 4 0 0 1 8 0V10"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 1 1 4.2 2.4c-.9.6-1.5 1.1-1.5 2.4"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.2"/><circle cx="12" cy="7.9" r=".9" fill="currentColor" stroke="none"/>',
    alert: '<path d="M12 3.2 2.9 19.8h18.2L12 3.2z"/><path d="M12 9.3v4.6"/><circle cx="12" cy="17.1" r=".9" fill="currentColor" stroke="none"/>',
    logout: '<path d="M9.5 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4.5"/><path d="m15 8 4 4-4 4M19 12H9"/>',
    reset: '<path d="M4 4v6h6"/><path d="M4.6 10a8.2 8.2 0 1 1 .4 4.4"/>',
    sparkle: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>',
    batteryLow: '<rect x="2.5" y="7.5" width="16" height="9" rx="2.4"/><rect x="4.8" y="9.8" width="4" height="4.4" rx="1" fill="currentColor" stroke="none"/><path d="M21.5 10.6v2.8"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M6 15.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h9A1.5 1.5 0 0 1 15.5 5v1"/>',
    bluetoothOff: '<path d="M7.5 7.5 16.5 16.5 12 20.5V3.5l4.5 4L7.5 16.5"/><path d="M3 3l18 18" stroke="currentColor"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.8 2-1.8 0-.9-.7-1.4-.7-2.2 0-1 .8-1.8 2-1.8H17a4.5 4.5 0 0 0 4.5-4.5C21.5 6.4 17.2 3 12 3z"/><circle cx="7.8" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.2" cy="10.5" r="1.1" fill="currentColor" stroke="none"/>',
    camera: '<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/>',
    send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14 21l-3.5-7.5L3 10l18-7z"/>',
    link: '<path d="M9.5 14.5 14.5 9.5"/><path d="M11 6.5 12.8 4.7a4 4 0 0 1 5.7 5.7L16.6 12.2"/><path d="M13 17.5l-1.8 1.8a4 4 0 0 1-5.7-5.7L7.4 11.8"/>',
    download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4.5 20h15"/>',
    stopSquare: '<rect x="6" y="6" width="12" height="12" rx="2.4" fill="currentColor" stroke="none"/>'
  };

  function icon(name, cls) {
    const body = ICONS[name] || ICONS.info;
    return `<svg class="icon${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  const CATEGORIES = [
    { id: "remote", label: "Remote", img: "assets/img/remote.png" },
    { id: "phone", label: "Phone", img: "assets/img/phone.png" },
    { id: "watch", label: "Watch", img: "assets/img/watch.png" },
    { id: "keys", label: "Keys", img: "assets/img/keys.png" },
    { id: "wallet", label: "Wallet", img: "assets/img/wallet.png" },
    { id: "bag", label: "Bag", img: "assets/img/bag.png" },
    { id: "teddy", label: "Teddy", img: "assets/img/teddy.png" },
    { id: "other", label: "Other", img: "assets/img/device.png" }
  ];
  const ROOMS = [
    "Living Room",
    "Bedroom",
    "Kitchen",
    "Hallway",
    "Study",
    "Garage",
    "Dining Room"
  ];
  const DEVICE_IMG = "assets/img/device.png";
  /* Named skins ported from the Digital LEAP design system. */
  const SKINS = [
    { id: "obsidian", label: "Onyx & Gold", base: "dark", note: "Charcoal ground, brass and olive", accent: "#8fae4b", accent2: "#d8b75c", bg: "#0b0d0c", card: "#121614" },
    { id: "sapphire", label: "Sapphire Night", base: "dark", note: "Deep navy with ice-blue light", accent: "#4f9fe0", accent2: "#a9c9e8", bg: "#061020", card: "#0c1a2d" },
    { id: "ember", label: "Forest Ember", base: "dark", note: "Pine dark with warm copper", accent: "#d3804e", accent2: "#b6d189", bg: "#08130b", card: "#0f1f12" },
    { id: "graphite", label: "Graphite", base: "dark", note: "Monochrome, white on black", accent: "#ececec", accent2: "#d6d6d6", bg: "#0b0b0b", card: "#151515" },
    { id: "bone", label: "Bone", base: "light", note: "Warm ivory, olive and brass", accent: "#54671d", accent2: "#8a6a26", bg: "#f4f0e8", card: "#fffefa" },
    { id: "daylight", label: "Daylight", base: "light", note: "Cool white, teal and deep blue", accent: "#0f6b5e", accent2: "#1e5aa8", bg: "#eff3f9", card: "#ffffff" }
  ];
  function skinById(id) {
    return SKINS.find((s) => s.id === id) || null;
  }
  const TRACKER_PATTERNS = [
    { id: "pulse", label: "Pulse — two soft chimes" },
    { id: "chirp", label: "Chirp — three quick notes" },
    { id: "alarm", label: "Alarm — repeating alert" }
  ];

  function catImg(id) {
    const c = CATEGORIES.find((x) => x.id === id);
    return c ? c.img : "assets/img/device.png";
  }
  function objImg(obj) {
    return (obj && obj.photo) || catImg(obj && obj.category);
  }
  function catLabel(id) {
    const c = CATEGORIES.find((x) => x.id === id);
    return c ? c.label : "Item";
  }
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random()
      .toString(36)
      .slice(2, 7)}`;
  }
  function escapeHTML(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }
  const hoursAgo = (n) => Date.now() - n * 3600 * 1000;

  function defaultState() {
    return {
      version: 1,
      onboarded: false,
      user: { name: "Alex Morgan", email: "alex@findmate.demo", avatar: "" },
      // Local demo account. Password is stored only as a salted hash.
      auth: {
        signedIn: false,
        mode: "",
        salt: "findmate-demo",
        hash: "8497164d45cfbac1ad9a14f108ff31546a0c1b3efd9f554b209952ae4b758290",
        createdAt: null,
        lastLoginAt: null
      },
      objects: [
        { id: "o-keys", name: "House Keys", category: "keys", room: "Hallway", deviceId: "d-1", battery: 86, status: "connected", lastSeen: "Hallway", addedAt: hoursAgo(24 * 22) },
        { id: "o-phone", name: "My Phone", category: "phone", room: "Study", deviceId: "d-3", battery: 18, status: "attention", lastSeen: "Study", addedAt: hoursAgo(24 * 19) },
        { id: "o-remote", name: "TV Remote", category: "remote", room: "Living Room", deviceId: "d-4", battery: 74, status: "connected", lastSeen: "Living Room", addedAt: hoursAgo(24 * 12) },
        { id: "o-wallet", name: "Leather Wallet", category: "wallet", room: "Hallway", deviceId: "d-5", battery: 32, status: "connected", lastSeen: "Hallway", addedAt: hoursAgo(24 * 9) },
        { id: "o-watch", name: "Smart Watch", category: "watch", room: "Bedroom", deviceId: "d-6", battery: 91, status: "connected", lastSeen: "Bedroom", addedAt: hoursAgo(24 * 6) },
        { id: "o-bag", name: "Canvas Backpack", category: "bag", room: "Dining Room", deviceId: "d-2", battery: 54, status: "nearby", lastSeen: "Dining Room", addedAt: hoursAgo(24 * 3) }
      ],
      devices: [
        { id: "d-1", name: "Keyring Tracker", battery: 86, status: "connected", objectId: "o-keys", lastSync: hoursAgo(0.05), addedAt: hoursAgo(24 * 40) },
        { id: "d-2", name: "Bag Tracker", battery: 54, status: "connected", objectId: "o-bag", lastSync: hoursAgo(0.4), addedAt: hoursAgo(24 * 33) },
        { id: "d-3", name: "Phone Tracker", battery: 18, status: "connected", objectId: "o-phone", lastSync: hoursAgo(1.2), addedAt: hoursAgo(24 * 30) },
        { id: "d-4", name: "Remote Tracker", battery: 74, status: "connected", objectId: "o-remote", lastSync: hoursAgo(0.2), addedAt: hoursAgo(24 * 27) },
        { id: "d-5", name: "Wallet Tracker", battery: 32, status: "offline", objectId: "o-wallet", lastSync: hoursAgo(5), addedAt: hoursAgo(24 * 15) },
        { id: "d-6", name: "Watch Tracker", battery: 91, status: "connected", objectId: "o-watch", lastSync: hoursAgo(2.6), addedAt: hoursAgo(24 * 10) }
      ],
      activity: [
        { id: "a-1", objectId: "o-bag", name: "Canvas Backpack", room: "Dining Room", ts: hoursAgo(0.5), duration: 24, result: "found" },
        { id: "a-2", objectId: "o-remote", name: "TV Remote", room: "Living Room", ts: hoursAgo(2.2), duration: 41, result: "found" },
        { id: "a-3", objectId: "o-keys", name: "House Keys", room: "Hallway", ts: hoursAgo(5.4), duration: 12, result: "stopped" },
        { id: "a-4", objectId: "o-wallet", name: "Leather Wallet", room: "Hallway", ts: hoursAgo(22), duration: 63, result: "found" },
        { id: "a-5", objectId: "o-phone", name: "My Phone", room: "Study", ts: hoursAgo(26), duration: 18, result: "found" },
        { id: "a-6", objectId: "o-watch", name: "Smart Watch", room: "Bedroom", ts: hoursAgo(49), duration: 35, result: "stopped" }
      ],
      prefs: {
        theme: "light",
        skin: "classic",
        accent: "teal",
        fontScale: 100,
        highContrast: false,
        reduceMotion: false,
        simpleMode: false,
        largeControls: false,
        appSound: true,
        buttonSounds: true,
        notificationSounds: true,
        volume: 70,
        voiceGuidance: false,
        spokenProximity: false,
        voiceRate: 1,
        voiceName: "",
        trackerSound: true,
        trackerVolume: 80,
        trackerPattern: "pulse",
        visualNotifications: true,
        flashAlerts: false,
        captions: false,
        vibration: true,
        findNotifications: true,
        lowBatteryAlerts: true,
        disconnectAlerts: true,
        blindLowVision: false,
        deafHardOfHearing: false,
        nonSpeaking: false,
        divaVoiceReplies: false,
        divaWebSearch: true,
        divaLang: "auto"
      }
    };
  }

  function deepMerge(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra : base;
    if (base && typeof base === "object") {
      const out = { ...base };
      if (extra && typeof extra === "object") {
        Object.keys(extra).forEach((k) => {
          if (k in base) out[k] = deepMerge(base[k], extra[k]);
          else out[k] = extra[k];
        });
      }
      return out;
    }
    return extra === undefined ? base : extra;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return deepMerge(defaultState(), parsed);
    } catch (e) {
      return defaultState();
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      /* storage may be unavailable */
    }
    document.dispatchEvent(new CustomEvent("fm:change"));
  }

  const listeners = [];
  function onChange(fn) {
    listeners.push(fn);
    document.addEventListener("fm:change", fn);
    return () => {
      const i = listeners.indexOf(fn);
      if (i > -1) listeners.splice(i, 1);
      document.removeEventListener("fm:change", fn);
    };
  }

  /* ---------- preferences / theme ---------- */
  const systemDark = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : { matches: false, addEventListener: () => {} };

  function resolveTheme(pref) {
    const skin = skinById(state.prefs.skin);
    if (skin) return skin.base;
    if (pref === "system") return systemDark.matches ? "dark" : "light";
    return pref === "dark" ? "dark" : "light";
  }

  function applyPrefs() {
    const p = state.prefs;
    if (p.accent !== "teal" || p.customAccent) {
      p.accent = "teal";
      delete p.customAccent;
      save();
    }
    const html = document.documentElement;
    const skin = skinById(p.skin);
    const resolved = resolveTheme(p.theme);
    html.dataset.theme = resolved;
    html.dataset.skin = skin ? skin.id : "classic";
    html.dataset.accent = "teal";
    html.dataset.contrast = p.highContrast ? "high" : "normal";
    html.dataset.motion = p.reduceMotion ? "reduce" : "full";
    const sizePx = Math.round(16 * (Number(p.fontScale) || 100) / 100);
    html.style.fontSize = sizePx + "px";
    document.body.classList.toggle("simple-mode", !!p.simpleMode);
    document.body.classList.toggle("large-controls", !!p.largeControls);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", skin ? skin.bg : resolved === "dark" ? "#0b1622" : "#fbfdfe");
    $$("[data-theme-toggle]").forEach((btn) => {
      btn.innerHTML = icon(resolved === "dark" ? "sun" : "moon");
      const label =
        resolved === "dark" ? "Switch to light theme" : "Switch to dark theme";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    });
    window.dispatchEvent(new CustomEvent("fm:prefs"));
  }

  function setPref(key, value) {
    state.prefs[key] = value;
    applyPrefs();
    save();
  }

  function toggleTheme() {
    const resolved = document.documentElement.dataset.theme;
    state.prefs.skin = "classic";
    state.prefs.theme = resolved === "dark" ? "light" : "dark";
    applyPrefs();
    save();
  }

  function setState(patch) {
    state = deepMerge(state, patch);
    save();
  }

  function resetAll() {
    state = defaultState();
    applyPrefs();
    save();
  }

  /* ---------- local demo account ---------- */
  const DEMO_EMAIL = "alex@findmate.demo";
  const DEMO_HASH = "8497164d45cfbac1ad9a14f108ff31546a0c1b3efd9f554b209952ae4b758290";
  function isDemoAccount() {
    return state.auth.hash === DEMO_HASH &&
      String(state.user.email || "").trim().toLowerCase() === DEMO_EMAIL;
  }
  function randomHex(bytes) {
    const arr = new Uint8Array(bytes);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  function passwordIssue(pw) {
    const s = String(pw || "");
    if (s.length < 8) return "Use at least 8 characters for your password.";
    if (!/[A-Z]/.test(s)) return "Add one uppercase letter to your password.";
    if (!/[a-z]/.test(s)) return "Add one lowercase letter to your password.";
    if (!/[0-9]/.test(s)) return "Add one number to your password.";
    return null;
  }
  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Fallback for non-secure contexts (e.g. file://). Demo-grade only.
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (const b of data) {
      h1 = Math.imul(h1 ^ b, 16777619) >>> 0;
      h2 = (Math.imul(h2 + b, 16777619) ^ (h2 >>> 13)) >>> 0;
    }
    return `fnv-${h1.toString(16)}${h2.toString(16)}`;
  }
  const auth = {
    isSignedIn() {
      return !!state.auth.signedIn;
    },
    hasAccount() {
      return !!state.auth.hash;
    },
    mode() {
      return state.auth.mode || "";
    },
    async signIn({ email, password }) {
      const em = String(email || "").trim().toLowerCase();
      const accountEmail = String(state.user.email || "").trim().toLowerCase();
      if (!state.auth.hash) {
        return { ok: false, error: "This browser has no local account yet. Create one to continue." };
      }
      if (em !== accountEmail) {
        return { ok: false, error: "No local account matches that email. Check it or create an account." };
      }
      const hash = await hashPassword(password, state.auth.salt);
      if (hash !== state.auth.hash) {
        return { ok: false, error: "That password is not correct. Try again." };
      }
      state.auth = { ...state.auth, signedIn: true, mode: "account", lastLoginAt: Date.now() };
      save();
      return { ok: true };
    },
    async signUp({ name, email, password }) {
      const em = String(email || "").trim().toLowerCase();
      const issue = passwordIssue(password);
      if (issue) return { ok: false, error: issue };
      if (state.auth.hash && !isDemoAccount()) {
        const existing = String(state.user.email || "").trim().toLowerCase();
        return {
          ok: false,
          error:
            em === existing
              ? "An account already exists for this email. Sign in instead."
              : "This browser already has a local account. Sign in, or reset demo data to create a new one."
        };
      }
      const salt = randomHex(16);
      const hash = await hashPassword(password, salt);
      state.user = { name: String(name || "").trim(), email: String(email || "").trim() };
      state.auth = {
        ...state.auth,
        signedIn: true,
        mode: "account",
        salt,
        hash,
        createdAt: Date.now(),
        lastLoginAt: Date.now()
      };
      save();
      return { ok: true };
    },
    signInAsGuest() {
      state.auth = { ...state.auth, signedIn: true, mode: "guest", lastLoginAt: Date.now() };
      save();
      return { ok: true };
    },
    signOut() {
      state.auth = { ...state.auth, signedIn: false, mode: "" };
      save();
    },
    async changePassword({ current, next }) {
      if (!state.auth.hash) {
        return { ok: false, error: "No local account exists yet. Create one from the sign-in screen." };
      }
      const cur = await hashPassword(current, state.auth.salt);
      if (cur !== state.auth.hash) {
        return { ok: false, error: "Your current password is not correct." };
      }
      const issue = passwordIssue(next);
      if (issue) return { ok: false, error: issue };
      const salt = randomHex(16);
      state.auth = { ...state.auth, salt, hash: await hashPassword(next, salt) };
      save();
      return { ok: true };
    }
  };

  systemDark.addEventListener("change", () => {
    if (state.prefs.theme === "system") applyPrefs();
  });

  /* ---------- domain helpers ---------- */
  function deviceFor(obj) {
    if (!obj || !obj.deviceId) return null;
    return state.devices.find((d) => d.id === obj.deviceId) || null;
  }
  function deviceName(obj) {
    const d = deviceFor(obj);
    return d ? d.name : "No tracker assigned";
  }
  function objectForDevice(device) {
    if (!device || !device.objectId) return null;
    return state.objects.find((o) => o.id === device.objectId) || null;
  }
  function objectStatus(obj) {
    const d = deviceFor(obj);
    if (!d) return "unassigned";
    if (d.status === "offline") return "offline";
    if (obj.status === "attention" || d.battery <= 20) return "attention";
    if (obj.status === "nearby") return "nearby";
    return "connected";
  }
  function statusMeta(status) {
    switch (status) {
      case "nearby":
        return { label: "Nearby", cls: "badge--ok" };
      case "attention":
        return { label: "Needs attention", cls: "badge--warn" };
      case "offline":
        return { label: "Tracker offline", cls: "badge--danger" };
      case "unassigned":
        return { label: "No tracker", cls: "badge--muted" };
      default:
        return { label: "Connected", cls: "badge--ok" };
    }
  }
  function objBattery(obj) {
    const d = deviceFor(obj);
    return d ? d.battery : null;
  }
  function needsAttention(obj) {
    const s = objectStatus(obj);
    return s === "attention" || s === "offline" || s === "unassigned";
  }
  function addActivity(entry) {
    state.activity.unshift({
      id: uid("a"),
      ts: Date.now(),
      ...entry
    });
    state.activity = state.activity.slice(0, 60);
    save();
  }
  function fmtTime(ts) {
    return new Date(ts).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit"
    });
  }
  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }
  function timeAgo(ts) {
    const diff = Date.now() - new Date(ts).getTime();
    const m = Math.round(diff / 60000);
    if (m < 1) return "Just now";
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} hr${h === 1 ? "" : "s"} ago`;
    const d = Math.round(h / 24);
    if (d === 1) return "Yesterday";
    if (d < 7) return `${d} days ago`;
    return fmtDate(ts);
  }
  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  }
  function firstName() {
    return (state.user.name || "there").trim().split(/\s+/)[0];
  }
  function batteryMeta(level) {
    if (level == null) return { cls: "badge--muted", label: "—" };
    if (level <= 20) return { cls: "badge--danger", label: `${level}%` };
    if (level <= 35) return { cls: "badge--warn", label: `${level}%` };
    return { cls: "badge--ok", label: `${level}%` };
  }

  /* ---------- sound engine ---------- */
  let audioCtx = null;
  let activeNodes = [];
  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function tone(freq, dur, when = 0, type = "sine", gain = 0.05) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    activeNodes.push(osc);
    osc.onended = () => {
      activeNodes = activeNodes.filter((n) => n !== osc);
    };
  }
  function stopAllSound() {
    activeNodes.forEach((n) => {
      try {
        n.stop();
      } catch (e) {}
    });
    activeNodes = [];
  }
  const sound = {
    click() {
      if (!state.prefs.appSound || !state.prefs.buttonSounds) return;
      tone(760, 0.05, 0, "sine", 0.018 * (state.prefs.volume / 100) + 0.006);
    },
    success() {
      if (!state.prefs.appSound || !state.prefs.notificationSounds) return;
      const v = (state.prefs.volume / 100) * 0.06;
      tone(660, 0.16, 0, "sine", v);
      tone(880, 0.24, 0.14, "sine", v);
    },
    notify() {
      if (!state.prefs.appSound || !state.prefs.notificationSounds) return;
      const v = (state.prefs.volume / 100) * 0.05;
      tone(540, 0.1, 0, "sine", v);
      tone(720, 0.14, 0.11, "sine", v);
    },
    error() {
      if (!state.prefs.appSound) return;
      tone(240, 0.18, 0, "triangle", 0.05);
      tone(180, 0.22, 0.16, "triangle", 0.04);
    },
    tracker(pattern = state.prefs.trackerPattern) {
      if (!state.prefs.trackerSound) return;
      const v = (state.prefs.trackerVolume / 100) * 0.1;
      if (pattern === "chirp") {
        tone(1500, 0.06, 0, "sine", v);
        tone(1750, 0.06, 0.09, "sine", v);
        tone(2000, 0.09, 0.18, "sine", v);
      } else if (pattern === "alarm") {
        for (let i = 0; i < 4; i++) {
          tone(880, 0.14, i * 0.24, "square", v * 0.55);
          tone(1100, 0.14, i * 0.24 + 0.12, "square", v * 0.45);
        }
      } else {
        tone(1180, 0.12, 0, "sine", v);
        tone(1180, 0.12, 0.22, "sine", v * 0.85);
      }
    },
    stop: stopAllSound
  };

  /* ---------- voice / captions / sr ---------- */
  let captionTimer = null;
  function showCaption(text) {
    const bar = document.getElementById("caption-bar");
    if (!bar) return;
    if (!state.prefs.captions) {
      bar.classList.remove("is-visible");
      return;
    }
    bar.textContent = text;
    bar.classList.add("is-visible");
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => bar.classList.remove("is-visible"), 5000);
  }
  function srStatus(text) {
    const region = document.getElementById("sr-status");
    if (region) region.textContent = text;
  }
  function speak(text, opts = {}) {
    const allow =
      opts.force ||
      state.prefs.voiceGuidance ||
      (opts.proximity && state.prefs.spokenProximity);
    if (!allow || !("speechSynthesis" in window)) return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = Number(state.prefs.voiceRate) || 1;
      if (state.prefs.voiceName) {
        const voices = window.speechSynthesis.getVoices();
        const v = voices.find((x) => x.name === state.prefs.voiceName);
        if (v) u.voice = v;
      }
      window.speechSynthesis.speak(u);
      showCaption(text);
      srStatus(text);
      return true;
    } catch (e) {
      return false;
    }
  }
  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  const voice = {
    speak,
    stop: stopSpeaking,
    supported: () => "speechSynthesis" in window,
    voices() {
      if (!("speechSynthesis" in window)) return [];
      return window.speechSynthesis
        .getVoices()
        .filter((v) => /^en/i.test(v.lang))
        .slice(0, 30);
    }
  };

  /* ---------- toast / flash / vibrate ---------- */
  function toast(message, type = "info", title) {
    if (!state.prefs.visualNotifications && type !== "error") {
      srStatus(message);
      return;
    }
    let stack = $(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const icons = {
      success: "check",
      error: "alert",
      warn: "alert",
      info: "info"
    };
    const el = document.createElement("div");
    el.className = `toast toast--${type}`;
    el.setAttribute("role", "status");
    el.innerHTML = `${icon(icons[type] || "info")}<div><strong>${escapeHTML(message)}</strong>${
      title ? `<span>${escapeHTML(title)}</span>` : ""
    }</div>`;
    stack.appendChild(el);
    srStatus(title ? `${message}. ${title}` : message);
    if (state.prefs.vibration && navigator.vibrate && type !== "error") {
      navigator.vibrate(type === "success" ? 40 : 18);
    }
    setTimeout(() => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 220);
    }, 4200);
  }
  function vibrate(pattern) {
    if (state.prefs.vibration && navigator.vibrate) navigator.vibrate(pattern);
  }
  let flashTimer = null;
  function flash(duration = 5000) {
    let overlay = $(".flash-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "flash-overlay";
      overlay.setAttribute("aria-hidden", "true");
      document.body.appendChild(overlay);
    }
    overlay.classList.add("is-on");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => overlay.classList.remove("is-on"), duration);
    return () => {
      overlay.classList.remove("is-on");
      clearTimeout(flashTimer);
    };
  }
  function flashAlerts() {
    return state.prefs.flashAlerts;
  }
  function refreshFlashPreference() {}

  /* ---------- modal ---------- */
  let openDialogs = 0;
  function openModal(html, opts = {}) {
    const dlg = document.createElement("dialog");
    dlg.className = "modal";
    dlg.innerHTML = `<div class="modal-card${opts.wide ? " modal-card--wide" : ""}">${html}</div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener("close", () => {
      dlg.remove();
      openDialogs = Math.max(0, openDialogs - 1);
      if (!openDialogs) document.body.classList.remove("no-scroll");
      if (opts.onClose) opts.onClose();
    });
    $$("[data-close]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
    openDialogs++;
    document.body.classList.add("no-scroll");
    dlg.showModal();
    const focusTarget = $("[autofocus]", dlg) || $("input,select,textarea,button", dlg);
    if (focusTarget) setTimeout(() => focusTarget.focus(), 40);
    if (opts.onOpen) opts.onOpen(dlg);
    return { dialog: dlg, close: () => dlg.close(), el: dlg };
  }

  function confirmDialog({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false }) {
    return new Promise((resolve) => {
      const m = openModal(
        `<div class="modal-head"><div><h2>${escapeHTML(title)}</h2><p>${escapeHTML(message)}</p></div>
          <button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
        <div class="modal-actions">
          <button class="btn btn--ghost" data-cancel>${escapeHTML(cancelLabel)}</button>
          <button class="btn ${danger ? "btn--danger" : ""}" data-ok>${escapeHTML(confirmLabel)}</button>
        </div>`,
        {
          onOpen(dlg) {
            $("[data-cancel]", dlg).addEventListener("click", () => {
              resolve(false);
              m.close();
            });
            $("[data-ok]", dlg).addEventListener("click", () => {
              resolve(true);
              m.close();
            });
          },
          onClose: () => resolve(false)
        }
      );
    });
  }

  /* ---------- search ---------- */
  function openSearch(prefix = "") {
    const target = prefix || "app.html";
    const results = state.objects;
    const m = openModal(
      `<div class="modal-head"><div><h2>Search your things</h2><p>Find a registered object and start locating it.</p></div>
       <button class="icon-btn" data-close aria-label="Close search">${icon("close")}</button></div>
       <div class="search-box">${icon("search")}<input type="search" id="fm-search-input" placeholder="Try “keys”, “wallet” or “living room”" aria-label="Search objects" autofocus></div>
       <div class="search-results" id="fm-search-results"></div>`,
      { wide: true }
    );
    const input = $("#fm-search-input", m.el);
    const box = $("#fm-search-results", m.el);
    function render(q) {
      const term = q.trim().toLowerCase();
      const list = results.filter(
        (o) =>
          !term ||
          o.name.toLowerCase().includes(term) ||
          catLabel(o.category).toLowerCase().includes(term) ||
          (o.room || "").toLowerCase().includes(term)
      );
      if (!list.length) {
        box.innerHTML = `<div class="search-empty">No objects match “${escapeHTML(q)}”. Try another name or room.</div>`;
        return;
      }
      box.innerHTML = list
        .map(
          (o) => `<a class="search-result" href="${target}#/find?id=${encodeURIComponent(o.id)}">
            <img src="${objImg(o)}" alt="" />
            <div><strong>${escapeHTML(o.name)}</strong><span>${catLabel(o.category)} · ${escapeHTML(o.room || "Room unknown")}</span></div>
            <span class="badge ${statusMeta(objectStatus(o)).cls}" style="margin-left:auto">${statusMeta(objectStatus(o)).label}</span>
          </a>`
        )
        .join("");
      $$(".search-result", box).forEach((a) =>
        a.addEventListener("click", () => m.close())
      );
    }
    render("");
    input.addEventListener("input", () => render(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = $(".search-result", box);
        if (first) first.click();
      }
    });
  }

  /* ---------- misc wiring ---------- */
  function hydrateIcons(root = document) {
    $$("[data-icon]", root).forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
    });
  }

  function wireCommon() {
    hydrateIcons();
    applyPrefs();
    $$("[data-theme-toggle]").forEach((b) =>
      b.addEventListener("click", toggleTheme)
    );
    $$("[data-search-open]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.preventDefault();
        openSearch(b.dataset.searchOpen || "");
      })
    );
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".btn, .icon-btn, .switch input");
      if (b) sound.click();
    });
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-feedback-open]")) { e.preventDefault(); openFeedback(); }
      else if (e.target.closest("[data-feedback-inbox]")) { e.preventDefault(); openFeedbackInbox(); }
    });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if ($("[data-search-open]")) {
          e.preventDefault();
          openSearch($("[data-search-open]").dataset.searchOpen || "");
        }
      }
    });
    window.addEventListener("load", () => {
      function fillVoices() {
        const sel = document.getElementById("voice-select");
        if (!sel) return;
        const voices = voice.voices();
        const current = state.prefs.voiceName;
        sel.innerHTML =
          `<option value="">System default</option>` +
          voices
            .map(
              (v) =>
                `<option value="${escapeHTML(v.name)}" ${v.name === current ? "selected" : ""}>${escapeHTML(v.name)}</option>`
            )
            .join("");
      }
      fillVoices();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = fillVoices;
      }
    });
  }

  /* ---------- feedback (Digital LEAP parity, local outbox) ---------- */
  const FEEDBACK_KEY = "findmate.feedback.v1";
  const RATING_WORDS = { 1: "Very poor", 2: "Poor", 3: "Fair", 4: "Good", 5: "Excellent" };
  const PAGE_WORDS = {
    dashboard: "Dashboard", items: "My Items", find: "Find an Item", map: "Home Map",
    diva: "DIVA AI", devices: "Devices", activity: "Activity", accessibility: "Accessibility",
    settings: "Settings", onboarding: "Setup", auth: "Sign in"
  };
  function feedbackAll() {
    try {
      const a = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function feedbackSave(list) {
    try { localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function feedbackAdd(entry) {
    const list = feedbackAll();
    list.unshift(entry);
    feedbackSave(list);
    return entry;
  }
  function feedbackRemove(id) { feedbackSave(feedbackAll().filter((f) => f.id !== id)); }
  function feedbackClear() { feedbackSave([]); }
  function feedbackRoute() {
    return location.hash.replace(/^#\/?/, "").split("?")[0] || "dashboard";
  }
  function feedbackExport() {
    const list = feedbackAll();
    if (!list.length) return;
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "findmate-feedback.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast("Feedback exported", "success", "findmate-feedback.json is ready to share with the team.");
  }

  function openFeedback() {
    const route = feedbackRoute();
    const m = openModal(
      `<div class="modal-head"><div>
          <p class="feedback-eyebrow">${icon("chat")} Your voice</p>
          <h2>How is FindMate working for you?</h2>
          <p>Rate the design and tell us what to keep or change.</p>
        </div>
        <button class="icon-btn" data-close aria-label="Close feedback">${icon("close")}</button></div>
      <form class="modal-body" id="feedback-form">
        <div class="field">
          <span class="field-label" id="feedback-rating-label">Your rating</span>
          <div class="rating-scale" role="radiogroup" aria-labelledby="feedback-rating-label">
            ${[1, 2, 3, 4, 5].map((v) => `<label class="rating-option">
              <input type="radio" name="rating" value="${v}">
              <span class="rating-num">${v}</span>
              <span class="rating-word">${RATING_WORDS[v]}</span>
            </label>`).join("")}
          </div>
        </div>
        <div class="field">
          <label for="feedback-thoughts">What are your thoughts?</label>
          <textarea class="textarea" id="feedback-thoughts" name="thoughts" rows="3" maxlength="1000" placeholder="What works well? What feels slow or confusing?"></textarea>
        </div>
        <div class="field">
          <label for="feedback-suggestions">What should we add or improve?</label>
          <textarea class="textarea" id="feedback-suggestions" name="suggestions" rows="3" maxlength="1000" placeholder="One change that would make FindMate better for you."></textarea>
        </div>
        <p class="feedback-error" id="feedback-error" role="alert" hidden></p>
        <p class="hint feedback-hint">${icon("lock")} Saved on this device only — FindMate is a demonstration. Export it from Settings to share with the team.</p>
      </form>
      <div class="modal-actions" id="feedback-actions">
        <button class="btn btn--ghost" type="button" data-close>Not now</button>
        <button class="btn" type="submit" form="feedback-form" id="feedback-send">${icon("send")} Send feedback</button>
      </div>
      <div class="feedback-done" id="feedback-done" hidden>
        <div class="done-mark" aria-hidden="true">${icon("check")}</div>
        <h3>Thank you for helping</h3>
        <p>Your feedback is saved on this device. Review or export it any time from Settings → Help &amp; support.</p>
        <div class="modal-actions"><button class="btn" type="button" data-close>Close</button></div>
      </div>`
    );
    const form = $("#feedback-form", m.el);
    const actions = $("#feedback-actions", m.el);
    const done = $("#feedback-done", m.el);
    const err = $("#feedback-error", m.el);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      const picked = form.querySelector('input[name="rating"]:checked');
      if (!picked) {
        err.textContent = "Choose a rating from 1 to 5.";
        err.hidden = false;
        form.querySelector('input[name="rating"]').focus();
        return;
      }
      feedbackAdd({
        id: uid(),
        rating: Number(picked.value),
        thoughts: $("#feedback-thoughts", form).value.trim().slice(0, 1000),
        suggestions: $("#feedback-suggestions", form).value.trim().slice(0, 1000),
        page: route,
        name: (state.user && state.user.name) || "Guest",
        at: new Date().toISOString()
      });
      form.hidden = true;
      actions.hidden = true;
      done.hidden = false;
      const closeBtn = done.querySelector("[data-close]");
      if (closeBtn) closeBtn.focus({ preventScroll: true });
      toast("Thank you. Your feedback has been recorded.", "success");
      srStatus("Feedback saved on this device.");
    });
  }

  function openFeedbackInbox() {
    const m = openModal(
      `<div class="modal-head"><div><h2>Your feedback</h2><p id="fb-count"></p></div>
        <button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
      <div class="modal-body feedback-inbox" id="fb-inbox"></div>
      <div class="modal-actions">
        <button class="btn btn--ghost" type="button" id="feedback-clear">${icon("trash")} Clear all</button>
        <button class="btn btn--soft" type="button" id="feedback-export">${icon("download")} Export JSON</button>
        <button class="btn" type="button" data-close>Done</button>
      </div>`,
      { wide: true }
    );
    const body = $("#fb-inbox", m.el);
    const count = $("#fb-count", m.el);
    const exportBtn = $("#feedback-export", m.el);
    const clearBtn = $("#feedback-clear", m.el);
    function entryHTML(f) {
      const page = PAGE_WORDS[f.page] || f.page || "App";
      return `<article class="feedback-entry">
        <div class="feedback-entry-top">
          <span class="feedback-rating" data-rating="${f.rating}">${f.rating}<small>/5</small></span>
          <div class="feedback-entry-meta"><strong>${RATING_WORDS[f.rating] || "Rated"}</strong><span>${escapeHTML(page)} · ${timeAgo(f.at)}</span></div>
          <button class="icon-btn feedback-del" data-del="${f.id}" aria-label="Delete this feedback">${icon("trash")}</button>
        </div>
        ${f.thoughts ? `<p class="feedback-text">${escapeHTML(f.thoughts)}</p>` : ""}
        ${f.suggestions ? `<p class="feedback-text feedback-sugg">${icon("sparkle")}<span>${escapeHTML(f.suggestions)}</span></p>` : ""}
      </article>`;
    }
    function paint() {
      const list = feedbackAll();
      count.textContent = `${list.length} response${list.length === 1 ? "" : "s"} saved on this device.`;
      body.innerHTML = list.length
        ? list.map(entryHTML).join("")
        : `<div class="feedback-empty">${icon("chat")}<p>No feedback yet. Use “Share feedback” to tell the team how the design feels.</p></div>`;
      exportBtn.hidden = !list.length;
      clearBtn.hidden = !list.length;
      $$("[data-del]", body).forEach((b) =>
        b.addEventListener("click", async () => {
          const ok = await confirmDialog({
            title: "Delete this feedback?",
            message: "This response will be removed from this device.",
            confirmLabel: "Delete",
            danger: true
          });
          if (!ok) return;
          feedbackRemove(b.dataset.del);
          toast("Feedback deleted", "info");
          paint();
        })
      );
    }
    exportBtn.addEventListener("click", feedbackExport);
    clearBtn.addEventListener("click", async () => {
      const ok = await confirmDialog({
        title: "Clear all feedback?",
        message: "Every saved response on this device will be removed. Export first if you want to keep them.",
        confirmLabel: "Clear all",
        danger: true
      });
      if (!ok) return;
      feedbackClear();
      toast("Feedback cleared", "info");
      paint();
    });
    paint();
  }

  window.FM = {
    state: () => state,
    get prefs() {
      return state.prefs;
    },
    setState,
    save,
    onChange,
    resetAll,
    setPref,
    applyPrefs,
    toggleTheme,
    resolveTheme,
    helpers: {
      $, $$, icon, escapeHTML, uid, catImg, objImg, catLabel, deviceFor, deviceName,
      objectForDevice, objectStatus, statusMeta, objBattery, needsAttention,
      addActivity, fmtTime, fmtDate, timeAgo, greeting, firstName, batteryMeta,
      hoursAgo, ROOMS, CATEGORIES, SKINS, skinById, TRACKER_PATTERNS, DEVICE_IMG,
      passwordIssue
    },
    sound,
    voice,
    auth,
    showCaption,
    srStatus,
    toast,
    vibrate,
    flash,
    openModal,
    confirm: confirmDialog,
    openSearch,
    feedback: {
      open: openFeedback,
      inbox: openFeedbackInbox,
      all: feedbackAll,
      export: feedbackExport
    },
    hydrateIcons,
    wireCommon
  };
})();
