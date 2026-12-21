/* rovoxel shop front end. Plain JS, no build step.
 * The page only DISPLAYS state. Every ownership decision is made on the server
 * (/api/download re-checks before handing out a file).
 * User-provided text (names) is only ever written with textContent.
 */
/* Page chrome: mobile menu, sticky header, scroll reveal, offscreen video pause.
 * Runs on every page, with or without shop data.
 */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("site-links");
  if (toggle && links) {
    var setOpen = function (open) {
      links.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", function (e) { e.stopPropagation(); setOpen(!links.classList.contains("open")); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("click", function (e) { if (!links.contains(e.target) && links.classList.contains("open")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && links.classList.contains("open")) { setOpen(false); toggle.focus(); } });
    window.addEventListener("resize", function () { if (window.innerWidth > 960) setOpen(false); });
  }

  // Header gets a solid background once the page scrolls.
  var head = document.querySelector(".site-head");
  if (head) {
    var onScroll = function () { head.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  if (!("IntersectionObserver" in window)) return;

  // Fade sections in as they scroll into view. Only things below the fold get
  // hidden, so nothing visible on load ever flashes.
  if (!reduce) {
    var targets = document.querySelectorAll("main .sec-head, main section.blk > .eyebrow, main section.blk > h2.sec, main section.blk > .lead, main .grid > *, main .revs > *, main .steps > *, main .bundle, main .box, main .terms > *, main .pay > *");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
        setTimeout(function () { en.target.classList.remove("reveal", "in"); en.target.style.removeProperty("--d"); }, 1400);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    var fold = window.innerHeight;
    targets.forEach(function (t) {
      if (t.getBoundingClientRect().top < fold) return;
      var sibs = t.parentElement ? Array.prototype.indexOf.call(t.parentElement.children, t) : 0;
      t.classList.add("reveal");
      t.style.setProperty("--d", (Math.min(sibs, 5) % 3) * 0.08 + "s");
      io.observe(t);
    });
  }

  // Autoplaying previews only play while on screen.
  var vids = document.querySelectorAll("video[autoplay]");
  var vio = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else v.pause();
    });
  }, { rootMargin: "120px 0px" });
  vids.forEach(function (v) { vio.observe(v); });
})();

