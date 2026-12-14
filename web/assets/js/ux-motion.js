/* The Scored motion layer (pulse to confirm, icon crossfades, reveals, rubber band, prefetch on intent), the same one
   the apps ship as lib/uxMotion.ts, compiled to a plain script for this site. Its styles are in assets/css/ux-motion.css. */
var ScoredUx = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var uxMotion_exports = {};
  __export(uxMotion_exports, {
    attachRubberBand: () => attachRubberBand,
    initUxMotion: () => initUxMotion,
    onIntent: () => onIntent,
    pulse: () => pulse
  });
  const PULSE_TARGETS = "[data-ux-pulse], [aria-pressed], input[type=checkbox], input[type=radio], [role=switch], [role=checkbox], [role=radio], [role=menuitemcheckbox], [role=menuitemradio]";
  const BIND_TARGETS = "[data-reveal]:not(.is-revealed), [data-ux-rubber]:not([data-ux-rubber-bound])";
  const DEFAULT_ICONS = ".material-symbols-outlined, .material-symbols-rounded, .material-icons, [data-ux-icon]";
  const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function restart(el, className) {
    if (reducedMotion()) return;
    el.classList.remove(className);
    el.getBoundingClientRect();
    el.classList.add(className);
    el.addEventListener("animationend", () => el.classList.remove(className), { once: true });
  }
  function pulse(el) {
    if (el) restart(el, "ux-pulse");
  }
  const isOn = (el) => {
    var _a;
    return ["aria-pressed", "aria-checked", "aria-selected"].some((name) => el.getAttribute(name) === "true") || el instanceof HTMLInputElement && el.checked || ["on", "checked", "active"].includes((_a = el.getAttribute("data-state")) != null ? _a : "");
  };
  function pulseTarget(el) {
    var _a, _b;
    if (!(el instanceof HTMLInputElement) || el.getBoundingClientRect().width > 4) return el;
    return (_b = (_a = el.closest("label")) != null ? _a : el.parentElement) != null ? _b : el;
  }
  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.top < (window.innerHeight || document.documentElement.clientHeight) && r.bottom > 0;
  }
  function attachRubberBand(strip) {
    let originX = 0;
    let originY = 0;
    let edgeX = null;
    let tracking = false;
    let offset = 0;
    const place = (x) => {
      for (const child of strip.children) child.style.translate = x ? `${x}px` : "";
    };
    const start = (e) => {
      const t = e.touches[0];
      if (!t || reducedMotion()) return;
      originX = t.clientX;
      originY = t.clientY;
      edgeX = null;
      tracking = true;
      strip.classList.remove("ux-rubber-release");
    };
    const move = (e) => {
      const t = e.touches[0];
      if (!tracking || !t) return;
      const dx = t.clientX - originX;
      if (Math.abs(t.clientY - originY) > Math.abs(dx)) return;
      const max = strip.scrollWidth - strip.clientWidth;
      const pastStart = strip.scrollLeft <= 0 && dx > 0;
      const pastEnd = strip.scrollLeft >= max - 1 && dx < 0;
      if (!pastStart && !pastEnd) {
        edgeX = null;
        return;
      }
      edgeX != null ? edgeX : edgeX = t.clientX;
      const pull = t.clientX - edgeX;
      offset = Math.sign(pull) * Math.min(56, Math.abs(pull) * 0.35);
      place(offset);
    };
    const end = () => {
      tracking = false;
      if (!offset) return;
      offset = 0;
      strip.classList.add("ux-rubber-release");
      place(0);
    };
    const opts = { passive: true };
    strip.addEventListener("touchstart", start, opts);
    strip.addEventListener("touchmove", move, opts);
    strip.addEventListener("touchend", end, opts);
    strip.addEventListener("touchcancel", end, opts);
    return () => {
      strip.removeEventListener("touchstart", start);
      strip.removeEventListener("touchmove", move);
      strip.removeEventListener("touchend", end);
      strip.removeEventListener("touchcancel", end);
    };
  }
  const prefetchers = /* @__PURE__ */ new Map();
  const prefetched = /* @__PURE__ */ new Set();
  function onIntent(key, load) {
    prefetchers.set(key, load);
  }
  let started = false;
  function initUxMotion(options = {}) {
    var _a, _b;
    if (started || typeof document === "undefined") return;
    started = true;
    const icons = (_a = options.icons) != null ? _a : DEFAULT_ICONS;
    const root = document.documentElement;
    document.addEventListener(
      "click",
      (e) => {
        var _a2, _b2;
        const el = (_b2 = (_a2 = e.target) == null ? void 0 : _a2.closest) == null ? void 0 : _b2.call(_a2, PULSE_TARGETS);
        if (!el || el.getAttribute("data-ux-pulse") === "off") return;
        requestAnimationFrame(() => requestAnimationFrame(() => el.isConnected && isOn(el) && pulse(pulseTarget(el))));
      },
      true
    );
    const reveal = typeof IntersectionObserver === "function" ? new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          reveal == null ? void 0 : reveal.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    ) : null;
    const bindOne = (el) => {
      if (el.hasAttribute("data-ux-rubber")) {
        el.setAttribute("data-ux-rubber-bound", "");
        attachRubberBand(el);
      }
      if (el.hasAttribute("data-reveal") && !el.classList.contains("is-revealed")) {
        if (!reveal || inView(el)) el.classList.add("is-revealed");
        else reveal.observe(el);
      }
    };
    const bind = (scope) => {
      if (scope instanceof HTMLElement && scope.matches(BIND_TARGETS)) bindOne(scope);
      for (const el of scope.querySelectorAll(BIND_TARGETS)) bindOne(el);
    };
    bind(document);
    root.classList.add("ux-reveal-armed");
    const swaps = new MutationObserver((records) => {
      var _a2, _b2;
      for (const record of records) {
        if (record.type === "characterData") {
          const icon = record.target.parentElement;
          if (icon == null ? void 0 : icon.matches(icons)) restart(icon, "ux-swap-in");
          continue;
        }
        if (record.type === "attributes") {
          const el = record.target;
          if (el.matches(icons) && ((_a2 = record.oldValue) != null ? _a2 : "") !== el.getAttribute("class")) {
            const was = ((_b2 = record.oldValue) != null ? _b2 : "").split(/\s+/).filter((c) => c !== "ux-swap-in").sort().join(" ");
            const now = [...el.classList].filter((c) => c !== "ux-swap-in").sort().join(" ");
            if (was !== now) restart(el, "ux-swap-in");
          }
          continue;
        }
        const host = record.target;
        if (host.nodeType === 1 && host.matches(icons) && record.removedNodes.length) {
          restart(host, "ux-swap-in");
          continue;
        }
        const replacedIcon = [...record.removedNodes].some((n) => n instanceof Element && n.matches(icons));
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (replacedIcon && node.matches(icons)) restart(node, "ux-swap-in");
          bind(node);
        }
      }
    });
    swaps.observe((_b = document.body) != null ? _b : root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class"],
      attributeOldValue: true
    });
    const intent = (e) => {
      var _a2, _b2, _c;
      const key = (_c = (_b2 = (_a2 = e.target) == null ? void 0 : _a2.closest) == null ? void 0 : _b2.call(_a2, "[data-prefetch]")) == null ? void 0 : _c.getAttribute("data-prefetch");
      if (!key || prefetched.has(key)) return;
      const load = prefetchers.get(key);
      if (!load) return;
      prefetched.add(key);
      void Promise.resolve().then(load).catch(() => prefetched.delete(key));
    };
    document.addEventListener("pointerover", intent, { passive: true });
    document.addEventListener("touchstart", intent, { passive: true });
    document.addEventListener("focusin", intent);
  }
  return __toCommonJS(uxMotion_exports);
})();
ScoredUx.initUxMotion();
