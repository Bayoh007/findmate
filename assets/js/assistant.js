/* FindMate assistant: an on-device guide that can answer questions and navigate */
(function () {
  "use strict";
  const FM = window.FM;
  const { $, icon, escapeHTML, firstName, catLabel, deviceName } = FM.helpers;

  const MAX_HISTORY = 60;
  const STOP = new Set(
    "the my a an for to of in on is are was were where what how do does i you me please can could find locate looking look search open go show take help with about and or it its this that at be am need want track tracking".split(" ")
  );

  let history = [];
  let root = null;
  let fab;
  let panel;
  let logEl;
  let quickEl;
  let input;
  let speakBtn;
  let micBtn;
  let panelOpen = false;
  let typingTimer = null;
  let autoTimer = null;
  let mounted = false;
  let observer = null;

  let recognition = null;
  let listening = false;
  let voiceHeld = false;
  let voiceTranscript = "";
  let voicePrefix = "";
  let voiceError = "";
  let voiceCancelled = false;

  /* ---------- helpers ---------- */
  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[^a-z0-9'? ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stripTags(html) {
    const div = document.createElement("div");
    div.innerHTML = String(html).replace(/<br\s*\/?>/gi, ". ");
    return (div.textContent || "").replace(/\s+/g, " ").trim();
  }

  function currentRoute() {
    const raw = location.hash.replace(/^#\/?/, "");
    return raw.split("?")[0] || "dashboard";
  }

  function isAvailable() {
    return FM.auth.isSignedIn() && !document.body.classList.contains("onboarding-mode");
  }

  function nav(label, href, click) {
    return { label, href, click };
  }

  function act(label, doIt) {
    return { label, do: doIt };
  }

  function names(list) {
    return list.map((x) => escapeHTML(x.name)).join(", ");
  }

  /* ---------- action handlers ---------- */
  const DO_ACTIONS = {
    themeDark() {
      FM.setPref("theme", "dark");
      reply("Dark mode is on. You can fine-tune it under Appearance in Settings.", [
        nav("Open appearance", "#/settings?tab=appearance")
      ]);
    },
    themeLight() {
      FM.setPref("theme", "light");
      reply("Light mode is on. You can fine-tune it under Appearance in Settings.", [
        nav("Open appearance", "#/settings?tab=appearance")
      ]);
    },
    captionsOn() {
      FM.setPref("captions", true);
      reply("Captions are on. Speech and tracker sounds will now show as text at the bottom of the screen.", [
        nav("Accessibility centre", "#/accessibility")
      ]);
    },
    captionsOff() {
      FM.setPref("captions", false);
      reply("Captions are off. You can switch them back on any time.", [
        nav("Accessibility centre", "#/accessibility")
      ]);
    },
    simpleModeOn() {
      FM.setPref("simpleMode", true);
      reply("Simple Mode is on. Optional screens and advanced settings are hidden to reduce clutter.", [
        nav("Accessibility centre", "#/accessibility")
      ]);
    },
    simpleModeOff() {
      FM.setPref("simpleMode", false);
      reply("Simple Mode is off. All screens are visible again.", [
        nav("Accessibility centre", "#/accessibility")
      ]);
    },
    voiceOn() {
      FM.setPref("voiceGuidance", true);
      reply("Voice guidance is on. I’ll read key guidance aloud, including my replies.", [
        nav("Accessibility centre", "#/accessibility")
      ]);
    },
    voiceOff() {
      FM.setPref("voiceGuidance", false);
      FM.voice.stop();
      reply("Voice guidance is off. Captions and spoken words will no longer be read aloud.", [
        nav("Accessibility centre", "#/accessibility")
      ]);
    }
  };

  /* ---------- data-aware answers ---------- */
  function objectMatches(text) {
    const s = FM.state();
    const words = text.split(" ").filter((w) => w.length > 2 && !STOP.has(w));
    return s.objects
      .map((o) => {
        const name = normalize(o.name);
        const room = normalize(o.room || "");
        const cat = normalize(catLabel(o.category));
        const dev = o.deviceId ? normalize(deviceName(o)) : "";
        let score = 0;
        if (name && text.includes(name)) score += 12;
        for (const w of words) {
          if (name.includes(w)) score += 5;
          if (room.includes(w)) score += 2;
          if (cat.includes(w)) score += 1;
          if (dev.includes(w)) score += 1;
        }
        return { o, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  function statusReply() {
    const s = FM.state();
    const unassigned = s.objects.filter((o) => !o.deviceId);
    const offline = s.devices.filter((d) => d.status === "offline");
    const low = s.devices.filter((d) => d.battery <= 20);
    const bits = [];
    bits.push(
      `You have <strong>${s.objects.length}</strong> item${s.objects.length === 1 ? "" : "s"} and <strong>${s.devices.length}</strong> tracker${s.devices.length === 1 ? "" : "s"}.`
    );
    if (unassigned.length) {
      bits.push(
        `${unassigned.length} item${unassigned.length === 1 ? "" : "s"} still need${unassigned.length === 1 ? "s" : ""} a tracker: ${names(unassigned)}.`
      );
    }
    if (offline.length) bits.push(`Offline right now: ${names(offline)}.`);
    if (low.length) bits.push(`Low battery: ${names(low)}.`);
    if (!offline.length && !low.length && s.devices.length) bits.push("All trackers are connected and charged.");
    if (!s.objects.length) bits.push("Register your first item to get started.");
    const actions = [nav("Open My Items", "#/items"), nav("Open Devices", "#/devices")];
    return { html: bits.join(" "), actions };
  }

  function unassignedReply() {
    const unassigned = FM.state().objects.filter((o) => !o.deviceId);
    if (!unassigned.length) {
      return {
        html: "Every item has a tracker assigned. Nothing needs pairing right now.",
        actions: [nav("Open My Items", "#/items")]
      };
    }
    return {
      html: `These items have no tracker yet: ${names(unassigned)}. Open an item in My Items and choose a tracker to assign.`,
      actions: [nav("Open My Items", "#/items"), nav("Manage devices", "#/devices")]
    };
  }

  function batteryReply() {
    const devices = FM.state().devices;
    if (!devices.length) {
      return {
        html: "There are no trackers yet. Pair a demo tracker and I can keep an eye on its battery for you.",
        actions: [nav("Pair a tracker", "#/devices", "#add-device")]
      };
    }
    const list = devices
      .map((d) => `<strong>${escapeHTML(d.name)}</strong> — ${d.battery}%${d.status === "offline" ? " (offline)" : ""}`)
      .join("<br>");
    const low = devices.filter((d) => d.battery <= 20);
    return {
      html: `${list}${low.length ? "<br><br>At least one tracker is low — recharge it before your next search." : "<br><br>All batteries are above 20%."}`,
      actions: [nav("Open Devices", "#/devices")]
    };
  }

  function offlineReply() {
    const offline = FM.state().devices.filter((d) => d.status === "offline");
    if (!offline.length) {
      return {
        html: "No trackers are offline right now. Every simulated device is connected.",
        actions: [nav("Open Devices", "#/devices")]
      };
    }
    return {
      html: `${names(offline)} ${offline.length === 1 ? "is" : "are"} offline, so finding is paused for any item on ${offline.length === 1 ? "it" : "them"}. Open Devices and choose Reconnect to simulate restoring the link.`,
      actions: [nav("Open Devices", "#/devices")]
    };
  }

  function findReply(text) {
    const s = FM.state();
    const matches = objectMatches(text);
    if (!s.objects.length) {
      return {
        html: "There are no items registered yet. Add your first item and assign a tracker, then I can open its finder for you.",
        actions: [nav("Register an item", "#/items", "#add-item"), nav("Open My Items", "#/items")]
      };
    }
    if (matches.length === 1) {
      const o = matches[0].o;
      const where = o.room ? ` is usually in the <strong>${escapeHTML(o.room)}</strong>` : "";
      return {
        html: `Your <strong>${escapeHTML(o.name)}</strong>${where}. Choose <strong>Open finder</strong> below, then press <strong>Start Finding</strong> to follow the simulated signal through four proximity states.`,
        speech: `Your ${o.name} is usually in the ${o.room || "home"}. Choose Open finder, then press Start Finding.`,
        actions: [
          nav("Open finder", `#/find?id=${encodeURIComponent(o.id)}`),
          nav("Open My Items", "#/items")
        ]
      };
    }
    if (matches.length > 1) {
      return {
        html: "I found a few possible matches. Which one should we track?",
        actions: matches
          .slice(0, 4)
          .map((m) => nav(m.o.name, `#/find?id=${encodeURIComponent(m.o.id)}`))
      };
    }
    return {
      html: "I can open Find an Item, where you choose an object and follow four simulated proximity states. If you’re looking for something new, register it first.",
      actions: [nav("Open Find an Item", "#/find"), nav("Register an item", "#/items", "#add-item")]
    };
  }

  function routeReply(route) {
    const map = {
      dashboard: ["Dashboard", "Here’s your home screen with quick status and recent activity.", "#/dashboard"],
      items: ["My Items", "My Items lists everything you’ve registered and lets you add, edit or delete objects.", "#/items"],
      find: ["Find an Item", "The finder shows an object, a simulated signal and four proximity states.", "#/find"],
      devices: ["Devices", "Devices is where you pair, reconnect and check the battery of simulated trackers.", "#/devices"],
      activity: ["Activity History", "Activity lists each simulated search with the item, room, result and timing.", "#/activity"],
      accessibility: ["Accessibility", "The Accessibility centre combines voice, captions, visual alerts and Simple Mode.", "#/accessibility"],
      settings: ["Settings", "Settings covers appearance, sound, accessibility defaults, devices and your account.", "#/settings"]
    };
    const m = map[route];
    if (!m) return null;
    return {
      html: m[1],
      actions: [nav(`Open ${m[0]}`, m[2])]
    };
  }

  function fallback() {
    return {
      html: "I didn’t quite catch that. I’m best at finding items, opening screens and explaining how FindMate works. Try “find my wallet”, “open devices” or “switch to dark mode”.",
      actions: [
        nav("Find an item", "#/find"),
        nav("Add an item", "#/items", "#add-item"),
        nav("Accessibility", "#/accessibility")
      ]
    };
  }

  /* ---------- intent matching ---------- */
  function answer(raw) {
    const t = normalize(raw);
    const s = FM.state();

    if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t)) {
      return {
        html: `Hi ${escapeHTML(firstName())} — what can I help you with? I can find an item, pair a tracker or take you anywhere in FindMate.`,
        actions: [
          nav("Find an item", "#/find"),
          nav("What needs attention?", "#/activity"),
          nav("Open Settings", "#/settings")
        ]
      };
    }
    if (/\b(thanks|thank you|cheers|nice one)\b/.test(t)) {
      return {
        html: "Anytime. If you want, I can open a screen or check your trackers next.",
        actions: [nav("Open Dashboard", "#/dashboard"), nav("Check devices", "#/devices")]
      };
    }
    if (/(what can you do|what do you do|how can you help|help me use|what are you|commands|capabilities)/.test(t)) {
      return {
        html: "I can help with three things:<br>• <strong>Finding</strong> — “find my keys”<br>• <strong>Getting around</strong> — “open devices”, “go to settings”<br>• <strong>Changing things</strong> — “switch to dark mode”, “turn on captions”<br><br>You can also ask “what needs attention?” for a quick check.",
        actions: [
          nav("Find an item", "#/find"),
          nav("Change theme", "#/settings?tab=appearance"),
          nav("Accessibility", "#/accessibility")
        ]
      };
    }

    if (/(proximity|how (does|do|will).*(find|search|signal|radar)|four states|far away|very close)/.test(t)) {
      return {
        html: "Finding moves through four simulated states: <strong>Far Away</strong>, <strong>Getting Closer</strong>, <strong>Very Close</strong> and <strong>Object Found</strong>. Sounds and the flashing light are simulated too — this prototype never claims exact indoor positioning.",
        actions: [nav("Try the finder", "#/find")]
      };
    }
    if (/(sign out|log ?out|switch account|password|email address|profile)/.test(t)) {
      return {
        html: "Open Settings → Account to edit your profile or sign out. Signing out returns you to the sign-in screen, and your demo data stays on this device.",
        actions: [nav("Open Account settings", "#/settings?tab=account")]
      };
    }
    if (/(privacy|upload|cloud|local storage|where.*(data|information)|is my data)/.test(t)) {
      return {
        html: "Everything stays in this browser’s local storage — objects, devices, history, preferences and a salted password hash. Nothing is uploaded, and tracker readings are simulated.",
        actions: [
          nav("Read privacy note", "#/settings?tab=account", "#privacy-btn"),
          nav("Open Account settings", "#/settings?tab=account")
        ]
      };
    }
    if (/(caption|subtitle|deaf|hard of hearing)/.test(t)) {
      if (FM.prefs.captions) {
        return {
          html: "Captions are already on, so speech and tracker sounds appear as text at the bottom of every screen.",
          actions: [act("Turn captions off", "captionsOff"), nav("Accessibility centre", "#/accessibility")]
        };
      }
      return {
        html: "Captions turn spoken guidance and tracker sounds into on-screen text. I can switch them on now.",
        actions: [act("Turn on captions", "captionsOn"), nav("Accessibility centre", "#/accessibility")]
      };
    }
    if (/(simple mode|keep it simple|less clutter|reduce clutter)/.test(t)) {
      if (FM.prefs.simpleMode) {
        return {
          html: "Simple Mode is on — optional screens and advanced settings are hidden.",
          actions: [act("Turn Simple Mode off", "simpleModeOff"), nav("Accessibility centre", "#/accessibility")]
        };
      }
      return {
        html: "Simple Mode hides optional screens and advanced settings so only the essentials remain.",
        actions: [act("Turn on Simple Mode", "simpleModeOn"), nav("Accessibility centre", "#/accessibility")]
      };
    }
    if (/(voice|screen reader|blind|low vision|spoken|read aloud)/.test(t) && !/voice replies/.test(t)) {
      return {
        html: "Voice guidance reads proximity updates and key feedback aloud. The speaker button at the top of this panel controls replies too.",
        actions: [
          FM.prefs.voiceGuidance ? act("Turn voice guidance off", "voiceOff") : act("Turn voice guidance on", "voiceOn"),
          nav("Accessibility centre", "#/accessibility")
        ]
      };
    }
    if (/(battery|charge|low power|power level)/.test(t)) return batteryReply();
    if (/(offline|disconnect|lost connection)/.test(t)) return offlineReply();
    if (/(attention|wrong|problem|issue|alert|anything.*(check|wrong))/.test(t)) return statusReply();
    if (/(status|summary|overview|how many)/.test(t)) return statusReply();
    if (/(which|what|any).*(item|object).*(need|without|no|missing).*(tracker|device)|unassigned|no tracker/.test(t)) {
      return unassignedReply();
    }

    if (/(pair|connect).*(tracker|device)|new (tracker|device)|add (a )?(new )?(tracker|device)/.test(t)) {
      return {
        html: "On Devices, choose <strong>Add device</strong>. This simulates pairing a tracker without using Bluetooth, then you can assign it from My Items.",
        actions: [nav("Add a tracker", "#/devices", "#add-device"), nav("Open Devices", "#/devices")]
      };
    }
    if (/(add|register|create|new).*(item|object|thing)|track something new/.test(t)) {
      return {
        html: "I can open the item form for you. Give the item a name, pick a room and assign a tracker — everything is saved in this browser.",
        actions: [nav("Register an item", "#/items", "#add-item"), nav("Open My Items", "#/items")]
      };
    }
    if (/(choose|pick|select).*(item|object|thing)/.test(t)) {
      return {
        html: "Open Find an Item and choose any object from the grid. I can also find a specific one if you tell me its name.",
        actions: [nav("Open Find an Item", "#/find")]
      };
    }
    if (/(find|locate|where is|where's|where are|looking for|search for|track my)/.test(t) || objectMatches(t).length) {
      return findReply(t);
    }

    if (/(dark|light|theme|appearance)/.test(t)) {
      const resolved = FM.resolveTheme(FM.prefs.theme);
      if (/\bdark\b/.test(t)) {
        if (resolved === "dark") {
          return {
            html: "Dark mode is already on. I can switch you to light mode if you prefer.",
            actions: [act("Use light mode", "themeLight"), nav("Open appearance", "#/settings?tab=appearance")]
          };
        }
        return {
          html: "I can switch the whole app to dark mode right away.",
          actions: [act("Switch to dark", "themeDark"), nav("Open appearance", "#/settings?tab=appearance")]
        };
      }
      if (/\blight\b/.test(t)) {
        if (resolved === "light") {
          return {
            html: "Light mode is already on. I can switch you to dark mode instead.",
            actions: [act("Use dark mode", "themeDark"), nav("Open appearance", "#/settings?tab=appearance")]
          };
        }
        return {
          html: "I can switch the app back to light mode.",
          actions: [act("Switch to light", "themeLight"), nav("Open appearance", "#/settings?tab=appearance")]
        };
      }
      return {
        html: `You’re currently using the <strong>${resolved}</strong> theme. You can follow your system setting or pick light or dark under Appearance.`,
        actions: [
          resolved === "dark" ? act("Use light mode", "themeLight") : act("Use dark mode", "themeDark"),
          nav("Open appearance", "#/settings?tab=appearance")
        ]
      };
    }
    if (/(sound|volume|notification|vibrat|alert pattern|mute)/.test(t)) {
      return {
        html: "Sound, notification and tracker alert options live in Settings → Sound &amp; notifications. Everything is simulated, so nothing will ring a real tracker.",
        actions: [nav("Open sound settings", "#/settings?tab=sound")]
      };
    }
    if (/(activity|history|recent searches|results)/.test(t)) {
      return {
        html: "Activity History lists every simulated search with the item, room, outcome and when it happened. It’s a demo log stored only in this browser.",
        actions: [nav("Open Activity History", "#/activity")]
      };
    }
    if (/(settings|preferences)/.test(t)) {
      const tab = /account|profile|sign/.test(t) ? "account" : /access|voice|caption/.test(t) ? "accessibility" : /device|tracker/.test(t) ? "devices" : "appearance";
      return {
        html: "I’ll open Settings for you.",
        actions: [nav("Open Settings", `#/settings?tab=${tab}`)]
      };
    }
    if (/(device|tracker)/.test(t)) {
      return {
        html: "Devices shows each simulated tracker, its battery, connection and the item it’s assigned to.",
        actions: [nav("Open Devices", "#/devices"), nav("Pair a tracker", "#/devices", "#add-device")]
      };
    }
    if (/(set ?up|onboard|walkthrough|start over|replay)/.test(t)) {
      return {
        html: "You can replay the setup walkthrough, but this demo keeps your existing data. Only resetting demo data in Settings → Account clears everything.",
        actions: [nav("Replay setup", "#/onboarding"), nav("Open Account settings", "#/settings?tab=account")]
      };
    }

    const routeIntent = [
      [/\bdashboard\b|\bhome\b/, "dashboard"],
      [/\bitems?\b|\bobjects?\b|\bmy things\b/, "items"],
      [/\bfind(er)?\b|\btrack\b/, "find"],
      [/\bdevices?\b|\btrackers?\b/, "devices"],
      [/\bactivity\b|\bhistory\b/, "activity"],
      [/\baccessibility\b/, "accessibility"],
      [/\bsettings?\b|\bpreferences\b/, "settings"]
    ].find(([re]) => re.test(t));
    if (routeIntent) {
      const r = routeReply(routeIntent[1]);
      if (r) return r;
    }

    if (s.objects.length && t.length && objectMatches(t).length) return findReply(t);
    return fallback();
  }

  /* ---------- panel UI ---------- */
  function renderActions(actions) {
    if (!actions || !actions.length) return "";
    return `<div class="msg-actions">${actions
      .map((a) =>
        a.href
          ? `<button type="button" class="assistant-chip" data-ahref="${escapeHTML(a.href)}"${a.click ? ` data-aclick="${escapeHTML(a.click)}"` : ""}>${escapeHTML(a.label)}${icon("arrow-right")}</button>`
          : `<button type="button" class="assistant-chip" data-ado="${escapeHTML(a.do)}">${escapeHTML(a.label)}</button>`
      )
      .join("")}</div>`;
  }

  function messageHTML(m) {
    return m.role === "user"
      ? `<div class="msg msg--user"><div class="msg-bubble">${escapeHTML(m.text)}</div></div>`
      : `<div class="msg msg--bot"><span class="msg-who">Assistant</span><div class="msg-bubble">${m.html}</div>${renderActions(m.actions)}</div>`;
  }

  function renderLog() {
    if (!logEl) return;
    logEl.innerHTML = history.map(messageHTML).join("");
    FM.hydrateIcons(logEl);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function push(entry) {
    history.push(entry);
    while (history.length > MAX_HISTORY) {
      history.shift();
      const oldest = logEl.querySelector(".msg:not(.msg--typing)");
      if (oldest) oldest.remove();
    }
    const holder = document.createElement("div");
    holder.innerHTML = messageHTML(entry);
    const node = holder.firstElementChild;
    if (node) {
      logEl.appendChild(node);
      FM.hydrateIcons(node);
      logEl.scrollTop = logEl.scrollHeight;
    }
  }

  function welcome() {
    history = [
      {
        role: "bot",
        html: `Hi ${escapeHTML(firstName())} — I’m your FindMate guide. Type a request, or hold the mic and speak. What would you like to do?`
      }
    ];
    renderLog();
  }

  function reply(html, actions) {
    push({ role: "bot", html, actions });
    if (FM.prefs.voiceGuidance) FM.voice.speak(stripTags(html));
  }

  function showTyping() {
    hideTyping();
    const el = document.createElement("div");
    el.className = "msg msg--bot msg--typing";
    el.id = "assistant-typing";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="msg-who">Assistant</span><div class="msg-bubble"><span></span><span></span><span></span></div>`;
    logEl.appendChild(el);
    logEl.scrollTop = logEl.scrollHeight;
    FM.srStatus("Assistant is thinking.");
  }

  function hideTyping() {
    const el = $("#assistant-typing", logEl);
    if (el) el.remove();
  }

  function ask(text, opts) {
    const voice = !!(opts && opts.voice);
    if (!panelOpen) openPanel();
    const clean = String(text || "").trim();
    if (!clean) return;
    clearTimeout(autoTimer);
    push({ role: "user", text: clean });
    input.value = "";
    showTyping();
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      hideTyping();
      let answerObj;
      try {
        answerObj = answer(clean);
      } catch (err) {
        console.error(err);
        answerObj = {
          html: "Sorry — something went wrong on my side. Try another request, or open Help centre from Settings.",
          actions: [nav("Open Settings", "#/settings")]
        };
      }
      push({ role: "bot", html: answerObj.html, actions: answerObj.actions });
      if (FM.prefs.voiceGuidance) {
        FM.voice.speak(answerObj.speech || stripTags(answerObj.html));
      }
      if (voice && shouldAutoRun(clean) && answerObj.actions && answerObj.actions.length) {
        const primary = answerObj.actions[0];
        autoTimer = setTimeout(() => {
          if (!panelOpen) return;
          if (primary.href) go(primary.href, primary.click || "");
          else if (primary.do && DO_ACTIONS[primary.do]) DO_ACTIONS[primary.do]();
        }, FM.prefs.reduceMotion ? 350 : 900);
      }
    }, FM.prefs.reduceMotion ? 120 : 520);
  }

  function suggestions() {
    switch (currentRoute()) {
      case "find":
        return ["Help me choose an item", "Where is my wallet?", "How do proximity states work?"];
      case "items":
        return ["Add a new item", "Find my keys", "Which items need a tracker?"];
      case "devices":
        return ["Pair a new tracker", "Check battery levels", "Why is a tracker offline?"];
      case "activity":
        return ["What does this history show?", "Find an item", "What needs attention?"];
      case "accessibility":
        return ["Turn on captions", "Enable Simple Mode", "How does voice guidance work?"];
      case "settings":
        return ["Switch to dark mode", "Turn on captions", "How do I sign out?"];
      default:
        return ["Find an item", "Add an item", "What needs attention?", "Change theme"];
    }
  }

  function renderSuggestions() {
    quickEl.innerHTML = suggestions()
      .map((s) => `<button type="button">${escapeHTML(s)}</button>`)
      .join("");
  }

  function syncVoiceBtn() {
    if (!speakBtn) return;
    const on = !!FM.prefs.voiceGuidance;
    speakBtn.setAttribute("aria-pressed", String(on));
    speakBtn.setAttribute("aria-label", on ? "Voice replies on, turn off" : "Voice replies off, turn on");
    speakBtn.setAttribute("title", on ? "Voice replies on" : "Turn on voice replies");
    speakBtn.innerHTML = icon(on ? "sound" : "mute");
  }

  /* ---------- push-to-talk ---------- */
  const AUTO_RUN = /^(open|go|go to|show|show me|take me|navigate|launch|find|locate|switch|turn on|turn off|enable|disable|add|register|pair)\b/;
  const AUTO_RUN_BLOCKED = /sign out|log out|reset|delete|clear/;

  function shouldAutoRun(text) {
    const t = normalize(text);
    return AUTO_RUN.test(t) && !AUTO_RUN_BLOCKED.test(t);
  }

  function setListening(on) {
    listening = on;
    if (!micBtn) return;
    micBtn.classList.toggle("is-listening", on);
    micBtn.setAttribute("aria-pressed", String(on));
    micBtn.setAttribute("aria-label", on ? "Listening — release to send" : "Hold to speak");
    micBtn.title = on ? "Release to send" : "Hold to speak, release to send";
    if (panel) panel.classList.toggle("is-listening", on);
    input.placeholder = on ? "Listening… release to send" : "Ask me to find or navigate…";
  }

  function startListening() {
    if (listening) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      reply("Voice input isn’t available in this browser. Chrome and Edge support it — you can type your request here instead.");
      FM.srStatus("Voice input is not available in this browser.");
      return;
    }
    clearTimeout(autoTimer);
    voiceTranscript = "";
    voiceError = "";
    voiceCancelled = false;
    voicePrefix = input.value.trim();
    let rec;
    try {
      rec = new SR();
    } catch (err) {
      reply("Voice input couldn’t start. Please try again, or type your request.");
      return;
    }
    recognition = rec;
    rec.lang = navigator.language || "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => {
      if (voiceCancelled) return;
      setListening(true);
      FM.srStatus("Listening. Speak now, then release the button to send.");
    };
    rec.onresult = (event) => {
      if (voiceCancelled) return;
      let interim = "";
      const results = event.results || [];
      for (let i = event.resultIndex || 0; i < results.length; i++) {
        const result = results[i];
        const text = (result && result[0] && result[0].transcript) || "";
        if (result && result.isFinal) voiceTranscript += " " + text;
        else interim += " " + text;
      }
      const preview = `${voiceTranscript} ${interim}`.trim();
      if (preview) input.value = voicePrefix ? `${voicePrefix} ${preview}` : preview;
    };
    rec.onerror = (event) => {
      voiceError = (event && event.error) || "unknown";
    };
    rec.onend = () => {
      const cancelled = voiceCancelled;
      const spoken = voiceTranscript.trim();
      recognition = null;
      setListening(false);
      if (cancelled) return;
      if (spoken) {
        input.value = "";
        ask(voicePrefix ? `${voicePrefix} ${spoken}` : spoken, { voice: true });
        return;
      }
      input.value = voicePrefix;
      if (voiceError === "not-allowed" || voiceError === "service-not-allowed") {
        reply("I can’t access the microphone. Allow microphone access in your browser, or type your request instead.");
        FM.srStatus("Microphone access was blocked.");
      } else if (voiceError === "audio-capture") {
        reply("No microphone was found. You can type your request instead.");
      } else if (voiceError === "no-speech") {
        reply("I didn’t hear anything. Hold the mic, speak, then release.");
      } else if (voiceError) {
        reply("I couldn’t use the microphone just now. Try again, or type your request.");
      } else {
        reply("I didn’t catch that. Hold the mic, speak clearly, then release.");
      }
    };
    setListening(true);
    try {
      rec.start();
    } catch (err) {
      recognition = null;
      setListening(false);
      reply("Voice input couldn’t start. Please try again, or type your request.");
    }
  }

  function stopListening() {
    if (!recognition) {
      if (listening) setListening(false);
      return;
    }
    try {
      recognition.stop();
    } catch (err) {
      try {
        recognition.abort();
      } catch (e) {}
    }
  }

  function cancelListening() {
    clearTimeout(autoTimer);
    if (!recognition && !listening) return;
    voiceCancelled = true;
    const rec = recognition;
    recognition = null;
    try {
      if (rec) rec.abort();
    } catch (e) {}
    setListening(false);
    input.value = "";
  }

  function openPanel(focus = true) {
    if (!mounted || !isAvailable()) return;
    if (!history.length) welcome();
    root.classList.add("is-open");
    document.body.classList.add("assistant-open");
    panel.hidden = false;
    panelOpen = true;
    fab.setAttribute("aria-expanded", "true");
    fab.tabIndex = -1;
    renderSuggestions();
    syncVoiceBtn();
    if (focus) setTimeout(() => input.focus({ preventScroll: true }), 40);
    FM.srStatus("FindMate assistant opened.");
  }

  function closePanel(returnFocus = true) {
    if (!mounted) return;
    cancelListening();
    clearTimeout(autoTimer);
    panelOpen = false;
    panel.hidden = true;
    root.classList.remove("is-open");
    document.body.classList.remove("assistant-open");
    if (fab) {
      fab.setAttribute("aria-expanded", "false");
      fab.tabIndex = 0;
    }
    if (returnFocus) fab.focus({ preventScroll: true });
  }

  function togglePanel() {
    if (panelOpen) closePanel();
    else openPanel();
  }

  function clearConversation() {
    clearTimeout(typingTimer);
    cancelListening();
    clearTimeout(autoTimer);
    hideTyping();
    welcome();
    renderSuggestions();
    FM.srStatus("Conversation cleared.");
    input.focus();
  }

  function go(href, click) {
    if (!href) return;
    closePanel(false);
    const same = location.hash === href;
    location.hash = href;
    if (click) {
      let tries = 0;
      const attempt = () => {
        const target = document.querySelector(click);
        if (target) {
          target.click();
          return;
        }
        if (tries++ < 25) setTimeout(attempt, 100);
      };
      setTimeout(attempt, same ? 120 : 80);
    }
  }

  function syncAvailability() {
    if (!mounted) return;
    const available = isAvailable();
    root.hidden = !available;
    if (!available && panelOpen) closePanel(false);
  }

  /* ---------- mount ---------- */
  function mount() {
    if (mounted) return;
    root = document.createElement("div");
    root.className = "assistant-root";
    root.hidden = true;
    root.innerHTML = `
      <button class="assistant-fab" id="assistant-fab" type="button" aria-expanded="false" aria-controls="assistant-panel" aria-label="Open FindMate assistant" title="Ask FindMate (Ctrl + /)">
        ${icon("sparkle")}<span class="assistant-fab-label">Ask FindMate</span>
      </button>
      <section class="assistant-panel" id="assistant-panel" role="dialog" aria-label="FindMate assistant" hidden>
        <header class="assistant-head">
          <div class="assistant-id">
            <span class="assistant-avatar">${icon("chat")}</span>
            <div><strong>FindMate Assistant</strong><span>On-device guide · demo</span></div>
          </div>
          <div class="assistant-head-actions">
            <button class="icon-btn" id="assistant-voice" type="button" aria-label="Speak replies" aria-pressed="false">${icon("mute")}</button>
            <button class="icon-btn" id="assistant-clear" type="button" aria-label="Clear conversation">${icon("trash")}</button>
            <button class="icon-btn" id="assistant-close" type="button" aria-label="Close assistant">${icon("close")}</button>
          </div>
        </header>
        <div class="assistant-log" id="assistant-log" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation"></div>
        <div class="assistant-quick" id="assistant-quick" aria-label="Suggested requests"></div>
        <form class="assistant-form" id="assistant-form">
          <label class="sr-only" for="assistant-input">Ask the assistant</label>
          <input class="input" id="assistant-input" type="text" autocomplete="off" placeholder="Ask me to find or navigate…" />
          <span class="sr-only" id="assistant-mic-hint">Hold the microphone button to speak, then release to send. Your browser may ask for microphone permission.</span>
          <button class="assistant-mic" id="assistant-mic" type="button" aria-label="Hold to speak" aria-pressed="false" aria-describedby="assistant-mic-hint" title="Hold to speak, release to send">${icon("mic")}</button>
          <button class="assistant-send" type="submit" aria-label="Send message">${icon("send")}</button>
        </form>
        <p class="assistant-foot">Hold the <strong>mic</strong> to speak, release to send · <kbd>Ctrl</kbd> + <kbd>/</kbd> opens the assistant</p>
      </section>`;
    document.body.appendChild(root);

    fab = $("#assistant-fab", root);
    panel = $("#assistant-panel", root);
    logEl = $("#assistant-log", root);
    quickEl = $("#assistant-quick", root);
    input = $("#assistant-input", root);
    speakBtn = $("#assistant-voice", root);
    micBtn = $("#assistant-mic", root);
    mounted = true;

    fab.addEventListener("click", () => openPanel());
    $("#assistant-close", root).addEventListener("click", () => closePanel());
    $("#assistant-clear", root).addEventListener("click", clearConversation);
    speakBtn.addEventListener("click", () => {
      const next = !FM.prefs.voiceGuidance;
      FM.setPref("voiceGuidance", next);
      syncVoiceBtn();
      if (next) FM.voice.speak("Voice replies are on.");
    });

    $("#assistant-form", root).addEventListener("submit", (e) => {
      e.preventDefault();
      ask(input.value);
    });

    micBtn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try {
        micBtn.setPointerCapture(e.pointerId);
      } catch (err) {}
      startListening();
    });
    micBtn.addEventListener("pointerup", (e) => {
      e.preventDefault();
      stopListening();
    });
    micBtn.addEventListener("pointercancel", stopListening);
    micBtn.addEventListener("keydown", (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (!e.repeat) startListening();
    });
    micBtn.addEventListener("keyup", (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      stopListening();
    });
    micBtn.addEventListener("blur", stopListening);
    micBtn.addEventListener("contextmenu", (e) => e.preventDefault());

    logEl.addEventListener("click", (e) => {
      const hrefBtn = e.target.closest("[data-ahref]");
      if (hrefBtn) {
        go(hrefBtn.dataset.ahref, hrefBtn.dataset.aclick || "");
        return;
      }
      const doBtn = e.target.closest("[data-ado]");
      if (doBtn) {
        const fn = DO_ACTIONS[doBtn.dataset.ado];
        if (fn) fn();
      }
    });

    quickEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) ask(b.textContent.trim());
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "/" || e.key === "?")) {
        e.preventDefault();
        if (!root.hidden) togglePanel();
        return;
      }
      if (e.key === "Escape" && panelOpen && !document.querySelector("dialog[open]")) {
        closePanel();
      }
    });

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-assistant-open]");
      if (trigger) {
        e.preventDefault();
        openPanel();
      }
    });

    FM.onChange(() => {
      if (!mounted) return;
      syncVoiceBtn();
      syncAvailability();
    });

    if (window.MutationObserver) {
      observer = new MutationObserver(syncAvailability);
      observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
    window.addEventListener("hashchange", syncAvailability);

    syncVoiceBtn();
    syncAvailability();
    FM.assistant = { open: () => openPanel(), close: () => closePanel(), ask };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