(function () {
  "use strict";

  var dataEl = document.getElementById("rvx-data");
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);
  var PACKS = {};
  DATA.packs.forEach(function (p) { PACKS[p.slug] = p; });

  var POLL_MS = 5000;
  var POLL_MAX_MS = 10 * 60 * 1000;
  var WAIT_KEY = "rvx-waiting";

  var state = {
    loading: true,
    me: null,
    prices: {},
    error: null,
    checking: false,
    lastCheck: 0,
  };

  /* ---------- small helpers ---------- */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") n.textContent = v;
      else if (k === "className") n.className = v;
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : String(v));
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function fmt(n) { return Number(n).toLocaleString("en-US") + " R$"; }
  // Prices are displayed before Roblox's 30% cut ("+ tax"). Live prices from
  // Roblox are buyer prices, so convert them back to the pre-tax amount.
  function priceOf(p) {
    var live = state.prices[p.slug];
    return live && typeof live.price === "number" && live.price > 0 ? Math.round(live.price * 0.7) : p.price;
  }
  function taxNote() { return el("span", { className: "tax", text: DATA.priceNote || "+ tax" }); }
  function forSale(p) {
    var live = state.prices[p.slug];
    return !(live && live.forSale === false);
  }
  function passUrl(p) { return DATA.site.gamepassUrl.replace("{id}", encodeURIComponent(p.gamepassId)); }
  function loginUrl(reauth) {
    return "/api/auth/login?return=" + encodeURIComponent(location.pathname) + (reauth ? "&reauth=1" : "");
  }
  function signedIn() { return !!(state.me && state.me.signedIn); }
  function owns(slug) { return signedIn() && state.me.owned && state.me.owned[slug] === true; }
  function settings() { return (state.me && state.me.settings) || { freePackRequiresLogin: true }; }

  /* ---------- waiting-for-purchase memory (per tab) ---------- */
  function readWaiting() {
    try { return JSON.parse(sessionStorage.getItem(WAIT_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeWaiting(w) {
    try { sessionStorage.setItem(WAIT_KEY, JSON.stringify(w)); } catch (e) {}
  }
  function startWaiting(slug) {
    var w = readWaiting(); w[slug] = Date.now(); writeWaiting(w); schedulePoll(0);
  }
  function stopWaiting(slug) { var w = readWaiting(); delete w[slug]; writeWaiting(w); }
  function waitingFor(slug) { var t = readWaiting()[slug]; return t ? { since: t, expired: Date.now() - t > POLL_MAX_MS } : null; }
  function activeWaits() {
    var w = readWaiting();
    return Object.keys(w).filter(function (s) { return Date.now() - w[s] <= POLL_MAX_MS && PACKS[s] && !owns(s); });
  }

  /* ---------- toasts ---------- */
  var toastBox;
  function toast(msg, kind) {
    if (!toastBox) {
      toastBox = el("div", { className: "toasts", role: "status", "aria-live": "polite" });
      document.body.appendChild(toastBox);
    }
    var t = el("div", { className: "toast" + (kind ? " " + kind : ""), text: msg });
    toastBox.appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 260); }, kind === "err" ? 7000 : 4500);
  }

  /* ---------- API ---------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = { Accept: "application/json" };
    if (opts.method === "POST") headers["X-Rovoxel"] = "1";
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(path, { method: opts.method || "GET", headers: headers, credentials: "same-origin", body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok, data: j }; });
      })
      .catch(function () { return { status: 0, ok: false, data: { error: "network", message: "Network error. Check your connection and try again." } }; });
  }

  function applyMe(data) {
    var before = state.me && state.me.owned ? state.me.owned : {};
    if (data && typeof data.signedIn === "boolean") state.me = data;
    state.error = data && data.error ? data.error : null;
    // Purchases that just showed up.
    if (signedIn()) {
      Object.keys(readWaiting()).forEach(function (slug) {
        if (owns(slug)) {
          stopWaiting(slug);
          if (!before[slug]) toast("Purchase found! " + (PACKS[slug] ? PACKS[slug].name : "Your pack") + " is unlocked.", "ok");
        }
      });
    }
    render();
  }

  function loadMe() {
    return api("/api/me").then(function (r) {
      state.loading = false;
      if (r.status === 0 || r.status >= 500) {
        state.me = state.me || { signedIn: false, settings: { freePackRequiresLogin: true } };
        state.error = r.data && r.data.message ? r.data : { error: "server", message: "The shop could not load your account. Please refresh the page." };
        render();
        toast(state.error.message, "err");
        return;
      }
      applyMe(r.data);
      if (state.error && state.error.message) toast(state.error.message, "err");
    });
  }

  function checkNow(manual) {
    if (!signedIn() || state.checking) return Promise.resolve();
    var gap = Date.now() - state.lastCheck;
    if (gap < 3200) {
      if (manual) toast("Checking already, one moment.");
      return Promise.resolve();
    }
    state.checking = true;
    state.lastCheck = Date.now();
    render();
    return api("/api/refresh", { method: "POST" }).then(function (r) {
      state.checking = false;
      if (r.status === 401 && r.data && r.data.signedIn === false) { state.me = { signedIn: false, settings: settings() }; render(); return; }
      applyMe(r.data);
      if (r.data && r.data.error) {
        if (r.data.error.error === "rate_limited") { if (manual) toast("Checking too fast. Trying again in a few seconds."); }
        else toast(r.data.error.message || "Could not check your purchases.", "err");
      } else if (manual) {
        var still = activeWaits();
        if (still.length) toast("Not found yet. Roblox can take a moment, we keep checking.");
        else toast("Purchases refreshed.", "ok");
      }
    });
  }

  /* ---------- polling while waiting for a purchase ---------- */
  var pollTimer = null;
  function schedulePoll(delay) {
    clearTimeout(pollTimer);
    if (!signedIn() || !activeWaits().length) return;
    pollTimer = setTimeout(function () {
      if (document.visibilityState === "visible") checkNow(false).then(function () { schedulePoll(POLL_MS); });
      else schedulePoll(POLL_MS);
    }, delay === undefined ? POLL_MS : delay);
  }
  function onReturn() {
    if (document.visibilityState === "visible" && activeWaits().length) { checkNow(false); schedulePoll(POLL_MS); }
  }
  document.addEventListener("visibilitychange", onReturn);
  window.addEventListener("focus", onReturn);

  /* ---------- sign-in explainer ---------- */
  var dlg;
  function openSignIn(reauth) {
    if (!dlg) {
      var go = el("a", { className: "btn", href: loginUrl(false), text: "CONTINUE TO ROBLOX" });
      dlg = el("dialog", { className: "modal", "aria-labelledby": "rvx-signin-title" }, [
        el("h2", { id: "rvx-signin-title", text: "SIGN IN WITH ROBLOX" }),
        el("p", { text: "We only check which rovoxel packs you own. We never see your password and can't change anything on your account." }),
        el("ul", null, [
          el("li", { text: "Roblox asks you to share your name and avatar." }),
          el("li", { text: "And to let us read your inventory, so we can see your rovoxel gamepasses." }),
        ]),
        el("div", { className: "row" }, [go, el("button", { className: "btn o", type: "button", text: "CANCEL", onclick: function () { dlg.close(); } })]),
      ]);
      dlg._go = go;
      document.body.appendChild(dlg);
    }
    dlg._go.setAttribute("href", loginUrl(!!reauth));
    if (typeof dlg.showModal === "function") dlg.showModal();
    else location.href = loginUrl(!!reauth);
  }

  /* ---------- downloads ---------- */
  function download(slug, btn) {
    if (btn) { btn.disabled = true; btn.textContent = "PREPARING..."; }
    api("/api/download?mode=json&pack=" + encodeURIComponent(slug)).then(function (r) {
      if (btn) { btn.disabled = false; }
      if (r.ok && r.data && r.data.url) {
        toast("Your download is starting.", "ok");
        location.assign(r.data.url);
      } else if (r.status === 401) {
        if (r.data && r.data.error === "reauth") { toast(r.data.message, "err"); openSignIn(false); }
        else openSignIn(false);
      } else if (r.status === 403 && r.data && r.data.error === "not_owned") {
        toast("You don't own this pack yet.", "err");
        if (state.me && state.me.owned) state.me.owned[slug] = false;
      } else if (r.status === 403 && r.data && r.data.error === "needs_inventory") {
        state.me.status = "needs_inventory"; toast(r.data.message, "err");
      } else {
        toast((r.data && r.data.message) || "Download failed. Please try again.", "err");
      }
      render();
    });
  }

  /* ---------- button rendering ---------- */
  function signInButton(variant, slug) {
    var p = PACKS[slug];
    var label = variant === "page"
      ? (p && p.kind === "free" ? "SIGN IN WITH ROBLOX TO DOWNLOAD" : "SIGN IN WITH ROBLOX TO BUY / DOWNLOAD")
      : (p && p.kind === "free" ? "SIGN IN TO DOWNLOAD" : "SIGN IN TO BUY");
    return el("button", { type: "button", className: "btn" + (variant === "page" ? "" : " sm") + " c", text: label, onclick: function () { openSignIn(false); } });
  }

  function renderSlot(slot) {
    var slug = slot.getAttribute("data-pack");
    var variant = slot.getAttribute("data-variant") || "card";
    var p = PACKS[slug];
    if (!p) return;
    var sm = variant === "page" ? "" : " sm";
    var nodes = [];
    var panel = null;

    if (state.loading) {
      nodes.push(el("span", { className: "btn skel" + sm, "aria-hidden": "true", text: "LOADING" }));
      slot.setAttribute("aria-busy", "true");
    } else {
      slot.removeAttribute("aria-busy");
      var me = state.me || {};
      var anonFree = p.kind === "free" && settings().freePackRequiresLogin === false;

      if (!signedIn() && !anonFree) {
        nodes.push(signInButton(variant, slug));
      } else if (signedIn() && (me.status === "needs_inventory" || me.status === "reauth") && p.kind !== "free") {
        var reauth = me.status === "needs_inventory";
        nodes.push(el("a", { className: "btn" + sm + " y", href: loginUrl(reauth), text: reauth ? "ALLOW INVENTORY ACCESS" : "SIGN IN AGAIN" }));
        if (variant !== "card") panel = el("div", { className: "panel warn" }, [
          el("h3", { text: reauth ? "WE NEED INVENTORY ACCESS" : "SIGN-IN EXPIRED" }),
          el("p", { text: reauth ? "We need inventory access to unlock your downloads. We only look for rovoxel gamepasses." : "Your Roblox sign-in expired. Sign in again to see your packs." }),
        ]);
      } else if (p.kind === "bundle") {
        if (owns(slug)) {
          nodes.push(el("a", { className: "btn" + sm + " dl", href: "/library/", text: "OWNED: GO TO MY PACKS" }));
        } else {
          buyNodes(p, sm, variant, nodes);
          panel = waitPanel(p, variant);
        }
      } else if (p.kind === "free" || owns(slug)) {
        var b = el("button", { type: "button", className: "btn" + sm + " dl", text: "DOWNLOAD" });
        b.addEventListener("click", function () { download(slug, b); });
        nodes.push(b);
      } else {
        buyNodes(p, sm, variant, nodes);
        panel = waitPanel(p, variant);
      }
    }

    slot.textContent = "";
    nodes.forEach(function (n) { slot.appendChild(n); });

    // Optional panel lives in a sibling container so the button row doesn't jump.
    var box = slot.closest("[data-buybox]");
    var holder = box ? box.querySelector("[data-panel]") : null;
    if (holder) {
      holder.textContent = "";
      if (panel) { holder.appendChild(panel); holder.hidden = false; } else holder.hidden = true;
    }
  }

  function buyNodes(p, sm, variant, nodes) {
    if (!forSale(p)) {
      nodes.push(el("button", { type: "button", className: "btn" + sm, disabled: true, text: "NOT FOR SALE RIGHT NOW" }));
      return;
    }
    var label = variant === "card" ? "BUY " + fmt(priceOf(p)) : "BUY ON ROBLOX (" + fmt(priceOf(p));
    var a = el("a", {
      className: "btn" + sm, href: passUrl(p), target: "_blank", rel: "noopener",
      "aria-label": "Buy " + p.name + " on Roblox for " + fmt(priceOf(p)) + " plus tax",
      onclick: function () { startWaiting(p.slug); setTimeout(render, 50); },
    }, [label, taxNote()]);
    if (variant !== "card") a.appendChild(document.createTextNode(")"));
    nodes.push(a);
  }

  function waitPanel(p, variant) {
    var w = waitingFor(p.slug);
    if (!w) return null;
    var check = el("button", { type: "button", className: "btn sm y", text: state.checking ? "CHECKING..." : "I BOUGHT IT, CHECK NOW", disabled: state.checking, onclick: function () { if (waitingFor(p.slug) && waitingFor(p.slug).expired) startWaiting(p.slug); checkNow(true); } });
    var cancel = el("button", { type: "button", className: "btn sm o", text: "CANCEL", onclick: function () { stopWaiting(p.slug); render(); } });
    var title = w.expired ? "STILL NOT SEEING IT" : "WAITING FOR YOUR PURCHASE";
    var h3 = el("h3", { text: title });
    if (!w.expired) h3.appendChild(el("span", { className: "dots", "aria-hidden": "true" }));
    var msg = w.expired
      ? "We stopped checking automatically. If you bought it, press check now. Still stuck? Open a ticket in our Discord."
      : (variant === "card" ? "Buy it on Roblox, then come back. We check every few seconds." : "Buy the gamepass on the Roblox tab, then come back here. We check every few seconds and unlock the download automatically.");
    return el("div", { className: "panel", role: "status" }, [h3, el("p", { text: msg }), el("div", { className: "row" }, [check, cancel])]);
  }

  function renderBadges() {
    document.querySelectorAll("[data-owned-badge]").forEach(function (b) {
      var bp = PACKS[b.getAttribute("data-owned-badge")];
      b.hidden = !(bp && bp.kind !== "free" && owns(bp.slug));
    });
    document.querySelectorAll("[data-owned-state]").forEach(function (s) {
      var slug = s.getAttribute("data-owned-state");
      var p = PACKS[slug];
      if (state.loading) { s.textContent = ""; return; }
      var yes = signedIn() && (owns(slug) || (p && p.kind === "free"));
      s.textContent = !signedIn() ? "" : (p && p.kind === "free" ? "FREE" : yes ? "OWNED" : "NOT OWNED");
      s.className = "state" + (yes ? " yes" : "");
    });
    document.querySelectorAll("[data-price]").forEach(function (n) {
      var p = PACKS[n.getAttribute("data-price")];
      if (p && p.price > 0) n.textContent = fmt(priceOf(p));
    });
    // 3-step visual on pack pages.
    document.querySelectorAll("[data-flow]").forEach(function (f) {
      var slug = f.getAttribute("data-flow");
      var steps = f.querySelectorAll("span");
      var stage = !signedIn() ? 0 : owns(slug) ? 2 : 1;
      steps.forEach(function (s, i) { s.className = i < stage ? "done" : i === stage ? "on" : ""; });
    });
  }

  /* ---------- nav account area ---------- */
  function renderNav() {
    document.querySelectorAll("[data-auth]").forEach(function (slot) {
      slot.textContent = "";
      if (state.loading) { slot.appendChild(el("span", { className: "btn sm skel", "aria-hidden": "true", text: "LOADING" })); return; }
      if (!signedIn()) { slot.appendChild(el("button", { type: "button", className: "btn sm c", text: "SIGN IN WITH ROBLOX", onclick: function () { openSignIn(false); } })); return; }
      var u = state.me.user;
      var menuId = "rvx-user-menu";
      var avatar = u.avatarUrl ? el("img", { src: u.avatarUrl, alt: "", width: 30, height: 30, referrerpolicy: "no-referrer" }) : el("span", { className: "ph", "aria-hidden": "true" });
      var nameSpan = el("span"); nameSpan.textContent = u.displayName || u.name;
      var btn = el("button", { type: "button", className: "user-btn", "aria-haspopup": "true", "aria-expanded": "false", "aria-controls": menuId }, [avatar, nameSpan]);
      var small = el("small"); small.textContent = "@" + u.name;
      var signOut = el("button", { type: "button", role: "menuitem", text: "Sign out", onclick: logout });
      var menu = el("div", { className: "user-menu", id: menuId, role: "menu", hidden: true }, [small, el("a", { href: "/library/", role: "menuitem", text: "My packs" }), signOut]);
      function close() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = menu.hidden;
        menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
        if (open) { var first = menu.querySelector("a,button"); if (first) first.focus(); }
      });
      menu.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); btn.focus(); } });
      slot.appendChild(btn); slot.appendChild(menu);
    });
  }

  document.addEventListener("click", function (e) {
    document.querySelectorAll("[data-auth]").forEach(function (slot) {
      if (slot.contains(e.target)) return;
      var m = slot.querySelector(".user-menu"), b = slot.querySelector(".user-btn");
      if (m && !m.hidden) { m.hidden = true; if (b) b.setAttribute("aria-expanded", "false"); }
    });
  });

  function logout() {
    api("/api/auth/logout", { method: "POST" }).then(function (r) {
      if (r.ok) {
        writeWaiting({});
        state.me = { signedIn: false, settings: settings() };
        toast("Signed out.");
        render();
      } else toast("Could not sign out. Please try again.", "err");
    });
  }

  /* ---------- library page ---------- */
  function renderLibrary() {
    var lib = document.getElementById("library");
    if (!lib) return;
    var signin = document.getElementById("lib-signin");
    var bar = document.getElementById("lib-bar");
    var who = document.getElementById("lib-who");
    var refresh = document.getElementById("lib-refresh");
    if (signin) signin.hidden = state.loading || signedIn();
    if (bar) bar.hidden = !signedIn();
    if (who && signedIn()) who.textContent = "Signed in as " + (state.me.user.displayName || state.me.user.name) + " (@" + state.me.user.name + ")" + (state.me.checkedAt ? ". Last checked " + new Date(state.me.checkedAt).toLocaleTimeString() + "." : ".");
    if (refresh && !refresh._wired) {
      refresh._wired = true;
      refresh.addEventListener("click", function () { checkNow(true); });
    }
    if (refresh) { refresh.disabled = state.checking; refresh.textContent = state.checking ? "CHECKING..." : "REFRESH PURCHASES"; }

    var mock = document.getElementById("mock-panel");
    if (mock) {
      var on = signedIn() && state.me.mock;
      mock.hidden = !on;
      var row = mock.querySelector(".row");
      if (on && row) {
        row.textContent = "";
        DATA.packs.filter(function (p) { return p.gamepassId; }).forEach(function (p) {
          var pressed = (state.me.mockPasses || []).indexOf(String(p.gamepassId)) >= 0;
          row.appendChild(el("button", {
            type: "button", "aria-pressed": String(pressed),
            text: p.name, onclick: function () {
              api("/api/dev/toggle", { method: "POST", body: { slug: p.slug } }).then(function (r) { if (r.ok) applyMe(r.data); });
            },
          }));
        });
      }
    }
  }

  function render() {
    renderNav();
    document.querySelectorAll(".buy[data-pack]").forEach(renderSlot);
    renderBadges();
    renderLibrary();
  }

  document.querySelectorAll("[data-signin]").forEach(function (b) {
    b.addEventListener("click", function () { openSignIn(false); });
  });

  /* ---------- pack filters (packs page) ---------- */
  document.querySelectorAll("#f [data-c]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#f [data-c]").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("on"); b.setAttribute("aria-pressed", "true");
      var c = b.getAttribute("data-c");
      document.querySelectorAll("#g .card").forEach(function (k) {
        var show = c === "All" || k.getAttribute("data-cat") === c;
        k.classList.remove("is-in", "reveal", "in");
        k.style.display = show ? "" : "none";
        if (show) { void k.offsetWidth; k.classList.add("is-in"); }
      });
    });
  });

  /* ---------- messages coming back from sign-in ---------- */
  (function authFlag() {
    var params = new URLSearchParams(location.search);
    var f = params.get("auth");
    if (!f) return;
    var msgs = {
      ok: ["Signed in. Welcome!", "ok"],
      denied: ["Sign-in was cancelled. You can try again any time.", ""],
      state: ["Sign-in expired or was opened in another tab. Please try again.", "err"],
      error: ["Roblox sign-in failed. Please try again.", "err"],
      inventory: ["We need inventory access to unlock your downloads.", "err"],
      checkfailed: ["Signed in, but we could not reach Roblox to check your packs yet. We will retry.", "err"],
    };
    var m = msgs[f];
    if (m) setTimeout(function () { toast(m[0], m[1]); }, 50);
    params.delete("auth");
    var q = params.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
  })();

  /* ---------- start ---------- */
  render();
  loadMe().then(function () { if (activeWaits().length) { checkNow(false); schedulePoll(POLL_MS); } });
  api("/api/prices").then(function (r) {
    if (r.ok && r.data && r.data.prices && r.data.source === "live") { state.prices = r.data.prices; render(); }
  });
})();
