/*
 * Filter panel pieces: WKLookupFilter, WKDateFilter, WKFilterPanel.
 * Requires filters.js (WKFilterSet, WKFilterNode); load filter-panel.css too.
 * Every filter exposes count() and clear() and bubbles "wk-filter-change".
 */
(function () {
  let seq = 0;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fire = el => el.dispatchEvent(new CustomEvent("wk-filter-change", { bubbles: true }));
  const titleRow = (uid, title, info, chevron) => `
    <div class="wk-fset__title-row">
      <div class="wk-fset__title-holder">
        <h3 class="wk-fset__title" id="${uid}-title">${esc(title)}</h3>
        ${info ? `<button type="button" class="wk-info-btn" title="${esc(info)}" aria-label="About ${esc(title)}: ${esc(info)}"><img src="assets/info.svg" width="16" height="16" alt=""></button>` : ""}
      </div>
      ${chevron ? `<button type="button" class="wk-fset__toggle" data-act="collapse" aria-expanded="true" aria-label="Collapse ${esc(title)}"><img src="assets/chevron-up-12.svg" width="12" height="12" alt=""></button>` : ""}
    </div>`;
  function bindCollapse(el, title) {
    el.addEventListener("click", e => {
      const b = e.target.closest('[data-act="collapse"]');
      if (!b) return;
      const col = el.classList.toggle("is-collapsed");
      b.setAttribute("aria-expanded", !col);
      b.setAttribute("aria-label", (col ? "Expand " : "Collapse ") + title);
    });
  }

  /* ---------- Lookup filter ---------- */
  class WKLookupFilter {
    constructor(el, cfg) {
      this.el = el; this.cfg = Object.assign({ title: "Lookup", items: [], limit: 7 }, cfg);
      this.uid = "wkl" + (++seq);
      this.items = this.cfg.items.map((it, i) => Object.assign({ id: "o" + i, checked: false }, typeof it === "string" ? { label: it } : it));
      this.query = ""; this.all = false;
      el.className = "wk-fset wk-lookup";
      el.setAttribute("role", "group"); el.setAttribute("aria-labelledby", this.uid + "-title");
      el.innerHTML = `<div class="wk-fset__header">${titleRow(this.uid, this.cfg.title, this.cfg.info, true)}
          <div class="wk-fset__search">
            <input type="search" id="${this.uid}-q" placeholder="${esc(this.cfg.placeholder || "Search in this filter...")}" aria-label="Search ${esc(this.cfg.title)}" autocomplete="off">
            <button type="button" class="wk-lookup__clear" aria-label="Clear search" hidden><img src="assets/close-circle.svg" width="16" height="16" alt=""></button>
            <img src="assets/search.svg" width="16" height="16" alt="">
          </div></div>
        <div class="wk-fset__body">
          <div class="wk-lookup__list" role="group" aria-label="${esc(this.cfg.title)} options"></div>
          <button type="button" class="wk-link-btn" data-act="all" aria-expanded="false" hidden><span>Show all</span><img src="assets/chevron-down-blue.svg" width="16" height="16" alt=""></button>
        </div>`;
      this.q = el.querySelector("input[type=search]");
      this.listEl = el.querySelector(".wk-lookup__list");
      this.clearBtn = el.querySelector(".wk-lookup__clear");
      this.allBtn = el.querySelector('[data-act="all"]');
      this.q.addEventListener("input", () => { this.query = this.q.value.trim().toLowerCase(); this.all = false; this.render(); });
      this.q.addEventListener("keydown", e => { if (e.key === "Escape" && this.q.value) { e.preventDefault(); this.reset(); } });
      this.clearBtn.addEventListener("click", () => { this.reset(); this.q.focus(); });
      this.allBtn.addEventListener("click", () => { this.all = !this.all; this.render(); });
      el.addEventListener("change", e => {
        const it = this.items.find(i => `${this.uid}-${i.id}` === e.target.id);
        if (!it) return;
        it.checked = e.target.checked; this.render();
        const f = el.querySelector("#" + e.target.id); if (f) f.focus();
        fire(el);
      });
      bindCollapse(el, this.cfg.title);
      this.render();
    }
    reset() { this.q.value = ""; this.query = ""; this.render(); }
    render() {
      const typing = !!this.query;
      this.el.classList.toggle("is-typing", typing);
      this.clearBtn.hidden = !typing;
      const list = typing ? this.items.filter(i => i.label.toLowerCase().includes(this.query)) : this.items.filter(i => i.checked);
      let html = list.map(i => WKFilterNode(i, { uid: this.uid })).join("");
      if (typing && !list.length) html = `<p class="wk-lookup__hint">No names match “${esc(this.query)}”.</p>`;
      this.listEl.innerHTML = html;
      this.listEl.hidden = !html;
      this.listEl.classList.toggle("is-all", this.all);
      const more = typing && list.length > this.cfg.limit;
      this.allBtn.hidden = !more;
      this.allBtn.setAttribute("aria-expanded", this.all);
      this.allBtn.querySelector("span").textContent = this.all ? "Show less" : `Show all (${list.length})`;
    }
    count() { return this.items.filter(i => i.checked).length; }
    clear() { this.items.forEach(i => { i.checked = false; }); this.reset(); }
  }

  /* ---------- Date filter + calendar ---------- */
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const pad = n => String(n).padStart(2, "0");
  const fmtD = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  function parseD(s) {
    const m = String(s).trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null;
  }

  let openCal = null;
  function closeCal(restore) {
    if (!openCal) return;
    const { pop, box, btn } = openCal;
    pop.remove(); box.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false");
    window.removeEventListener("scroll", onAway, true); window.removeEventListener("resize", onAway);
    document.removeEventListener("pointerdown", onOutside, true);
    openCal = null;
    if (restore) btn.focus();
  }
  function onAway(e) { if (openCal && !(e && e.target && e.target.nodeType === 1 && openCal.pop.contains(e.target))) closeCal(false); }
  function onOutside(e) { if (openCal && !openCal.pop.contains(e.target) && !openCal.btn.contains(e.target)) closeCal(false); }

  function showCalendar(btn, box, input, label, onPick) {
    closeCal(false);
    const pop = document.createElement("div");
    pop.className = "wk-cal"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Choose " + label + " date");
    const sel = parseD(input.value), today = new Date();
    let view = new Date((sel || today).getFullYear(), (sel || today).getMonth(), 1);
    let focusDay = sel || today;
    const draw = focus => {
      const y = view.getFullYear(), m = view.getMonth();
      const lead = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      if (focusDay.getMonth() !== m || focusDay.getFullYear() !== y) focusDay = new Date(y, m, 1);
      let cells = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => `<span class="wk-cal__dow" aria-hidden="true">${d}</span>`).join("");
      cells += "<span></span>".repeat(lead);
      for (let d = 1; d <= days; d++) {
        const dt = new Date(y, m, d);
        cells += `<button type="button" class="wk-cal__day${sameDay(dt, today) ? " is-today" : ""}" data-d="${d}" aria-pressed="${sameDay(dt, sel)}" aria-label="${d} ${MONTHS[m]} ${y}" tabindex="${sameDay(dt, focusDay) ? 0 : -1}">${d}</button>`;
      }
      pop.innerHTML = `<div class="wk-cal__head">
          <button type="button" class="wk-cal__nav wk-cal__nav--prev" data-nav="-1" aria-label="Previous month"><img src="assets/chevron-right.svg" width="16" height="16" alt=""></button>
          <p class="wk-cal__month" aria-live="polite">${MONTHS[m]} ${y}</p>
          <button type="button" class="wk-cal__nav" data-nav="1" aria-label="Next month"><img src="assets/chevron-right.svg" width="16" height="16" alt=""></button>
        </div><div class="wk-cal__grid">${cells}</div>`;
      if (focus) pop.querySelector('.wk-cal__day[tabindex="0"]').focus();
    };
    pop.addEventListener("click", e => {
      const nav = e.target.closest("[data-nav]");
      if (nav) { view = new Date(view.getFullYear(), view.getMonth() + +nav.dataset.nav, 1); draw(false); return; }
      const day = e.target.closest("[data-d]");
      if (day) { onPick(new Date(view.getFullYear(), view.getMonth(), +day.dataset.d)); closeCal(true); }
    });
    pop.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); closeCal(true); return; }
      const day = e.target.closest("[data-d]");
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (day && step) {
        e.preventDefault();
        focusDay = new Date(view.getFullYear(), view.getMonth(), +day.dataset.d + step);
        view = new Date(focusDay.getFullYear(), focusDay.getMonth(), 1);
        draw(true);
      }
      if (e.key === "Tab") { /* keep focus inside the dialog */
        const f = [...pop.querySelectorAll('button:not([tabindex="-1"])')];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    draw(false);
    document.body.appendChild(pop);
    const r = box.getBoundingClientRect(), W = pop.offsetWidth, H = pop.offsetHeight;
    let left = Math.min(r.left, window.innerWidth - W - 8), top = r.bottom + 4;
    if (top + H > window.innerHeight - 8 && r.top - H - 4 > 8) top = r.top - H - 4;
    pop.style.left = Math.max(8, left) + "px"; pop.style.top = Math.max(8, top) + "px";
    box.classList.add("is-open"); btn.setAttribute("aria-expanded", "true");
    openCal = { pop, box, btn };
    pop.querySelector('.wk-cal__day[tabindex="0"]').focus();
    window.addEventListener("scroll", onAway, true); window.addEventListener("resize", onAway);
    document.addEventListener("pointerdown", onOutside, true);
  }

  class WKDateFilter {
    constructor(el, cfg) {
      this.el = el; this.cfg = Object.assign({ title: "Date", info: null }, cfg);
      this.uid = "wkd" + (++seq); this.applied = null;
      el.className = "wk-fset wk-datef";
      el.setAttribute("role", "group"); el.setAttribute("aria-labelledby", this.uid + "-title");
      const field = (k, label) => `<div class="wk-field">
          <label for="${this.uid}-${k}">${label}</label>
          <div class="wk-field__box"><input type="text" id="${this.uid}-${k}" inputmode="numeric" placeholder="dd/mm/yyyy" autocomplete="off" aria-describedby="${this.uid}-err">
          <button type="button" class="wk-field__cal" aria-label="Choose ${label.toLowerCase()} date" aria-haspopup="dialog" aria-expanded="false"><img src="assets/calendar.svg" width="16" height="16" alt=""></button></div>
        </div>`;
      el.innerHTML = `<div class="wk-fset__header">${titleRow(this.uid, this.cfg.title, this.cfg.info, false)}</div>
        <div class="wk-datef__inputs">${field("from", "From")}${field("until", "Until")}</div>
        <p class="wk-datef__error" id="${this.uid}-err" role="alert" hidden></p>
        <button type="button" class="wk-ghost-btn">Apply</button>`;
      this.from = el.querySelector(`#${this.uid}-from`); this.until = el.querySelector(`#${this.uid}-until`);
      this.err = el.querySelector(".wk-datef__error");
      el.querySelectorAll(".wk-field__cal").forEach(btn => btn.addEventListener("click", () => {
        const box = btn.parentElement, input = box.querySelector("input");
        if (openCal && openCal.btn === btn) { closeCal(true); return; }
        showCalendar(btn, box, input, input === this.from ? "from" : "until", d => { input.value = fmtD(d); this.validate(false); });
      }));
      [this.from, this.until].forEach(i => {
        i.addEventListener("input", () => { /* auto-insert slashes while typing digits */
          const v = i.value.replace(/[^\d]/g, "").slice(0, 8);
          if (/^\d+$/.test(i.value.replace(/\//g, ""))) i.value = [v.slice(0, 2), v.slice(2, 4), v.slice(4)].filter(Boolean).join("/");
          i.parentElement.classList.remove("is-invalid");
        });
        i.addEventListener("keydown", e => { if (e.key === "Enter") this.apply(); });
      });
      el.querySelector(".wk-ghost-btn").addEventListener("click", () => this.apply());
    }
    validate(show) {
      const f = this.from.value.trim(), u = this.until.value.trim();
      const fd = f ? parseD(f) : null, ud = u ? parseD(u) : null;
      let msg = "";
      this.from.parentElement.classList.toggle("is-invalid", show && !!f && !fd);
      this.until.parentElement.classList.toggle("is-invalid", show && !!u && !ud);
      if ((f && !fd) || (u && !ud)) msg = "Enter dates as dd/mm/yyyy.";
      else if (fd && ud && fd > ud) { msg = "“From” must be on or before “Until”."; if (show) this.until.parentElement.classList.add("is-invalid"); }
      this.err.hidden = !(show && msg); this.err.textContent = msg;
      return msg ? null : { from: fd, until: ud };
    }
    apply() {
      const r = this.validate(true);
      if (!r) return;
      this.applied = r.from || r.until ? r : null;
      fire(this.el);
    }
    summary() {
      if (!this.applied) return "";
      const { from, until } = this.applied;
      return from && until ? `${fmtD(from)} – ${fmtD(until)}` : from ? `from ${fmtD(from)}` : `until ${fmtD(until)}`;
    }
    count() { return this.applied ? 1 : 0; }
    clear() { this.from.value = ""; this.until.value = ""; this.applied = null; this.validate(false); }
  }

  /* ---------- Filter panel ---------- */
  class WKFilterPanel {
    constructor(el, cfg) {
      this.el = el;
      this.cfg = Object.assign({ variant: "search", title: "Filters", counter: true, sort: null, sections: [] }, cfg);
      this.uid = "wkp" + (++seq);
      const c = this.cfg, search = c.variant === "search";
      el.className = `wk-fpanel wk-fpanel--${c.variant}`;
      el.setAttribute("aria-labelledby", this.uid + "-title");
      el.id = el.id || this.uid;
      const head = `<div class="wk-fpanel__head">
          <h2 class="wk-fpanel__title" id="${this.uid}-title">${esc(c.title)}<span class="wk-fset__badge" hidden></span></h2>
          <button type="button" class="wk-fpanel__clear" hidden>Clear all</button>
          ${search ? `<button type="button" class="wk-fpanel__collapse" aria-expanded="true" aria-controls="${this.uid}-scroll" aria-label="Collapse filters"><img src="assets/double-chevron.svg" width="40" height="40" alt=""></button>` : ""}
          <button type="button" class="wk-fpanel__close" aria-label="Close filters"${search ? " hidden" : ""}><img src="assets/close.svg" width="16" height="16" alt=""></button>
        </div>`;
      const sort = c.sort ? `<div class="wk-select${search ? "" : " wk-select--small"}">
          <label class="wk-select__label" for="${this.uid}-sort">${esc(c.sort.label || "Sorting by")}</label>
          <div class="wk-select__box"><select id="${this.uid}-sort">${c.sort.options.map(o => `<option${o === c.sort.value ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>
          <img src="assets/chevron-down.svg" width="16" height="16" alt=""></div></div>` : "";
      el.innerHTML = (search ? head : "") +
        `<div class="wk-fpanel__scroll" id="${this.uid}-scroll">${search ? "" : head}<div class="wk-fpanel__sets">${sort}</div></div>` +
        (search ? `<div class="wk-fpanel__handle" role="separator" aria-orientation="vertical" aria-label="Resize filters" tabindex="0" aria-valuemin="260" aria-valuemax="480"><img src="assets/drag-handle.svg" width="16" height="16" alt=""></div>` : "");
      const sets = el.querySelector(".wk-fpanel__sets");
      this.filters = c.sections.map(s => {
        const host = document.createElement("div"); sets.appendChild(host);
        return s.kind === "lookup" ? new WKLookupFilter(host, s.cfg) : s.kind === "date" ? new WKDateFilter(host, s.cfg) : new WKFilterSet(host, s.cfg);
      });
      this.badge = el.querySelector(".wk-fpanel__title .wk-fset__badge");
      this.clearBtn = el.querySelector(".wk-fpanel__clear");
      this.scroll = el.querySelector(".wk-fpanel__scroll");
      this.closeBtn = el.querySelector(".wk-fpanel__close");
      this.sortEl = el.querySelector("select");

      el.addEventListener("wk-filter-change", () => this.update());
      if (this.sortEl) this.sortEl.addEventListener("change", () => this.emit());
      this.clearBtn.addEventListener("click", () => { this.filters.forEach(f => f.clear()); this.update(); this.scroll.querySelector("button, input, select").focus(); });
      this.closeBtn.addEventListener("click", () => this.emit("wk-panel-close"));
      if (!search) this.scroll.addEventListener("scroll", () => el.classList.toggle("is-stuck", this.scroll.scrollTop > 0));
      else {
        this.scroll.addEventListener("scroll", () => el.classList.toggle("is-stuck", this.scroll.scrollTop > 0 && el.classList.contains("is-drawer")));
        this.bindSplit();
      }
      this.update();
    }
    bindSplit() {
      const el = this.el, col = el.querySelector(".wk-fpanel__collapse"), h = el.querySelector(".wk-fpanel__handle");
      col.addEventListener("click", () => {
        const c = el.classList.toggle("is-collapsed");
        col.setAttribute("aria-expanded", !c); col.setAttribute("aria-label", c ? "Expand filters" : "Collapse filters");
      });
      const setW = w => { w = Math.max(260, Math.min(480, Math.round(w))); el.style.setProperty("--wk-fpanel-w", w + "px"); h.setAttribute("aria-valuenow", w); };
      setW(302);
      h.addEventListener("pointerdown", e => {
        e.preventDefault(); h.setPointerCapture(e.pointerId);
        const x0 = e.clientX, w0 = el.getBoundingClientRect().width;
        const move = ev => setW(w0 + ev.clientX - x0);
        const up = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); };
        h.addEventListener("pointermove", move); h.addEventListener("pointerup", up);
      });
      h.addEventListener("keydown", e => {
        const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
        if (d) { e.preventDefault(); setW(el.getBoundingClientRect().width + d); }
        if (e.key === "Home") setW(260); if (e.key === "End") setW(480);
      });
    }
    count() { return this.filters.reduce((n, f) => n + f.count(), 0); }
    update() {
      const n = this.count();
      this.badge.hidden = !(this.cfg.counter && n);
      this.badge.textContent = n; this.badge.setAttribute("aria-label", `${n} filters applied`);
      this.clearBtn.hidden = !n;
      this.emit();
    }
    emit(type) { this.el.dispatchEvent(new CustomEvent(type || "wk-panel-change", { bubbles: true, detail: { count: this.count(), sort: this.sortEl && this.sortEl.value } })); }
    setDrawer(on, mobile) {
      this.el.classList.toggle("is-drawer", !!on);
      this.el.classList.toggle("is-mobile", !!mobile);
      this.el.classList.remove("is-collapsed", "is-stuck");
      this.closeBtn.hidden = !on && this.cfg.variant === "search";
      if (on) { this.el.setAttribute("role", "dialog"); this.el.setAttribute("aria-modal", "true"); }
      else { this.el.removeAttribute("role"); this.el.removeAttribute("aria-modal"); }
    }
  }

  window.WKLookupFilter = WKLookupFilter;
  window.WKDateFilter = WKDateFilter;
  window.WKFilterPanel = WKFilterPanel;
})();
