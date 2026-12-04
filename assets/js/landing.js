/* FindMate landing page interactions */
(function () {
  "use strict";
  const FM = window.FM;
  const { $, $$, icon, escapeHTML } = FM.helpers;

  FM.wireCommon();
  const state = FM.state();

  $("#year").textContent = new Date().getFullYear();

  if (state.onboarded) {
    const signedIn = !!(state.auth && state.auth.signedIn);
    $$("[data-start-link]").forEach((a) => {
      a.setAttribute("href", signedIn ? "app.html#/dashboard" : "app.html#/auth?next=dashboard");
      if (a.classList.contains("btn")) a.innerHTML = `Open Dashboard <span data-icon="arrow-right"></span>`;
    });
    FM.hydrateIcons();
  }

  /* nav scroll state */
  const nav = $("#site-nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* mobile menu */
  const menu = $("#mobile-menu");
  const toggle = $("#nav-toggle");
  function setMenu(open) {
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });

  /* carousel */
  const carousel = $("#objects-carousel");
  const prev = $("#objects-prev");
  const next = $("#objects-next");
  function updateArrows() {
    const max = carousel.scrollWidth - carousel.clientWidth - 4;
    prev.disabled = carousel.scrollLeft <= 4;
    next.disabled = carousel.scrollLeft >= max;
  }
  prev.addEventListener("click", () => carousel.scrollBy({ left: -320, behavior: "smooth" }));
  next.addEventListener("click", () => carousel.scrollBy({ left: 320, behavior: "smooth" }));
  carousel.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  updateArrows();

  /* hero demo animation */
  const stages = [
    { label: "Far Away", distance: "7.4 m away", cls: "badge--muted" },
    { label: "Getting Closer", distance: "4.1 m away", cls: "badge--warn" },
    { label: "Very Close", distance: "1.2 m away", cls: "badge--ok" },
    { label: "Object Found", distance: "Here it is", cls: "badge--ok" }
  ];
  const badge = $("#demo-badge");
  const distance = $("#demo-distance");
  const stateEl = $("#demo-state");
  let stage = 2;
  let demoTimer = null;
  function paintDemo() {
    const s = stages[stage];
    badge.textContent = s.label;
    badge.className = "badge " + s.cls;
    stateEl.textContent = s.label;
    stateEl.className = "badge " + s.cls;
    distance.textContent = s.distance;
  }
  paintDemo();
  if (!FM.prefs.reduceMotion) {
    demoTimer = setInterval(() => {
      if (document.hidden) return;
      stage = (stage + 1) % stages.length;
      paintDemo();
    }, 3400);
  }

  /* simple modals */
  function modal(html) {
    const m = FM.openModal(html);
    FM.hydrateIcons(m.el);
    return m;
  }
  function closeBtn() {
    return `<button class="icon-btn" data-close aria-label="Close">${icon("close")}</button>`;
  }

  $$("[data-story]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.preventDefault();
      setMenu(false);
      modal(`<div class="modal-head"><div><h2>Our story</h2><p>Why FindMate exists</p></div>${closeBtn()}</div>
        <div class="modal-body">
          <p style="color: var(--muted); font-size: .92rem; line-height: 1.75">FindMate began as a Human–Computer Interaction course project about a small, everyday frustration: losing the things we use most. We wanted a tracker experience that felt calm rather than technical — and that worked just as well for someone using a screen reader as for someone glancing at a phone.</p>
          <p style="color: var(--muted); font-size: .92rem; line-height: 1.75">This prototype explores that idea end to end: a premium product story, an accessible setup flow, honest proximity feedback and preferences that remember you. Every tracker action here is simulated, but every interaction is real.</p>
          <div class="modal-actions"><a class="btn" href="app.html#/onboarding">Try the prototype ${icon("arrow-right")}</a></div>
        </div>`);
    })
  );

  $$("[data-privacy]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.preventDefault();
      modal(`<div class="modal-head"><div><h2>Privacy</h2><p>Local-first by design</p></div>${closeBtn()}</div>
        <div class="modal-body">
          <p style="color: var(--muted); font-size: .92rem; line-height: 1.75">This demonstration stores your objects, devices, history and preferences only in your browser’s local storage. Nothing is uploaded, and no real location data is collected.</p>
          <p style="color: var(--muted); font-size: .92rem; line-height: 1.75">Clearing your browser data — or choosing <strong>Reset demo data</strong> in Settings → Account — removes everything permanently.</p>
        </div>`);
    })
  );

  $$("[data-help]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.preventDefault();
      modal(`<div class="modal-head"><div><h2>Help &amp; support</h2><p>We’re here to help you find things</p></div>${closeBtn()}</div>
        <div class="modal-body">
          <p style="color: var(--muted); font-size: .92rem; line-height: 1.75">This is a demonstration prototype, so support is part of the experience rather than a live service. The in-app Help centre covers setup, trackers, accessibility and privacy.</p>
          <div class="modal-actions"><a class="btn btn--ghost" href="#faq" data-close>Browse the FAQ</a><a class="btn" href="app.html#/settings">Open Help centre ${icon("arrow-right")}</a></div>
        </div>`);
    })
  );

  const howBtn = $("[data-how-modal]");
  if (howBtn) {
    howBtn.addEventListener("click", () => {
      modal(`<div class="modal-head"><div><h2>How FindMate works</h2><p>A 30-second walkthrough</p></div>${closeBtn()}</div>
        <div class="modal-body">
          <ol style="display: grid; gap: .9rem; list-style: none; padding: 0; margin: 0">
            <li style="display: flex; gap: .8rem; align-items: flex-start"><span class="step-num" style="width: 36px; height: 36px; border-radius: 11px; font-size: .8rem">1</span><div><strong>Clip a tracker to something you carry.</strong><p style="color: var(--muted); font-size: .84rem">Keys, wallet, bag — anything you misplace.</p></div></li>
            <li style="display: flex; gap: .8rem; align-items: flex-start"><span class="step-num" style="width: 36px; height: 36px; border-radius: 11px; font-size: .8rem">2</span><div><strong>Register it in the app.</strong><p style="color: var(--muted); font-size: .84rem">Name it, choose a category and assign a room.</p></div></li>
            <li style="display: flex; gap: .8rem; align-items: flex-start"><span class="step-num" style="width: 36px; height: 36px; border-radius: 11px; font-size: .8rem">3</span><div><strong>Tap Find and follow the signal.</strong><p style="color: var(--muted); font-size: .84rem">Proximity states, sound and flashing guide you to the object.</p></div></li>
          </ol>
          <div class="disclaimer" style="margin-top: .4rem"><span data-icon="info"></span> In this prototype the tracker is simulated. You can explore every step without hardware.</div>
          <div class="modal-actions"><button class="btn btn--ghost" data-close>Stay here</button><a class="btn" href="app.html#/find?id=o-keys">Try it now ${icon("arrow-right")}</a></div>
        </div>`);
    });
  }

  /* keyboard support for carousel */
  carousel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next.click();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev.click();
    }
  });

  /* ============================================================
     Fun & interactive motion layer (respects Reduce Motion)
     ============================================================ */
  const motionOK = !FM.prefs.reduceMotion;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* scroll reveals */
  if (motionOK && "IntersectionObserver" in window) {
    const revealTargets = $$(".section-head, .step-card, .tech-card, .a11y-card, .faq-item, .tracker-panel, .demo-panel, .objects-head, .a11y-foot");
    revealTargets.forEach((n, i) => {
      n.setAttribute("data-reveal", "");
      n.style.setProperty("--reveal-delay", (i % 4) * 70 + "ms");
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealTargets.forEach((n) => io.observe(n));
  }

  /* hero pointer parallax */
  const deviceStage = $(".device-stage");
  const hero = $(".hero");
  if (motionOK && finePointer && deviceStage && hero) {
    let raf = null;
    let tx = 0, ty = 0;
    hero.addEventListener("pointermove", (e) => {
      const r = deviceStage.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      if (!raf) {
        raf = requestAnimationFrame(() => {
          deviceStage.style.setProperty("--px", tx.toFixed(3));
          deviceStage.style.setProperty("--py", ty.toFixed(3));
          raf = null;
        });
      }
    });
    hero.addEventListener("pointerleave", () => {
      deviceStage.style.setProperty("--px", "0");
      deviceStage.style.setProperty("--py", "0");
    });
  }

  /* count-up stats */
  const stats = $(".stats");
  if (motionOK && stats && "IntersectionObserver" in window) {
    const counters = [
      { el: $$(".stat strong", stats)[0], end: 10000, fmt: (v) => Math.round(v).toLocaleString("en-US") + "+" },
      { el: $$(".stat strong", stats)[2], end: 4.8, fmt: (v) => v.toFixed(1) + " / 5" }
    ].filter((c) => c.el);
    const cio = new IntersectionObserver(
      (entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        cio.disconnect();
        const t0 = performance.now();
        const dur = 1400;
        (function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - p, 3);
          counters.forEach((c) => (c.el.textContent = c.fmt(c.end * ease)));
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      },
      { threshold: 0.4 }
    );
    cio.observe(stats);
  }

  /* click the tracker → radar ping + sound */
  const deviceImg = $(".hero-device");
  if (deviceImg && deviceStage) {
    deviceImg.setAttribute("role", "button");
    deviceImg.setAttribute("tabindex", "0");
    deviceImg.setAttribute("aria-label", "Ping the FindMate tracker (simulated)");
    deviceImg.style.cursor = "pointer";
    let pings = 0;
    function ping() {
      pings++;
      const ring = document.createElement("span");
      ring.className = "hero-ping";
      deviceStage.appendChild(ring);
      ring.addEventListener("animationend", () => ring.remove());
      if (!motionOK) setTimeout(() => ring.remove(), 600);
      FM.sound.tracker("chirp");
      FM.vibrate(25);
      if (pings === 1) FM.toast("Tracker pinged", "info", "That chirp is simulated — try the live demo below.");
    }
    deviceImg.addEventListener("click", ping);
    deviceImg.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        ping();
      }
    });
  }

  /* object tiles: gentle float + hover tilt */
  if (motionOK) {
    $$(".object-tile").forEach((tile, i) => {
      tile.classList.add("is-floating");
      tile.style.setProperty("--float-delay", (i % 8) * 0.45 + "s");
      if (!finePointer) return;
      tile.addEventListener("pointermove", (e) => {
        const r = tile.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tile.style.setProperty("--tilt-x", (y * -7).toFixed(2) + "deg");
        tile.style.setProperty("--tilt-y", (x * 9).toFixed(2) + "deg");
      });
      tile.addEventListener("pointerleave", () => {
        tile.style.setProperty("--tilt-x", "0deg");
        tile.style.setProperty("--tilt-y", "0deg");
      });
    });
  }

  /* magnetic hero buttons */
  if (motionOK && finePointer) {
    $$(".hero-actions .btn").forEach((btn) => {
      btn.classList.add("is-magnetic");
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * 8;
        const y = ((e.clientY - r.top) / r.height - 0.5) * 6;
        btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }
})();
