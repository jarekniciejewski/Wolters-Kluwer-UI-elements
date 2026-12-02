/*
 * WKFilterSet — renders the "Filter set" component from Basic Filters.
 * new WKFilterSet(el, {
 *   title, items: [{ label, count, disabled, checked, children: [...] }],
 *   type: "single" | "multi" | "stacked" | "radio",
 *   search: true, info: "tooltip text" | null, counter: false,
 *   limit: 5, collapsed: false
 * })
 * el fires "wk-filter-change" with detail.selected = [labels of checked leaves].
 */
(function () {
  let uidSeq = 0;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => Number(n).toLocaleString("en-US");

  const leaves = n => n.children ? n.children.flatMap(leaves) : [n];
  function stateOf(n) {
    if (!n.children) return n.checked ? "on" : "off";
    const s = n.children.map(stateOf);
    if (s.every(x => x === "on")) return "on";
    if (s.every(x => x === "off")) return "off";
    return "mixed";
  }
  function setChecked(n, v) {
    if (n.disabled) return;
    if (n.children) n.children.forEach(c => setChecked(c, v));
    else n.checked = v;
  }
  const allDisabled = n => n.disabled || (n.children ? n.children.every(allDisabled) : false);

  function nodeHTML(n, o) {
    const st = stateOf(n), dis = allDisabled(n);
    const id = `${o.uid}-${n.id}`;
    const chevron = o.chevron
      ? `<button type="button" class="wk-fnode__chevron" data-act="${o.chevron}" data-id="${n.id}" aria-expanded="${!!o.expanded}" aria-label="${o.expanded ? "Hide" : "Show"} options in ${esc(n.label)}"><img src="assets/chevron-right.svg" width="16" height="16" alt=""></button>`
      : o.spacer ? `<span class="wk-fnode__spacer"></span>` : "";
    const input = o.radio
      ? `<input type="radio" class="wk-radio" name="${o.uid}" id="${id}" data-id="${n.id}"${st === "on" ? " checked" : ""}${dis ? " disabled" : ""}>`
      : `<input type="checkbox" class="wk-checkbox${o.focus ? " is-focus" : ""}" id="${id}" data-id="${n.id}"${st === "on" ? " checked" : ""}${st === "mixed" ? " data-mixed" : ""}${dis ? " disabled" : ""}>`;
    return `<div class="wk-fnode${dis ? " is-disabled" : ""}${o.hover ? " is-hover" : ""}">
      <div class="wk-fnode__actions">${chevron}${input}</div>
      <label class="wk-fnode__label" for="${id}"><span class="wk-fnode__text">${esc(n.label)}</span>${n.count != null && o.tag !== false ? `<span class="wk-tag">${fmt(n.count)}</span>` : ""}</label>
    </div>`;
  }

  class WKFilterSet {
    constructor(el, cfg) {
      this.el = el;
      this.cfg = Object.assign({ type: "single", search: true, info: null, counter: false, limit: 5, collapsed: false }, cfg);
      this.uid = "wkf" + (++uidSeq);
      this.byId = {};
      let seq = 0;
      const walk = (list, parent) => list.forEach(n => { n.id = n.id || "n" + (++seq); n.parent = parent; this.byId[n.id] = n; if (n.children) walk(n.children, n); });
      walk(this.cfg.items, null);
      this.expanded = new Set(this.cfg.expanded || []);
      this.path = [];
      this.query = "";
      this.showAll = false;
      el.addEventListener("click", e => this.onClick(e));
      el.addEventListener("change", e => this.onChange(e));
      this.build();
    }

    build() {
      const c = this.cfg, titleId = this.uid + "-title", bodyId = this.uid + "-body";
      this.el.className = "wk-fset" + (c.collapsed ? " is-collapsed" : "");
      this.el.setAttribute("role", "group");
      this.el.setAttribute("aria-labelledby", titleId);
      this.el.innerHTML = `
        <div class="wk-fset__header">
          <div class="wk-fset__title-row">
            <div class="wk-fset__title-holder">
              <h3 class="wk-fset__title" id="${titleId}">${esc(c.title)}</h3>
              ${c.info ? `<button type="button" class="wk-info-btn" title="${esc(c.info)}" aria-label="About ${esc(c.title)}: ${esc(c.info)}"><img src="assets/info.svg" width="16" height="16" alt=""></button>` : ""}
            </div>
            <span class="wk-fset__badge" hidden></span>
            <button type="button" class="wk-fset__toggle" data-act="collapse" aria-controls="${bodyId}" aria-expanded="${!c.collapsed}" aria-label="Collapse ${esc(c.title)}"><img src="assets/chevron-up-12.svg" width="12" height="12" alt=""></button>
          </div>
          ${c.search ? `<div class="wk-fset__search"><input type="search" id="${this.uid}-q" placeholder="Search in this filter..." aria-label="Search in ${esc(c.title)}" autocomplete="off"><img src="assets/search.svg" width="16" height="16" alt=""></div>` : ""}
        </div>
        <div class="wk-fset__body" id="${bodyId}">
          <div class="wk-fset__nodes"></div>
          <button type="button" class="wk-link-btn" data-act="more" aria-expanded="false" hidden><span>Show all</span><img src="assets/chevron-down-blue.svg" width="16" height="16" alt=""></button>
        </div>`;
      this.nodesEl = this.el.querySelector(".wk-fset__nodes");
      this.moreEl = this.el.querySelector('[data-act="more"]');
      this.badgeEl = this.el.querySelector(".wk-fset__badge");

      this.query = "";
      const q = this.el.querySelector(`#${this.uid}-q`);
      if (q) q.addEventListener("input", () => { this.query = q.value.trim().toLowerCase(); this.render(); });
      this.render();
    }

    visible(n) {
      if (!this.query) return true;
      return n.label.toLowerCase().includes(this.query) || (n.children || []).some(c => this.visible(c));
    }

    list(items, grouped) {
      const t = this.cfg.type, vis = items.filter(n => this.visible(n));
      const branchy = vis.some(n => n.children);
      return vis.map(n => {
        const open = n.children && (this.expanded.has(n.id) || (!!this.query && t !== "stacked"));
        const o = { uid: this.uid, radio: t === "radio", spacer: branchy && !n.children && (t === "stacked" || grouped),
          chevron: n.children ? (t === "stacked" ? "drill" : "toggle") : null, expanded: open && t !== "stacked" };
        let h = nodeHTML(n, o);
        if (open && t !== "stacked") h += `<div class="wk-fnode__group" role="group" aria-label="${esc(n.label)}">${this.list(n.children, true)}</div>`;
        return h;
      }).join("");
    }

    render() {
      const c = this.cfg;
      let items = c.items, html = "";
      if (c.type === "stacked" && this.path.length) {
        const cur = this.byId[this.path[this.path.length - 1]];
        const back = (label, lvl) => `<button type="button" class="wk-fnode--back" data-act="back" data-level="${lvl}"><img src="assets/chevron-left-blue.svg" width="16" height="16" alt=""><span>${esc(label)}</span></button>`;
        html += back("All levels", 0);
        this.path.slice(0, -1).forEach((id, i) => html += back(this.byId[id].label, i + 1));
        html += nodeHTML(cur, { uid: this.uid, chevron: "up", expanded: true });
        items = cur.children;
        const kids = this.list(this.cut(items), true);
        html += `<div class="wk-fnode__group wk-fnode__group--stacked" role="group" aria-label="${esc(cur.label)}">${kids}</div>`;
      } else {
        html += this.list(this.cut(items), false);
      }
      const anyVisible = items.some(n => this.visible(n));
      if (!anyVisible) html += `<p class="wk-fset__empty">No options match “${esc(this.query)}”.</p>`;
      this.nodesEl.innerHTML = html;
      this.nodesEl.querySelectorAll("[data-mixed]").forEach(i => { i.indeterminate = true; });

      const more = !this.query && items.length > c.limit;
      this.moreEl.hidden = !more;
      this.moreEl.setAttribute("aria-expanded", this.showAll);
      this.moreEl.querySelector("span").textContent = this.showAll ? "Show less" : "Show all";

      const n = c.items.flatMap(leaves).filter(l => l.checked).length;
      this.badgeEl.hidden = !(c.counter && n);
      this.badgeEl.textContent = n;
      this.badgeEl.setAttribute("aria-label", `${n} selected`);
    }

    cut(items) { return this.query || this.showAll ? items : items.slice(0, this.cfg.limit); }

    onClick(e) {
      const b = e.target.closest("[data-act]");
      if (!b || !this.el.contains(b)) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "collapse") {
        const col = this.el.classList.toggle("is-collapsed");
        b.setAttribute("aria-expanded", !col);
        b.setAttribute("aria-label", (col ? "Expand " : "Collapse ") + this.cfg.title);
        return;
      }
      if (act === "more") this.showAll = !this.showAll;
      if (act === "toggle") this.expanded.has(id) ? this.expanded.delete(id) : this.expanded.add(id);
      if (act === "drill") { this.path.push(id); this.showAll = false; }
      if (act === "up") this.path.pop();
      if (act === "back") this.path = this.path.slice(0, +b.dataset.level);
      this.render();
      const again = this.nodesEl.querySelector(`[data-act="${act}"][data-id="${id}"]`) || this.nodesEl.querySelector("button, input");
      if (act !== "more" && again) again.focus();
    }

    onChange(e) {
      const i = e.target;
      if (!i.dataset || !i.dataset.id) return;
      const n = this.byId[i.dataset.id];
      if (this.cfg.type === "radio") this.cfg.items.flatMap(leaves).forEach(l => { l.checked = false; });
      setChecked(n, i.type === "radio" ? true : stateOf(n) !== "on");
      this.render();
      const f = this.el.querySelector("#" + i.id);
      if (f) f.focus();
      this.el.dispatchEvent(new CustomEvent("wk-filter-change", { bubbles: true,
        detail: { selected: this.cfg.items.flatMap(leaves).filter(l => l.checked).map(l => l.label) } }));
    }

    count() { return this.cfg.type === "radio" ? 0 : this.cfg.items.flatMap(leaves).filter(l => l.checked).length; }
    clear() {
      if (this.cfg.type !== "radio") this.cfg.items.flatMap(leaves).forEach(l => { if (!l.disabled) l.checked = false; });
      this.render();
    }

    set(opts) {
      Object.assign(this.cfg, opts);
      const col = this.el.classList.contains("is-collapsed");
      this.cfg.collapsed = col;
      this.build();
    }
  }

  window.WKFilterSet = WKFilterSet;
  window.WKFilterNode = nodeHTML;
})();
