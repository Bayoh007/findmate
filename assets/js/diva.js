/* FindMate — DIVA AI assistant (OpenAI-backed, multilingual, voice) */
(function () {
  "use strict";
  const FM = window.FM;
  const { $, $$, icon, escapeHTML, objImg } = FM.helpers;
  const views = (window.FM.views = window.FM.views || {});

  const STORE = "findmate.diva.v1";
  const API = "api/diva.php";
  const MAX_HISTORY = 60;

  /* ---------------- languages ---------------- */
  const LANGS = [
    { id: "auto", label: "Auto-detect", bcp: "" },
    { id: "en", label: "English", bcp: "en-US" },
    { id: "krio", label: "Krio (Salone)", bcp: "en-SL" },
    { id: "fr", label: "Français", bcp: "fr-FR" },
    { id: "es", label: "Español", bcp: "es-ES" },
    { id: "zh", label: "中文", bcp: "zh-CN" },
    { id: "pt", label: "Português", bcp: "pt-PT" },
    { id: "ar", label: "العربية", bcp: "ar-SA" }
  ];
  const LANG_LABEL = { en: "English", krio: "Krio", fr: "Français", es: "Español", zh: "中文", pt: "Português", ar: "العربية" };
  /* Krio is not a Whisper language, so it stays on auto-detect. */
  const WHISPER_LANGS = ["en", "fr", "es", "zh", "pt", "ar", "de", "it", "ja", "ko", "ru", "hi", "tr", "nl", "pl", "sw"];
  const SILENCE_GUESSES = ["you", "thank you", "thanks for watching", "thank you for watching", "please subscribe", "subtitles by the amara.org community"];

  function detectLang(text) {
    const t = " " + text.toLowerCase() + " ";
    if (/[一-鿿]/.test(text)) return "zh";
    if (/[؀-ۿ]/.test(text)) return "ar";
    const krio = ["wetin", "abo", "una", " dem ", " dey ", " na ", " wan ", "pikin", "sabi", "boku", "kusheh", "kushɛ", "ya ", "tinap", "dɛn", "fɛn", "ɛp "];
    let k = 0;
    krio.forEach((w) => { if (t.includes(w)) k++; });
    if (k >= 2) return "krio";
    const fr = [" bonjour", " salut", " où", " ou est", "trouve", "mes ", "clés", "merci", "comment", "je ", "s'il", "ça va", "aide"];
    const es = [" hola", "dónde", "donde", "mis ", "llaves", "gracias", "cómo", "como ", "ayuda", "encuentra", "qué es", "batería"];
    const pt = [" olá", "oi ", "onde", "minhas ", "chaves", "obrigad", "como ", "ajuda", "encontra", "bateria"];
    const score = (ws) => ws.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
    const scores = { fr: score(fr), es: score(es), pt: score(pt) };
    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    if (best[1] >= 2) return best[0];
    if (k === 1 && best[1] === 0) return "krio";
    return "en";
  }

  /* ---------------- app context for the model ---------------- */
  function buildContext() {
    const st = FM.state();
    const items = st.objects.map((o) => {
      const d = st.devices.find((x) => x.id === o.deviceId);
      return `- ${o.name} (id:${o.id}, category:${o.category}, room:${o.room || "unknown"}, lastSeen:${o.lastSeen || o.room || "unknown"}, tracker:${d ? d.name + " " + d.battery + "% " + d.status : "none"})`;
    });
    const finds = st.activity.slice(0, 5).map((a) => `- ${a.name}: ${a.result} in ${a.room || "?"} (${new Date(a.ts).toLocaleString()})`);
    return [
      `User: ${st.user.name || "Guest"}${st.auth && st.auth.signedIn ? "" : " (guest)"}.`,
      `Items (${st.objects.length}):`, items.join("\n") || "- none registered",
      `Trackers: ${st.devices.map((d) => `${d.name} ${d.battery}% ${d.status}`).join("; ") || "none"}.`,
      `Recent finds:`, finds.join("\n") || "- none yet",
      `Rooms in the home: Living Room, Kitchen, Bedroom, Hallway, Study, Dining Room, Garage.`
    ].join("\n");
  }

  /* ---------------- local command layer (works offline) ---------------- */
  function findItemByName(text) {
    const t = text.toLowerCase();
    const objs = FM.state().objects;
    let best = null, bestLen = 0;
    objs.forEach((o) => {
      const n = o.name.toLowerCase();
      if (t.includes(n) && n.length > bestLen) { best = o; bestLen = n.length; }
    });
    if (best) return best;
    const cats = { keys: ["key", "clé", "cle", "llave", "chave", "钥匙", "ki "], wallet: ["wallet", "portefeuille", "cartera", "carteira", "钱包"], phone: ["phone", "téléphone", "teléfono", "telefone", "手机"], bag: ["bag", "sac", "bolsa", "包"], remote: ["remote", "télécommande", "mando", "遥控"], watch: ["watch", "montre", "reloj", "手表"] };
    for (const [cat, words] of Object.entries(cats)) {
      if (words.some((w) => t.includes(w))) {
        const o = objs.find((x) => x.category === cat);
        if (o) return o;
      }
    }
    return null;
  }

  const ROUTES = {
    dashboard: ["dashboard", "home", "accueil", "inicio", "主页"],
    items: ["my items", "items", "objets", "objetos", "物品"],
    map: ["map", "floor plan", "carte", "mapa", "地图"],
    devices: ["devices", "trackers", "appareils", "dispositivos", "设备"],
    activity: ["history", "activity", "historique", "historial", "历史"],
    settings: ["settings", "paramètres", "ajustes", "设置"],
    accessibility: ["accessibility", "accessibilité", "accesibilidad", "无障碍"],
    find: ["find an item", "start finding", "find something"]
  };

  function localCommand(text) {
    const t = text.toLowerCase().trim();
    const lang = detectLang(text);
    const say = {
      en: { found: (o) => `**${o.name}** was last seen in the **${o.lastSeen || o.room || "unknown room"}**. Tap below to start finding it.`, none: "I couldn't match that to one of your items. Try its exact name, or open My Items.", batt: "Here's how your trackers are doing:", noDev: "No trackers are registered yet. Add one on the Devices page.", nav: (r) => `Opening **${r}** for you.`, list: "Here's everything you're tracking:" },
      krio: { found: (o) => `**${o.name}** na di **${o.lastSeen || o.room || "rum we a nɔ sabi"}** dem las si am. Tap di button fɔ bigin fɛn am.`, none: "A nɔ si dat tin na yu tin dɛn. Tray di nem stret, ɔ opin My Items.", batt: "So yu tracker dɛn de:", noDev: "Yu nɔ gɛt tracker yet. Add wan na di Devices pej.", nav: (r) => "A de opin **" + r + "** fɔ yu.", list: "Dis na ɔl yu tin dɛn:" },
      fr: { found: (o) => `**${o.name}** a été vu pour la dernière fois dans **${o.lastSeen || o.room || "pièce inconnue"}**. Appuyez ci-dessous pour le chercher.`, none: "Je ne trouve pas cet objet dans votre liste. Essayez son nom exact.", batt: "Voici l'état de vos trackers :", noDev: "Aucun tracker enregistré. Ajoutez-en un dans Appareils.", nav: (r) => `J'ouvre **${r}** pour vous.`, list: "Voici tous vos objets :" },
      es: { found: (o) => `**${o.name}** se vio por última vez en **${o.lastSeen || o.room || "habitación desconocida"}**. Pulsa abajo para buscarlo.`, none: "No encuentro ese objeto en tu lista. Prueba con su nombre exacto.", batt: "Así están tus trackers:", noDev: "No hay trackers registrados. Añade uno en Dispositivos.", nav: (r) => `Abriendo **${r}** para ti.`, list: "Esto es todo lo que rastreas:" },
      zh: { found: (o) => `**${o.name}** 最后一次出现在 **${o.lastSeen || o.room || "未知房间"}**。点击下方开始查找。`, none: "没有找到这个物品，请试试它的确切名称。", batt: "你的追踪器状态如下：", noDev: "还没有注册追踪器，请在设备页面添加。", nav: (r) => `正在为你打开 **${r}**。`, list: "这是你正在追踪的所有物品：" },
      pt: { found: (o) => `**${o.name}** foi visto pela última vez em **${o.lastSeen || o.room || "divisão desconhecida"}**. Toque abaixo para procurar.`, none: "Não encontrei esse objeto na sua lista. Tente o nome exato.", batt: "Estado dos seus trackers:", noDev: "Nenhum tracker registado. Adicione um em Dispositivos.", nav: (r) => `A abrir **${r}** para si.`, list: "Isto é tudo o que está a rastrear:" },
      ar: { found: (o) => `آخر مرة شوهد فيها **${o.name}** كانت في **${o.lastSeen || o.room || "غرفة غير معروفة"}**. اضغط أدناه للبحث عنه.`, none: "لم أجد هذا العنصر في قائمتك. جرّب اسمه بالضبط.", batt: "حالة أجهزة التتبع الخاصة بك:", noDev: "لا توجد أجهزة تتبع مسجلة. أضف واحدًا من صفحة الأجهزة.", nav: (r) => `أفتح لك **${r}**.`, list: "هذه كل أغراضك المتتبعة:" }
    };
    const L = say[lang] || say.en;

    const findIntent = /\b(find|where|locate|search|lost|trouve|où|ou est|cherch|dónde|donde|encuentra|busca|找|在哪|哪里|onde|encontra|fɛn|weh|wea)\b|fɛn|wetin.*de/i.test(t) || /أين|ابحث/.test(text);
    if (findIntent) {
      const obj = findItemByName(text);
      if (obj) {
        return { lang, reply: L.found(obj), actions: [
          { label: lang === "zh" ? "开始查找" : lang === "fr" ? "Chercher" : lang === "krio" ? "Bigin fɛn" : "Start finding", hash: `#/find?id=${obj.id}` },
          { label: lang === "zh" ? "在地图上查看" : lang === "fr" ? "Voir sur la carte" : lang === "krio" ? "Si na map" : "View on map", hash: `#/map?focus=${obj.id}` }
        ] };
      }
      if (/\b(keys|wallet|phone|bag|remote|watch|clé|llave|chave|钥匙|钱包|手机|ki)\b/i.test(t)) {
        return { lang, reply: L.none, actions: [{ label: "My Items", hash: "#/items" }] };
      }
    }

    if (/\b(battery|batteries|charge|batterie|batería|bateria|电池|电量|batri)\b/i.test(t)) {
      const devs = FM.state().devices;
      if (!devs.length) return { lang, reply: L.noDev, actions: [{ label: "Devices", hash: "#/devices" }] };
      const lines = devs.map((d) => `- **${d.name}** — ${d.battery}% · ${d.status}${d.battery <= 20 ? " ⚠️" : ""}`);
      return { lang, reply: L.batt + "\n" + lines.join("\n"), actions: [{ label: "Devices", hash: "#/devices" }] };
    }

    if (/\b(list|show|what).*(items|things|objects)\b|mes objets|mis objetos|我的物品|列出|wetin.*tin/i.test(t)) {
      const objs = FM.state().objects;
      const lines = objs.map((o) => `- **${o.name}** · ${o.room || "?"}`);
      return { lang, reply: L.list + "\n" + (lines.join("\n") || "—"), actions: [{ label: "My Items", hash: "#/items" }] };
    }

    const navIntent = /\b(open|go to|show|take me|ouvre|aller|abre|ir a|打开|前往|opin)\b/i.test(t);
    if (navIntent) {
      for (const [route, words] of Object.entries(ROUTES)) {
        if (words.some((w) => t.includes(w))) {
          return { lang, reply: L.nav(route), actions: [{ label: route.charAt(0).toUpperCase() + route.slice(1), hash: `#/${route}` }], autoNav: `#/${route}` };
        }
      }
    }
    return null;
  }

  /* ---------------- offline knowledge fallback ---------------- */
  function localAnswer(text) {
    const lang = detectLang(text);
    const t = text.toLowerCase();
    if (lang === "krio") {
      return { lang, reply: "A de ya fɔ ɛp yu! **FindMate** na smat trakka fɔ yu tin dɛn — ki, walɛt, bag ɛn ɔl tin we yu kin lus.\n\n- **Fɛn tin:** opin Find, pik wan tin, ɛn fala di signal.\n- **Map:** si ɔl yu rum dɛn ɛn we yu tin dɛn las de.\n- **Tracker:** smol divays we de ring ɛn flash fɔ ɛp yu fɛn am.\n\nNa dɛmo dis wan — ɔl di tracking na simulate. Fɔ ɔl kayn kwɛstyɔn ɛn intanɛt ansa, di OpenAI ki nid fɔ de na `api/config.php`." };
    }
    if (lang === "fr") {
      return { lang, reply: "Je suis là pour vous aider ! **FindMate** suit vos objets du quotidien — clés, portefeuille, sac…\n\n- **Trouver :** ouvrez Find, choisissez un objet et suivez le signal.\n- **Carte :** voyez chaque pièce et où vos objets ont été détectés.\n- **Trackers :** petits appareils qui sonnent et clignotent pour vous guider.\n\nCeci est une démonstration — le suivi est simulé. Pour des réponses complètes et la recherche web, ajoutez la clé OpenAI dans `api/config.php`." };
    }
    if (lang === "zh") {
      return { lang, reply: "我随时为你服务！**FindMate** 可以追踪你的日常物品——钥匙、钱包、包……\n\n- **查找：**打开“查找”，选择物品，跟随信号。\n- **地图：**查看每个房间以及物品最后出现的位置。\n- **追踪器：**会响铃和闪光的小设备，帮你找到物品。\n\n这是一个演示原型——所有追踪均为模拟。要获得完整智能回答和联网搜索，请在 `api/config.php` 中配置 OpenAI 密钥。" };
    }
    if (/\b(how|what).*(work|findmate|track)|how does|what is findmate/.test(t)) {
      return { lang, reply: "**FindMate** keeps tabs on the things you misplace most.\n\n1. **Attach** a small tracker to your keys, wallet or bag.\n2. **Register** the item in the app with a name, category and room.\n3. **Tap Find** and follow the proximity states — Far Away → Getting Closer → Very Close → Found — with sound and light to guide you.\n\nThis prototype simulates the hardware, and proximity is approximate room-level guidance, not exact positioning." };
    }
    if (/accessib|blind|deaf|screen reader|disab/.test(t)) {
      return { lang, reply: "FindMate is built to include everyone:\n\n- **Blind & low vision:** screen-reader labels, spoken proximity, high contrast and large text.\n- **Deaf & hard of hearing:** visual alerts, flashing notifications and captions.\n- **Non-speaking users:** full touch control, text search and preset commands.\n\nCombine any preferences in Settings → Accessibility.", actions: [{ label: "Accessibility settings", hash: "#/accessibility" }] };
    }
    if (/privacy|data|secure|safe/.test(t)) {
      return { lang, reply: "FindMate is **local-first**: your items, history and preferences live only in this browser's local storage. DIVA chats are also stored locally. When the AI is connected, only your message and a summary of your item list are sent to OpenAI to generate a reply — nothing else is uploaded." };
    }
    return { lang, reply: "I'm running in **local mode** right now, so I can answer questions about FindMate and run app commands — try *\"where are my keys\"*, *\"battery check\"* or *\"open the map\"*.\n\nFor full AI answers, web search and voice messages, add your OpenAI API key in `api/config.php` (it stays on this machine, never in the browser)." };
  }

  /* ---------------- markdown-lite (escape first, then format) ---------------- */
  function renderMarkdown(raw) {
    let text = raw.replace(/```fm-action[\s\S]*?```/g, "").trim();
    let html = escapeHTML(text);
    html = html.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    html = html.replace(/(^|\s)(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
    const lines = html.split("\n");
    let out = "", inList = false;
    lines.forEach((ln) => {
      const li = ln.match(/^\s*[-•]\s+(.*)/);
      const num = ln.match(/^\s*(\d+)[.)]\s+(.*)/);
      if (li || num) {
        if (!inList) { out += "<ul>"; inList = true; }
        out += `<li>${(li ? li[1] : num[2])}</li>`;
      } else {
        if (inList) { out += "</ul>"; inList = false; }
        out += ln.trim() === "" ? "" : `<p>${ln}</p>`;
      }
    });
    if (inList) out += "</ul>";
    return out || "<p></p>";
  }

  function parseActions(raw) {
    const m = raw.match(/```fm-action\s*([\s\S]*?)```/);
    if (!m) return [];
    try {
      const arr = JSON.parse(m[1]);
      if (!Array.isArray(arr)) return [];
      return arr.slice(0, 3).filter((a) =>
        a && typeof a.label === "string" && typeof a.hash === "string" &&
        /^#\/(dashboard|items|find|map|devices|activity|settings|accessibility|diva)(\?|$)/.test(a.hash)
      ).map((a) => ({ label: a.label.slice(0, 40), hash: a.hash }));
    } catch (e) {
      return [];
    }
  }

  /* ---------------- history ---------------- */
  function loadHistory() {
    try {
      const h = JSON.parse(localStorage.getItem(STORE) || "[]");
      return Array.isArray(h) ? h.slice(-MAX_HISTORY) : [];
    } catch (e) {
      return [];
    }
  }
  function saveHistory(h) {
    try {
      localStorage.setItem(STORE, JSON.stringify(h.slice(-MAX_HISTORY)));
    } catch (e) {}
  }

  /* ---------------- TTS with language-matched voice ---------------- */
  function speakReply(text, lang) {
    if (!FM.prefs.divaVoiceReplies || !("speechSynthesis" in window)) return;
    const clean = text
      .replace(/```fm-action[\s\S]*?```/g, "")
      .replace(/[*`#>]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/https?:\/\/\S+/g, "")
      .trim()
      .slice(0, 600);
    if (!clean) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      const bcp = (LANGS.find((l) => l.id === lang) || {}).bcp || "en-US";
      u.lang = bcp;
      const voices = window.speechSynthesis.getVoices();
      const base = bcp.split("-")[0];
      const v = voices.find((x) => x.lang === bcp) || voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(base));
      if (v) u.voice = v;
      u.rate = Number(FM.prefs.voiceRate) || 1;
      window.speechSynthesis.speak(u);
      FM.showCaption(clean.slice(0, 140));
    } catch (e) {}
  }

  /* ============================================================
     View
     ============================================================ */
  views.diva = function (el, params) {
    let history = loadHistory();
    let configured = false;
    let statusChecked = false;
    let busy = false;
    let abortCtl = null;
    let recorder = null;
    let recStream = null;
    let recTimer = null;
    let recSeconds = 0;
    let recChunks = [];
    let recCancelled = false;
    let recDevice = "";
    let meterCtx = null;
    let meterRaf = 0;

    const webOn = () => FM.prefs.divaWebSearch;
    const voiceOn = () => FM.prefs.divaVoiceReplies;
    const langPref = () => FM.prefs.divaLang || "auto";

    el.innerHTML = `
      <div class="diva-shell">
        <header class="diva-head">
          <div class="diva-orb" aria-hidden="true"><span class="diva-orb-ring"></span><span class="diva-orb-core"><img src="assets/img/diva-mark.png" alt="" /></span></div>
          <div class="diva-title">
            <h2>DIVA</h2>
            <p>Your smart FindMate assistant · English · Krio · Français · 中文 · Español · Português · العربية</p>
          </div>
          <span class="badge badge--muted" id="diva-mode">Checking…</span>
          <div class="diva-controls">
            <label class="diva-lang-wrap" title="Reply language">
              ${icon("globe")}
              <select class="select diva-lang" id="diva-lang" aria-label="DIVA reply language">
                ${LANGS.map((l) => `<option value="${l.id}" ${l.id === langPref() ? "selected" : ""}>${l.label}</option>`).join("")}
              </select>
            </label>
            <button type="button" class="diva-toggle ${webOn() ? "is-on" : ""}" id="diva-web" aria-pressed="${webOn()}" title="Let DIVA search the internet">${icon("globe")} Web</button>
            <button type="button" class="diva-toggle ${voiceOn() ? "is-on" : ""}" id="diva-voice" aria-pressed="${voiceOn()}" title="Speak replies aloud">${icon("sound")} Voice</button>
            <button type="button" class="icon-btn" id="diva-clear" aria-label="Clear conversation" title="Clear conversation">${icon("trash")}</button>
          </div>
        </header>

        <section class="diva-chat" aria-label="Conversation with DIVA">
          <div class="diva-messages" id="diva-messages" role="log" aria-live="polite" aria-label="Messages"></div>
          <div class="diva-sugs" id="diva-sugs">
            ${[
              "Where are my keys?",
              "Wetin na FindMate?",
              "Où sont mes clés ?",
              "帮我找钱包",
              "Battery check",
              "How does tracking work?"
            ].map((s) => `<button type="button" class="diva-sug" data-sug="${escapeHTML(s)}">${escapeHTML(s)}</button>`).join("")}
          </div>
          <div class="diva-rec" id="diva-rec" hidden>
            <span class="diva-rec-dot" aria-hidden="true"></span>
            <span id="diva-rec-time">0:00</span>
            <span class="diva-rec-meter" aria-hidden="true"><i id="diva-rec-level"></i></span>
            <span class="diva-rec-hint" id="diva-rec-hint">Listening… speak in any supported language</span>
            <button type="button" class="btn btn--ghost btn--sm" id="diva-rec-cancel">Cancel</button>
            <button type="button" class="btn btn--sm" id="diva-rec-stop">${icon("check")} Done</button>
          </div>
          <form class="diva-composer" id="diva-form">
            <button type="button" class="diva-mic" id="diva-mic" aria-label="Record a voice message" title="Record a voice message">${icon("mic")}</button>
            <textarea id="diva-input" rows="1" maxlength="2000" placeholder="Ask DIVA anything…" aria-label="Message DIVA"></textarea>
            <button type="submit" class="diva-send" id="diva-send" aria-label="Send message" title="Send">${icon("send")}</button>
          </form>
          <p class="diva-foot">${icon("info")} FindMate tracking is simulated. With the AI connected, your message and item summary are sent to OpenAI; chat history stays in this browser.</p>
        </section>
      </div>`;
    FM.hydrateIcons(el);

    const msgsEl = $("#diva-messages", el);
    const input = $("#diva-input", el);
    const sendBtn = $("#diva-send", el);
    const micBtn = $("#diva-mic", el);
    const modeBadge = $("#diva-mode", el);
    const recBar = $("#diva-rec", el);
    const sugs = $("#diva-sugs", el);

    /* ---------- rendering ---------- */
    function userAvatarHtml() {
      const u = FM.state().user;
      if (u.avatar) return `<img src="${u.avatar}" alt="" />`;
      const initials = (u.name || "G").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
      return `<span>${escapeHTML(initials)}</span>`;
    }
    function msgHtml(m) {
      const isUser = m.role === "user";
      const langChip = m.lang && LANG_LABEL[m.lang] ? `<span class="diva-chip">${escapeHTML(LANG_LABEL[m.lang])}</span>` : "";
      const webChip = m.web ? `<span class="diva-chip diva-chip--web">${icon("globe")} Web</span>` : "";
      const localChip = m.local ? `<span class="diva-chip">${icon("sparkle")} On-device</span>` : "";
      const cites = (m.citations || []).filter((c) => c && /^https?:\/\//.test(c.url || "")).length
        ? `<div class="diva-cites">${m.citations.filter((c) => c && /^https?:\/\//.test(c.url || "")).slice(0, 4).map((c) => `<a href="${escapeHTML(c.url)}" target="_blank" rel="noopener noreferrer">${icon("link")} ${escapeHTML(c.title || c.url)}</a>`).join("")}</div>`
        : "";
      const actions = (m.actions || []).length
        ? `<div class="diva-actions">${m.actions.map((a) => `<a class="btn btn--sm" href="${escapeHTML(a.hash)}">${escapeHTML(a.label)} ${icon("arrow-right")}</a>`).join("")}</div>`
        : "";
      return `<div class="diva-msg ${isUser ? "diva-msg--user" : "diva-msg--ai"}">
        <div class="diva-msg-avatar">${isUser ? userAvatarHtml() : `<span class="diva-mini-orb"><img src="assets/img/diva-mark-sm.png" alt="" /></span>`}</div>
        <div class="diva-msg-body">
          <div class="diva-bubble">${isUser ? `<p>${escapeHTML(m.content)}</p>` : renderMarkdown(m.content)}</div>
          ${isUser ? "" : `<div class="diva-meta">${langChip}${webChip}${localChip}</div>${cites}${actions}`}
        </div>
      </div>`;
    }
    function paintAll() {
      msgsEl.innerHTML = history.length
        ? history.map(msgHtml).join("")
        : `<div class="diva-welcome">
            <img class="diva-lockup" src="assets/img/diva-logo.png" alt="DIVA logo — a gold circuit-brain mark" />
            <h3>Kusheh! Hello! Bonjour! 你好!</h3>
            <p>I'm DIVA. Ask me where your things are, how FindMate works, or anything else — in the language you're most comfortable with.</p>
          </div>`;
      FM.hydrateIcons(msgsEl);
      scrollDown();
    }
    function scrollDown() {
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }
    function appendMsg(m) {
      if (!history.length) msgsEl.innerHTML = "";
      history.push(m);
      saveHistory(history);
      msgsEl.insertAdjacentHTML("beforeend", msgHtml(m));
      FM.hydrateIcons(msgsEl);
      scrollDown();
      sugs.classList.add("is-hidden");
    }
    function typingEl() {
      msgsEl.insertAdjacentHTML("beforeend", `<div class="diva-msg diva-msg--ai" id="diva-typing">
        <div class="diva-msg-avatar"><span class="diva-mini-orb"><img src="assets/img/diva-mark-sm.png" alt="" /></span></div>
        <div class="diva-msg-body"><div class="diva-bubble diva-typing"><span></span><span></span><span></span></div></div>
      </div>`);
      FM.hydrateIcons(msgsEl);
      scrollDown();
      return $("#diva-typing", msgsEl);
    }

    /* ---------- status ---------- */
    async function checkStatus() {
      try {
        const r = await fetch(`${API}?action=status`, { cache: "no-store" });
        const j = await r.json();
        configured = !!j.configured;
      } catch (e) {
        configured = false;
      }
      statusChecked = true;
      modeBadge.textContent = configured ? "Smart · online" : "Local mode";
      modeBadge.className = "badge " + (configured ? "badge--ok" : "badge--muted");
      micBtn.title = configured ? "Record a voice message" : "Voice needs the OpenAI connection (api/config.php)";
    }
    checkStatus();

    /* ---------- sending ---------- */
    function setBusy(v) {
      busy = v;
      sendBtn.disabled = v;
      sendBtn.innerHTML = v ? icon("stopSquare") : icon("send");
      sendBtn.setAttribute("aria-label", v ? "Stop generating" : "Send message");
      micBtn.disabled = v;
      FM.hydrateIcons(el);
    }

    async function send(text, forcedLang) {
      text = text.trim();
      if (!text || busy) return;
      input.value = "";
      autoGrow();
      const lang = forcedLang || (langPref() !== "auto" ? langPref() : detectLang(text));
      appendMsg({ role: "user", content: text, lang, ts: Date.now() });

      /* 1. local app commands — instant, offline */
      const cmd = localCommand(text);
      if (cmd) {
        const reply = { role: "assistant", content: cmd.reply, lang: cmd.lang || lang, actions: cmd.actions || [], local: true, ts: Date.now() };
        appendMsg(reply);
        speakReply(cmd.reply, reply.lang);
        if (cmd.autoNav) setTimeout(() => { location.hash = cmd.autoNav; }, 900);
        return;
      }

      /* 2. offline fallback */
      if (!configured) {
        if (!statusChecked) await checkStatus();
      }
      if (!configured) {
        const fb = localAnswer(text);
        appendMsg({ role: "assistant", content: fb.reply, lang: fb.lang || lang, local: true, actions: fb.actions || [], ts: Date.now() });
        speakReply(fb.reply, fb.lang || lang);
        return;
      }

      /* 3. OpenAI */
      setBusy(true);
      abortCtl = new AbortController();
      const useWeb = webOn();
      const payload = {
        messages: history.slice(-16).map((m) => ({ role: m.role, content: m.content })),
        context: buildContext(),
        web: useWeb
      };
      const typing = typingEl();
      try {
        const res = await fetch(`${API}?action=chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: abortCtl.signal
        });
        const ctype = res.headers.get("content-type") || "";
        if (!res.ok && ctype.includes("application/json")) {
          const j = await res.json();
          throw new Error(j.error || `Request failed (${res.status})`);
        }
        if (ctype.includes("text/event-stream")) {
          /* streaming */
          typing.remove();
          const live = { role: "assistant", content: "", lang, ts: Date.now() };
          history.push(live);
          msgsEl.insertAdjacentHTML("beforeend", msgHtml(live));
          const bubble = msgsEl.lastElementChild.querySelector(".diva-bubble");
          const reader = res.body.getReader();
          const dec = new TextDecoder();
          let buf = "";
          let streamErr = null;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            let idx;
            while ((idx = buf.indexOf("\n")) >= 0) {
              const line = buf.slice(0, idx).trim();
              buf = buf.slice(idx + 1);
              if (!line.startsWith("data:")) continue;
              const data = line.slice(5).trim();
              if (data === "[DONE]") continue;
              try {
                const j = JSON.parse(data);
                if (j.error) { streamErr = j.error; continue; }
                if (j.delta) {
                  live.content += j.delta;
                  bubble.innerHTML = `<p>${escapeHTML(live.content)}</p>`;
                  scrollDown();
                }
              } catch (e) {}
            }
          }
          if (streamErr && !live.content) throw new Error(streamErr);
          live.actions = parseActions(live.content);
          saveHistory(history);
          msgsEl.lastElementChild.remove();
          msgsEl.insertAdjacentHTML("beforeend", msgHtml(live));
          FM.hydrateIcons(msgsEl);
          scrollDown();
          speakReply(live.content, lang);
        } else {
          /* web-search JSON */
          const j = await res.json();
          typing.remove();
          if (j.error) throw new Error(j.error);
          const reply = { role: "assistant", content: j.reply || "…", lang, web: true, citations: j.citations || [], ts: Date.now() };
          reply.actions = parseActions(reply.content);
          appendMsg(reply);
          speakReply(reply.content, lang);
        }
      } catch (err) {
        typing.remove();
        if (err.name === "AbortError") {
          appendMsg({ role: "assistant", content: "_Stopped._", lang, local: true, ts: Date.now() });
        } else {
          const fb = localAnswer(text);
          appendMsg({
            role: "assistant",
            content: `⚠️ ${err.message}\n\n${fb.reply}`,
            lang: fb.lang || lang,
            local: true,
            actions: fb.actions || [],
            ts: Date.now()
          });
        }
      } finally {
        setBusy(false);
        abortCtl = null;
      }
    }

    /* ---------- composer ---------- */
    function autoGrow() {
      input.style.height = "auto";
      const sh = input.scrollHeight;
      input.style.height = Math.min(140, sh) + "px";
      input.style.overflowY = sh > 140 ? "auto" : "hidden";
    }
    input.addEventListener("input", autoGrow);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send(input.value);
      }
    });
    $("#diva-form", el).addEventListener("submit", (e) => {
      e.preventDefault();
      if (busy && abortCtl) {
        abortCtl.abort();
        return;
      }
      send(input.value);
    });
    $$("[data-sug]", sugs).forEach((b) => b.addEventListener("click", () => send(b.dataset.sug)));

    /* ---------- controls ---------- */
    $("#diva-lang", el).addEventListener("change", (e) => FM.setPref("divaLang", e.target.value));
    $("#diva-web", el).addEventListener("click", (e) => {
      FM.setPref("divaWebSearch", !webOn());
      const b = e.currentTarget;
      b.classList.toggle("is-on", webOn());
      b.setAttribute("aria-pressed", String(webOn()));
      FM.toast(webOn() ? "Web search on" : "Web search off", "info", webOn() ? "DIVA can browse the internet for fresh answers." : "DIVA will answer from her own knowledge.");
    });
    $("#diva-voice", el).addEventListener("click", (e) => {
      FM.setPref("divaVoiceReplies", !voiceOn());
      const b = e.currentTarget;
      b.classList.toggle("is-on", voiceOn());
      b.setAttribute("aria-pressed", String(voiceOn()));
      if (!voiceOn()) FM.voice.stop();
    });
    $("#diva-clear", el).addEventListener("click", async () => {
      if (busy) {
        FM.toast("DIVA is still replying", "info", "Stop the reply first, then clear the chat.");
        return;
      }
      const ok = await FM.confirm({ title: "Clear this conversation?", message: "DIVA will forget this chat. Your FindMate items and settings are not affected.", confirmLabel: "Clear chat", danger: true });
      if (!ok) return;
      history = [];
      saveHistory(history);
      paintAll();
      sugs.classList.remove("is-hidden");
      FM.toast("Conversation cleared", "success");
    });

    /* ---------- voice recording ---------- */
    function recSupported() {
      return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    }
    function pickMime() {
      const opts = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      return opts.find((m) => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    }
    function fmtSec(s) {
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }
    function noSpeech(detail) {
      FM.toast("Didn't catch any speech", "warn", detail);
      FM.srStatus("No speech detected in the recording");
    }
    /* Whisper invents words ("you", "thank you") for silent audio, so measure the clip first. */
    async function audioStats(blob) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      let ctx = null;
      try {
        ctx = new Ctx();
        const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
        let sum = 0, n = 0;
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
          const data = buf.getChannelData(ch);
          for (let i = 0; i < data.length; i += 8) { sum += data[i] * data[i]; n++; }
        }
        return { rms: n ? Math.sqrt(sum / n) : 0, seconds: buf.duration };
      } catch (e) {
        return null;
      } finally {
        if (ctx) ctx.close().catch(() => {});
      }
    }
    function stopRecUI() {
      clearInterval(recTimer);
      recTimer = null;
      recBar.hidden = true;
      micBtn.classList.remove("is-rec");
      stopMeter();
      if (recStream) {
        recStream.getTracks().forEach((t) => t.stop());
        recStream = null;
      }
    }
    /* Live input level so a silent or wrong microphone is visible while recording. */
    function startMeter(stream) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        meterCtx = new Ctx();
        const an = meterCtx.createAnalyser();
        an.fftSize = 1024;
        meterCtx.createMediaStreamSource(stream).connect(an);
        const buf = new Float32Array(an.fftSize);
        const bar = $("#diva-rec-level", el);
        const tick = () => {
          an.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          bar.style.width = Math.min(100, Math.round(Math.sqrt(sum / buf.length) * 400)) + "%";
          meterRaf = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        meterCtx = null;
      }
    }
    function stopMeter() {
      cancelAnimationFrame(meterRaf);
      meterRaf = 0;
      if (meterCtx) {
        meterCtx.close().catch(() => {});
        meterCtx = null;
      }
      const bar = $("#diva-rec-level", el);
      if (bar) bar.style.width = "0%";
    }
    async function startRecording() {
      if (!configured) {
        await checkStatus();
        if (!configured) {
          FM.toast("Voice needs the AI connection", "warn", "Add your OpenAI key in api/config.php, then record in any supported language.");
          return;
        }
      }
      if (!recSupported()) {
        FM.toast("Recording not supported", "warn", "This browser can't record audio. Type your message instead.");
        return;
      }
      try {
        recStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
      } catch (e) {
        FM.toast("Microphone blocked", "warn", "Allow microphone access to send voice messages.");
        return;
      }
      recChunks = [];
      recCancelled = false;
      const track = recStream.getAudioTracks()[0];
      recDevice = track && track.label ? track.label : "";
      $("#diva-rec-hint", el).textContent = recDevice
        ? `Listening via ${recDevice} — speak in any supported language`
        : "Listening… speak in any supported language";
      startMeter(recStream);
      const mime = pickMime();
      recorder = new MediaRecorder(recStream, mime ? { mimeType: mime } : undefined);
      recorder.ondataavailable = (e) => { if (e.data.size) recChunks.push(e.data); };
      recorder.onstop = async () => {
        const blob = new Blob(recChunks, { type: recorder.mimeType || "audio/webm" });
        stopRecUI();
        recorder = null;
        if (recCancelled) return;
        if (blob.size < 1200) {
          noSpeech("That recording was empty. Record for a second or two, then stop.");
          return;
        }
        const stats = await audioStats(blob);
        if (stats && stats.seconds < 0.8) {
          noSpeech("Too short to understand. Speak a full sentence before you stop recording.");
          return;
        }
        if (stats && stats.rms < 0.008) {
          noSpeech(`The microphone${recDevice ? " “" + recDevice + "”" : ""} recorded silence. Check the input device in your system sound settings, then speak closer to the mic.`);
          return;
        }
        await transcribe(blob);
      };
      recorder.start(250);
      recSeconds = 0;
      $("#diva-rec-time", el).textContent = "0:00";
      recBar.hidden = false;
      micBtn.classList.add("is-rec");
      recTimer = setInterval(() => {
        recSeconds++;
        $("#diva-rec-time", el).textContent = fmtSec(recSeconds);
        if (recSeconds >= 120) recorder && recorder.state === "recording" && recorder.stop();
      }, 1000);
      FM.srStatus("Recording voice message");
    }
    async function transcribe(blob) {
      setBusy(true);
      const typing = typingEl();
      try {
        const fd = new FormData();
        fd.append("audio", blob, "voice.webm");
        const pref = langPref();
        if (WHISPER_LANGS.includes(pref)) fd.append("language", pref);
        const res = await fetch(`${API}?action=transcribe`, { method: "POST", body: fd });
        const j = await res.json();
        typing.remove();
        if (!res.ok || j.error) throw new Error(j.error || "Transcription failed.");
        const heard = (j.text || "").trim();
        if (!heard) {
          noSpeech("Try speaking a little closer to the microphone.");
          return;
        }
        if (SILENCE_GUESSES.includes(heard.toLowerCase().replace(/[.!?,]+$/, ""))) {
          noSpeech("Only background noise came through. Check your microphone, then record a full sentence.");
          return;
        }
        let lang = (j.language || "").toLowerCase();
        const map = { english: "en", french: "fr", spanish: "es", chinese: "zh", portuguese: "pt", arabic: "ar" };
        lang = map[lang] || (LANG_LABEL[lang] ? lang : detectLang(heard));
        FM.toast(`Heard you in ${LANG_LABEL[lang] || lang}`, "info", heard.slice(0, 90));
        setBusy(false);
        await send(heard, lang);
        return;
      } catch (err) {
        typing.remove();
        FM.toast("Voice message failed", "warn", err.message);
      } finally {
        setBusy(false);
      }
    }
    micBtn.addEventListener("click", () => {
      if (recorder && recorder.state === "recording") {
        recorder.stop();
      } else {
        startRecording();
      }
    });
    $("#diva-rec-stop", el).addEventListener("click", () => recorder && recorder.state === "recording" && recorder.stop());
    $("#diva-rec-cancel", el).addEventListener("click", () => {
      recCancelled = true;
      if (recorder && recorder.state === "recording") recorder.stop();
      else stopRecUI();
    });

    /* ---------- init ---------- */
    paintAll();
    autoGrow();
    if (history.length) sugs.classList.add("is-hidden");
    if (params.q) send(params.q);

    return () => {
      if (abortCtl) abortCtl.abort();
      if (recorder && recorder.state === "recording") {
        recCancelled = true;
        recorder.stop();
      }
      stopRecUI();
      FM.voice.stop();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  };
})();