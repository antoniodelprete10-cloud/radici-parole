/* L'Italia dei dialetti – Radar QN (già «L'Italia in una parola»), versione 2
   Nessun backend: legge JSON e CSV in data/ (e, solo nella versione riservata, nella cartella dei dati riservati) */
(function () {
  "use strict";
  var R = window.Radar, CFG = window.RQ || { base: "", extra: null };
  var B = CFG.base || "";
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var origHTML = function (s) { return esc(s).replace(/&lt;(\/?)(sup|sub|u)&gt;/g, "<$1$2>"); };
  var plain = function (s) { return String(s || "").replace(/<sup>.*?<\/sup>|<sub>.*?<\/sub>/g, "").replace(/<[^>]+>/g, "").replace(/[┴+*]/g, "").replace(/\s+/g, " ").trim(); };
  var fmt1 = function (v) { return v == null || isNaN(v) ? "–" : R.fmt(v, 1); };
  var norm = function (s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
  var slug = function (s) { return norm(s).replace(/ /g, "-"); };
  function km(a, b) { var r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; var h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
  function getJSON(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }); }
  var TC = ["--t1", "--t2", "--t3", "--t4", "--t5", "--t6", "--t7", "--t8", "--t9", "--t10"];
  var CTX = { fam: "in famiglia", ami: "con gli amici", est: "con gli estranei" };
  var TUT = [["almeno_una", "Almeno una"], ["sardo", "Sardo"], ["friulano", "Friulano"], ["francoprovenzale", "Francoprovenzale"], ["sloveno_croato", "Sloveno o croato"], ["ladino", "Ladino"], ["occitano", "Occitano"], ["greco", "Greco"], ["catalano", "Catalano"], ["albanese", "Albanese"]];

  var S = { mode: "lingue", word: null, period: null, sel: null, focus: null, layer: "aree", stage: 0, ctx: "fam", msr: "dia", tut: "almeno_una", comune: null };
  var D = { atl: {}, words: [], docs: {}, fonti: {}, comuni: [], istat: {} };
  var T = d3.zoomIdentity, W = 0, H = 0;

  /* ================= mappa ================= */
  var svg = d3.select("#map");
  svg.append("defs").append("filter").attr("id", "soft").attr("x", "-10%").attr("y", "-10%").attr("width", "120%").attr("height", "120%").append("feGaussianBlur").attr("stdDeviation", 2.2);
  var gGeo = svg.append("g"), gSea = gGeo.append("rect").attr("class", "sea");
  var gShadow = gGeo.append("g"), gOut = gGeo.append("g"), gIn = gGeo.append("g"), gArea = gGeo.append("g"), gReg = gGeo.append("g"), gLake = gGeo.append("g");
  var gRoute = svg.append("g"), gPts = svg.append("g"), gLbl = svg.append("g"), gMark = svg.append("g"), gPin = svg.append("g").attr("class", "pin");
  var PIN = null; /* il comune cercato: resta segnato sulla mappa in tutte le sezioni */
  var proj = d3.geoConicConformal().parallels([38, 46]).rotate([-12.5, 0]);
  var path = d3.geoPath(d3.geoTransform({ point: function (x, y) { var p = proj([x, y]); this.stream.point(p[0], p[1]); } }));
  var hintTimer;
  var zoom = d3.zoom().scaleExtent([1, 24])
    .filter(function (e) {
      if (e.type === "touchstart" || e.type === "touchmove") {
        if (e.touches.length < 2) { var h = $("#touchhint"); h.classList.add("on"); clearTimeout(hintTimer); hintTimer = setTimeout(function () { h.classList.remove("on"); }, 1400); return false; }
        return true;
      }
      return (!e.ctrlKey || e.type === "wheel") && !e.button;
    })
    .on("zoom", function (e) { T = e.transform; gGeo.attr("transform", T); if (e.sourceEvent && tour.on && !tour.paused && e.sourceEvent.type !== "wheel") tourPause(); schedule(); });
  svg.call(zoom);
  svg.style("touch-action", "pan-y");
  var tip = d3.select("#mapwrap").append("div").attr("class", "tipbox");

  function size() {
    var r = $("#mapwrap").getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
    var pad = W < 560 ? 10 : 26;
    proj.fitExtent([[pad, pad], [W - pad, H - pad]], { type: "MultiPoint", coordinates: [[6.7, 36.6], [18.5, 36.6], [6.7, 47.0], [18.5, 47.0]] });
    zoom.extent([[0, 0], [W, H]]).translateExtent([[-W * 0.3, -H * 0.3], [W * 1.3, H * 1.3]]);
    gSea.attr("x", -W).attr("y", -H).attr("width", W * 3).attr("height", H * 3);
    Object.keys(D.atl).forEach(function (k) { D.atl[k].locs.forEach(xy); });
    if (D.glotto) D.glotto.moderne.concat(D.glotto.antiche).forEach(xy);
    if (D.storia) D.storia.forEach(function (s) { (s.luoghi || []).forEach(xy); });
  }
  function xy(o) { var p = proj([o.lon, o.lat]); o.x = p[0]; o.y = p[1]; }
  function drawBase() {
    var IN = { ITA: 1, CHE: 1, SMR: 1, VAT: 1 };
    var fin = D.stati.features.filter(function (f) { return IN[f.properties.ADM0_A3]; });
    gShadow.selectAll("path").data(fin).join("path").attr("class", "land-shadow").attr("transform", "translate(0,3)").attr("d", path);
    gOut.selectAll("path").data(D.stati.features.filter(function (f) { return !IN[f.properties.ADM0_A3]; })).join("path").attr("class", "land-out").attr("d", path);
    gIn.selectAll("path").data(fin).join("path").attr("class", "land-in").attr("d", path);
    gReg.selectAll("path").data(D.regioni.features, function (f) { return f.properties.reg_istat_code_num; }).join("path").attr("d", path);
    gLake.selectAll("path").data(D.laghi.features).join("path").attr("class", "lake").attr("d", path);
  }
  function viewFor(pts, maxK) {
    if (!pts.length) return d3.zoomIdentity;
    var x0 = d3.min(pts, function (p) { return p.x; }), x1 = d3.max(pts, function (p) { return p.x; }), y0 = d3.min(pts, function (p) { return p.y; }), y1 = d3.max(pts, function (p) { return p.y; });
    var k = Math.min(maxK || 8, 0.86 / Math.max((x1 - x0) / W, (y1 - y0) / H, 0.02));
    k = Math.max(1, k);
    return d3.zoomIdentity.translate(W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2).scale(k);
  }
  var home = d3.zoomIdentity;
  function goHome(dur) { svg.transition().duration(R.reduced ? 0 : (dur == null ? 750 : dur)).call(zoom.transform, home); }
  function zoomTo(o, k, dur) {
    var cy = W < 860 && !$("#sheet").hidden ? H * 0.36 : H / 2;
    return svg.transition().duration(R.reduced ? 0 : dur).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity.translate(W / 2 - k * o.x, cy - k * o.y).scale(k));
  }
  $("#zin").onclick = function () { svg.transition().duration(300).call(zoom.scaleBy, 1.6); };
  $("#zout").onclick = function () { svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.6); };
  $("#zreset").onclick = function () { tourStop(); goHome(); };
  $("#map").addEventListener("keydown", function (e) {
    var k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (k) { e.preventDefault(); svg.transition().duration(200).call(zoom.translateBy, k[0] / T.k, k[1] / T.k); }
    else if (e.key === "+" || e.key === "=") svg.transition().duration(200).call(zoom.scaleBy, 1.5);
    else if (e.key === "-") svg.transition().duration(200).call(zoom.scaleBy, 1 / 1.5);
    else if (e.key === "0") goHome();
  });

  /* marcatori: un cerchio pieno per un tipo, diviso a spicchi per più tipi, vuoto se nessuno dei tipi inclusi */
  var items = [], raf = 0, places = [];
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; place(); }); }
  var arc = d3.arc();
  function radius() { return Math.max(3.6, Math.min(8, 3 + T.k * 0.7)); }
  function drawItems(list) {
    items = list;
    var g = gPts.selectAll("g.mk").data(items, function (d) { return d.key; });
    g.exit().remove();
    var en = g.enter().append("g").attr("class", "mk");
    en.merge(g).each(function (d) {
      var el = d3.select(this); el.selectAll("*").remove();
      el.classed("dim", !!d.dim).classed("sel", !!d.sel);
      el.on("click", function (e) { e.stopPropagation(); hideTip(); if (d.onClick) d.onClick(d); })
        .on("pointerenter", function (e) { if (d.tip && e.pointerType === "mouse") showTip(e, d.tip); })
        .on("pointerleave", hideTip);
      if (d.sel) el.append("circle").attr("class", "halo");
      if (!d.colors || !d.colors.length) { el.append("circle").attr("class", "none"); return; }
      if (d.colors.length === 1) { el.append("circle").attr("class", "one").style("fill", "var(" + d.colors[0] + ")"); return; }
      var n = d.colors.length;
      d.colors.forEach(function (c, i) { el.append("path").attr("class", "slice").datum({ s: i / n * 2 * Math.PI, e: (i + 1) / n * 2 * Math.PI }).style("fill", "var(" + c + ")"); });
    });
    place();
  }
  function place() {
    var r = radius();
    gPts.selectAll("g.mk").attr("transform", function (d) { return "translate(" + T.applyX(d.o.x) + "," + T.applyY(d.o.y) + ")"; })
      .each(function (d) {
        var el = d3.select(this), rr = d.sel ? r + 1.5 : r;
        el.selectAll("circle.one,circle.none").attr("r", rr);
        el.selectAll("circle.halo").attr("r", rr + 4);
        el.selectAll("path.slice").attr("d", function (s) { return arc({ innerRadius: 0, outerRadius: rr, startAngle: s.s, endAngle: s.e }); });
      });
    gMark.selectAll("circle").attr("cx", function (d) { return T.applyX(d.x); }).attr("cy", function (d) { return T.applyY(d.y); });
    gRoute.selectAll("path").attr("d", function (pts) { return pts.length > 1 ? "M" + pts.map(function (p) { return T.applyX(p.x) + "," + T.applyY(p.y); }).join("L") : null; });
    layout();
  }
  /* etichette senza sovrapposizioni, in spazio schermo, per priorità: con lo zoom compaiono più parole */
  function layout() {
    var cand = [];
    items.forEach(function (d) { if (d.label) cand.push({ key: d.key, t: d.label, x: T.applyX(d.o.x), y: T.applyY(d.o.y), pr: d.pr, cls: (d.lcls || "wl") + (d.dim ? " dim" : "") + (d.sel ? " sel" : "") }); });
    places.forEach(function (p, i) { cand.push({ key: "pl" + i, t: p.t, x: T.applyX(p.x), y: T.applyY(p.y), pr: p.pr != null ? p.pr : -5, cls: p.cls || "place", center: !!p.cls }); });
    cand.sort(function (a, b) { return a.pr - b.pr; });
    var cell = 60, grid = new Map(), out = [];
    function cells(b) { var ks = []; for (var i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for (var j = Math.floor(b[1] / cell); j <= Math.floor(b[3] / cell); j++) ks.push(i + ":" + j); return ks; }
    function free(b) { return cells(b).every(function (k) { return !(grid.get(k) || []).some(function (o) { return !(b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]); }); }); }
    function take(b) { cells(b).forEach(function (k) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }); }
    var r = radius();
    drawPin(take);
    items.forEach(function (d) { var x = T.applyX(d.o.x), y = T.applyY(d.o.y); if (x > -10 && x < W + 10 && y > -10 && y < H + 10) take([x - r, y - r, x + r, y + r]); });
    cand.forEach(function (c) {
      if (c.x < 0 || c.x > W || c.y < 0 || c.y > H) return;
      var fs = c.cls.indexOf("place") === 0 ? 6.2 : c.cls.indexOf("lang") >= 0 ? 6.8 : 7.6;
      var w = c.t.length * fs + 4, h = 16, sel = c.cls.indexOf(" sel") >= 0;
      if (sel) w *= 1.15;
      var g = r + 4;
      var opts = [[c.x + g, c.y - h / 2, "start"], [c.x - g - w, c.y - h / 2, "end"], [c.x - w / 2, c.y - h - g, "middle"], [c.x - w / 2, c.y + g - 2, "middle"]];
      if (c.center) {
        var isArea = c.cls.indexOf("area-l") >= 0;
        w = isArea ? c.t.length * 7.2 + 6 : c.t.length * 6.6 + 6;
        opts = [[c.x - w / 2, c.y - h / 2, "middle"], [c.x - w / 2, c.y - h - 4, "middle"], [c.x - w / 2, c.y + 4, "middle"]];
        // nomi dei dialetti: se il punto è occupato, si spostano di lato e una linea li collega all'area
        // quanto lontano si può spostare un nome dipende dallo zoom: sull'Italia intera niente linee
        if (isArea) (T.k < 1.6 ? [] : T.k < 3 ? [20, 30] : [20, 30, 44]).forEach(function (d) {
          [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]].forEach(function (v) {
            var cx = c.x + v[0] * (d + w / 2), cy = c.y + v[1] * d;
            opts.push([cx - w / 2, cy - h / 2, "middle", true]);
          });
        });
      }
      for (var i = 0; i < opts.length; i++) {
        var b = [opts[i][0], opts[i][1], opts[i][0] + w, opts[i][1] + h];
        if (b[0] < 2 || b[2] > W - 52 || b[1] < 2 || b[3] > H - 2) continue;
        if (sel || free(b)) { take(b); out.push({ c: c, b: b, a: opts[i][2], lead: !!opts[i][3] }); return; }
      }
    });
    gLbl.selectAll("text").data(out, function (o) { return o.c.key; }).join("text")
      .attr("class", function (o) { return o.c.cls; })
      .attr("x", function (o) { return o.a === "start" ? o.b[0] : o.a === "end" ? o.b[2] : (o.b[0] + o.b[2]) / 2; })
      .attr("y", function (o) { return o.b[1] + 12; }).attr("text-anchor", function (o) { return o.a; }).text(function (o) { return o.c.t; });
    var leads = out.filter(function (o) { return o.lead; });
    gLbl.selectAll("line.lead").data(leads, function (o) { return o.c.key; }).join("line").attr("class", "lead")
      .attr("x1", function (o) { return o.c.x; }).attr("y1", function (o) { return o.c.y; })
      .attr("x2", function (o) { return Math.max(o.b[0] + 4, Math.min(o.c.x, o.b[2] - 4)); })
      .attr("y2", function (o) { var my = (o.b[1] + o.b[3]) / 2; return Math.abs(my - o.c.y) < 4 ? my : (my > o.c.y ? o.b[1] + 2 : o.b[3] - 2); })
      .lower();
    gLbl.selectAll("circle.lead-pt").data(leads, function (o) { return o.c.key; }).join("circle").attr("class", "lead-pt").attr("r", 1.8)
      .attr("cx", function (o) { return o.c.x; }).attr("cy", function (o) { return o.c.y; });
  }
  function drawPin(take) {
    if (!PIN) return;
    var x = T.applyX(PIN.x), y = T.applyY(PIN.y), off = x < -20 || x > W + 20 || y < -20 || y > H + 20;
    gPin.attr("display", off ? "none" : null); if (off) return;
    gPin.selectAll("circle").attr("cx", x).attr("cy", y);
    var w = PIN.n.length * 7.4 + 16, h = 22, bx = x + 14 + w > W - 52 ? x - 14 - w : x + 14, by = y - h / 2;
    gPin.select("rect").attr("x", bx).attr("y", by).attr("width", w).attr("height", h);
    gPin.select("text").attr("x", bx + w / 2).attr("y", by + 15);
    take([x - 11, y - 11, x + 11, y + 11]); take([bx, by, bx + w, by + h]);
  }
  function setPin(c) {
    gPin.selectAll("*").remove();
    if (!c) { PIN = null; return; }
    var q = proj([c.lon, c.lat]); PIN = { x: q[0], y: q[1], n: c.n };
    gPin.append("circle").attr("class", "pin-pulse").attr("r", 7);
    gPin.append("circle").attr("class", "pin-ring").attr("r", 10);
    gPin.append("circle").attr("class", "pin-dot").attr("r", 5);
    gPin.append("rect").attr("class", "pin-bg").attr("rx", 3);
    gPin.append("text").attr("class", "pin-l").attr("text-anchor", "middle").text(c.n);
    gPin.attr("display", "none");
    var vx = T.applyX(PIN.x), vy = T.applyY(PIN.y), k = Math.max(T.k, 3);
    if (k !== T.k || vx < W * 0.12 || vx > W * 0.82 || vy < H * 0.12 || vy > H * 0.88) zoomTo(PIN, k, 900); else schedule();
  }
  function showTip(e, html) {
    var r = $("#mapwrap").getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    tip.html(html).classed("on", true);
    var tw = tip.node().offsetWidth, th = tip.node().offsetHeight;
    tip.style("left", Math.min(W - tw - 8, Math.max(8, x + 12)) + "px").style("top", Math.max(8, y - th - 10) + "px");
  }
  function hideTip() { tip.classed("on", false); }
  svg.on("click", function () { if (S.mode === "parole" && S.sel && !tour.on) select(null); });
  function setNote(t) { $("#mapnote").textContent = t || ""; }
  function clearChoro() { gArea.selectAll("*").remove(); gReg.selectAll("path").attr("class", "region").style("fill", null).on("pointermove", null).on("pointerleave", null).on("click", null); }

  /* ================= combobox dei comuni ================= */
  function combo(box, opts) {
    var id = box.id, list = [], act = -1;
    box.innerHTML = '<input type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' + id + '-lb" autocomplete="off" spellcheck="false" placeholder="' + esc(opts.placeholder) + '" aria-label="' + esc(opts.label) + '"><button type="button" class="clear" aria-label="Cancella" hidden>×</button><ul role="listbox" id="' + id + '-lb" hidden></ul>';
    var inp = $("input", box), ul = $("ul", box), cl = $(".clear", box);
    function close() { ul.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); act = -1; }
    function render() {
      var q = norm(inp.value); cl.hidden = !inp.value;
      if (q.length < 2) { close(); return; }
      var a = [], b = [];
      for (var i = 0; i < D.comuni.length && a.length < 12; i++) { var n = D.comuni[i].k; if (n.indexOf(q) === 0) a.push(D.comuni[i]); else if (b.length < 12 && n.indexOf(q) > 0) b.push(D.comuni[i]); }
      list = a.concat(b).slice(0, 12);
      ul.innerHTML = list.length ? list.map(function (c, i) { return '<li role="option" id="' + id + "-o" + i + '" aria-selected="false" data-i="' + i + '">' + esc(c.n) + " <small>" + esc(c.pr) + "</small></li>"; }).join("") : '<li role="option" aria-disabled="true">Nessun comune trovato</li>';
      ul.hidden = false; inp.setAttribute("aria-expanded", "true");
    }
    function pick(i) { var c = list[i]; if (!c) return; inp.value = c.n + " (" + c.pr + ")"; close(); cl.hidden = false; opts.onSelect(c); }
    function move(d) { if (ul.hidden) return; act = Math.max(0, Math.min(list.length - 1, act + d)); $$("li", ul).forEach(function (li, i) { li.setAttribute("aria-selected", i === act); }); inp.setAttribute("aria-activedescendant", id + "-o" + act); var li = $("#" + id + "-o" + act); if (li) li.scrollIntoView({ block: "nearest" }); }
    inp.addEventListener("input", render);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (ul.hidden) render(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { e.preventDefault(); pick(act >= 0 ? act : 0); }
      else if (e.key === "Escape") close();
    });
    ul.addEventListener("mousedown", function (e) { var li = e.target.closest("li[data-i]"); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
    inp.addEventListener("blur", function () { setTimeout(close, 150); });
    cl.onclick = function () { inp.value = ""; cl.hidden = true; close(); if (opts.onClear) opts.onClear(); inp.focus(); };
    return { set: function (c) { inp.value = c ? c.n + " (" + c.pr + ")" : ""; cl.hidden = !c; } };
  }
  function findComune(k) { return D.comuni.find(function (c) { return c.id === k; }); }
  function regionOf(c) {
    var p = [c.lon, c.lat], f = D.regioni.features.find(function (f) { var g = f.geometry, ps = g.type === "Polygon" ? [g.coordinates] : g.coordinates; return ps.some(function (pp) { return d3.polygonContains(pp[0], p); }); });
    return f ? { code: f.properties.reg_istat_code_num, name: f.properties.reg_name } : null;
  }
  /* punto dell'atlante per un comune: lo stesso comune (nome uguale, entro 10 km) o il più vicino entro la soglia */
  var MAXKM = { alt: 20, ais: 30, ms: 15 };
  function atlasPoint(c, atl) {
    var A = D.atl[atl], best = null, bd = 1e9;
    A.locs.forEach(function (l) { var d = km(l, c); if (d < bd) { bd = d; best = l; } });
    if (!best) return null;
    var same = norm(best.n.replace(/\s*\(.*\)$/, "")) === norm(c.n) && bd < 10;
    return { l: best, d: bd, same: same, ok: same || bd <= MAXKM[atl] };
  }

  // Atlante nazionale (punti sparsi, parole non documentate ovunque): per ogni parola la località più vicina che la documenta
  var NEARKM = 60;
  function wordPoint(c, w) {
    var A = D.atl[w.atlante], d = D.docs[w.slug], per = w.atlante === "ais" ? "s" : "u", best = null, bd = 1e9;
    A.locs.forEach(function (l) { if (!d.at[per].has(l.id)) return; var k = km(l, c); if (k < bd) { bd = k; best = l; } });
    if (!best) return null;
    var same = bd < 10 && (norm(best.n.replace(/\s*\(.*\)$/, "")) === norm(c.n) || (best.com && norm(best.com.split("/")[0]) === norm(c.n)));
    return { l: best, d: bd, same: same, ok: same || bd <= NEARKM, f: d.at[per].get(best.id) || [] };
  }
  function nearTxt(r, c) { return r.same ? esc(r.l.n) + (norm(r.l.n) === norm(c.n) ? "" : ", nel comune") : esc(r.l.n) + ", " + Math.round(r.d) + " km"; }

  /* ================= LE PAROLE ================= */
  function loadWord(w) {
    if (D.docs[w.slug]) return Promise.resolve(D.docs[w.slug]);
    var root = w.atlante === "ais" ? CFG.extra : B + "data/";
    return getJSON(root + "atlanti/" + w.atlante + "/parole/" + w.slug + ".json").then(function (d) {
      var k = 0; d.tmap = new Map();
      d.tipi.forEach(function (t) { t.color = (t.id === "altro" || t.id === "verbo" || k >= TC.length) ? "--tx" : TC[k++]; d.tmap.set(t.id, t); });
      d.at = {};
      var per = d.periodi || { u: d.punti };
      Object.keys(per).forEach(function (p) { var m = new Map(); per[p].forEach(function (x) { m.set(x.l, x.forme); }); d.at[p] = m; });
      D.docs[w.slug] = d; return d;
    });
  }
  function curWord() { return D.words.find(function (w) { return w.slug === S.word; }); }
  function formText(f, atl) {
    if (atl === "ais") { var t = plain(f.orig || f.ipa).replace(/^[:?!.,…\s]+/, "").replace(/^I+\.\s*/, "").split(/\s+I+\.\s/)[0]; var s = t.split(/\s*[;,/]\s*/)[0].replace(/\s*\(.*?\)\s*/g, " ").trim() || t; return s.length > 22 ? s.slice(0, 21) + "…" : s; }
    if (atl === "ms") return f.ipa;
    return f.t;
  }
  function labelFor(forme, atl) {
    if (!forme.length) return "";
    if (atl === "alt") return forme.map(function (f) { return f.t; }).join(" · ");
    if (atl === "ms") return forme[0].ipa + (forme.length > 1 ? " +" : "");
    return formText(forme[0], atl) + (forme.length > 1 ? " +" : "");
  }
  function hash32(n) { var h = 0; for (var i = 0; i < n.length; i++) h = Math.imul(h ^ n.charCodeAt(i), 0x9e3779b1); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
  function buildWords() {
    var groups = {};
    D.words.forEach(function (w) { (groups[w.atlante] = groups[w.atlante] || []).push(w); });
    var html = "";
    Object.keys(groups).forEach(function (a) {
      var A = D.atl[a].meta;
      html += '<p class="grp">' + esc(A.area + " · " + A.breve + " " + A.periodo.split(";")[0]) + (a === "ais" ? " · riservato" : "") + '</p><div class="chips" role="radiogroup" aria-label="Parole ' + esc(A.breve) + '">' +
        groups[a].map(function (w) { return '<button role="radio" aria-checked="false" class="' + (a === "ais" ? "res" : "") + '" data-v="' + esc(w.slug) + '">' + esc(w.label) + "</button>"; }).join("") + "</div>";
    });
    $("#words").innerHTML = html;
    $$("#words button").forEach(function (b) { b.onclick = function () { setWord(b.dataset.v); }; });
    $("#mwords").innerHTML = D.words.map(function (w) { return '<button data-v="' + esc(w.slug) + '">' + esc(w.label) + (w.atlante === "ais" ? "*" : "") + "</button>"; }).join("");
    $$("#mwords button").forEach(function (b) { b.onclick = function () { setWord(b.dataset.v); }; });
    radioKeys($("#words"));
  }
  function setWord(slugv, keepView) {
    var w = D.words.find(function (x) { return x.slug === slugv; }); if (!w) return;
    var changedAtlas = !S.word || curWord().atlante !== w.atlante;
    S.word = slugv; S.focus = null; S.sel = null; tourStop(true);
    if (w.atlante === "ais") S.period = S.period === "r" ? "r" : "s"; else S.period = "u";
    return loadWord(w).then(function () {
      if (changedAtlas || !keepView) { home = viewFor(D.atl[w.atlante].locs, w.atlante === "alt" ? 6 : 1.2); if (!keepView) goHome(600); }
      renderWord(); writeHash();
    });
  }
  function renderWord() {
    var w = curWord(); if (!w) return;
    var d = D.docs[w.slug]; if (!d) { loadWord(w).then(renderWord); return; }
    var A = D.atl[w.atlante];
    $$("#words button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === w.slug); });
    $$("#mwords button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === w.slug); });
    var seg = $("#period");
    if (d.periodi) {
      seg.hidden = false;
      seg.innerHTML = '<button role="radio" data-v="s" aria-checked="' + (S.period === "s") + '">1919–1928<small>AIS, 404 località</small></button><button role="radio" data-v="r" aria-checked="' + (S.period === "r") + '">2016–2025<small>85 località</small></button><button role="radio" data-v="c" aria-checked="' + (S.period === "c") + '">Confronto<small>copertura</small></button>';
      $$("button", seg).forEach(function (b) { b.onclick = function () { S.period = b.dataset.v; S.sel = null; tourStop(true); renderWord(); writeHash(); }; });
    } else { seg.hidden = true; seg.innerHTML = ""; }
    var list = [], n = 0;
    if (S.period === "c") {
      // copertura delle due rilevazioni AIS: solo storica, solo recente, entrambe
      var cs = { s: "--grey-3", r: "--t3", b: "--t1" }, cnt = { s: 0, r: 0, b: 0 };
      A.locs.forEach(function (l) {
        var hs = d.at.s.has(l.id), hr = d.at.r.has(l.id); if (!hs && !hr) return;
        var k = hs && hr ? "b" : hs ? "s" : "r"; cnt[k]++;
        list.push({ key: l.id, o: l, colors: [cs[k]], pr: hash32(l.id), tip: "<b>" + esc(l.n) + "</b>" + (k === "b" ? "Rilevata in entrambe" : k === "s" ? "Solo 1919–1928" : "Solo 2016–2025"), onClick: function () { } });
      });
      drawItems(list);
      $("#legend").innerHTML = [["b", "Rilevate in entrambe le inchieste"], ["s", "Solo nel 1919–1928"], ["r", "Solo nel 2016–2025"]].map(function (x) { return '<li><span class="sw" style="background:var(' + cs[x[0]] + ')"></span><span>' + x[1] + '</span><span class="n">' + cnt[x[0]] + "</span></li>"; }).join("");
      $("#atl").textContent = "La rilevazione recente copre solo 85 località della Svizzera meridionale, della Lombardia e dintorni: il confronto vale solo per le località rilevate in entrambe";
      card(); setNote("AIS, reloaded – Università di Zurigo, CC BY-NC-SA 4.0: dati riservati, non pubblicabili senza autorizzazione"); return;
    }
    var at = d.at[S.period];
    A.locs.forEach(function (l) {
      if (!at.has(l.id) && w.atlante !== "alt") return;
      var forme = at.get(l.id) || [];
      var types = []; forme.forEach(function (f) { if (types.indexOf(f.t) < 0) types.push(f.t); });
      var colors = types.map(function (t) { return d.tmap.get(t).color; });
      n++;
      list.push({ key: l.id, o: l, forme: forme, colors: colors, label: labelFor(forme, w.atlante) || "", dim: S.focus != null && (S.focus === "nessuna" ? types.length > 0 : types.indexOf(S.focus) < 0), sel: l.id === S.sel,
        pr: l.id === S.sel ? -3 : tour.on && tour.i >= 0 && tour.stops[tour.i] && tour.stops[tour.i].ex === l ? -2 : hash32(l.id),
        tip: "<b>" + esc(l.n) + "</b>" + esc(types.length ? (w.atlante === "ms" ? forme.map(function (f) { return f.ipa; }).join(", ") + " · " : "") + types.map(function (t) { return d.tmap.get(t).label; }).join(", ") : "nessuna delle forme incluse"), onClick: function (x) { select(x.o.id); } });
    });
    drawItems(list);
    legend(w, d, at);
    var meta = A.meta;
    $("#atl").innerHTML = esc(meta.nome) + ", " + esc(S.period === "r" ? "2016–2025" : meta.periodo.split(";")[0]) + " · " + n + " località · " + esc(meta.area) + ' · <button class="link" data-src="' + esc(meta.id) + '">fonte</button>' + (d.automatico ? ' <span class="tag auto">tipi raggruppati automaticamente</span>' : "");
    $("#atl [data-src]").onclick = function () { openMethod(meta.id); };
    setNote(w.atlante === "alt" ? "Atlante Lessicale Toscano via Lexibank (CC BY 4.0). Punti di rilevazione, non territori: tra un punto e l’altro non sappiamo come si dica" : w.atlante === "ms" ? "Corpus Manzini & Savoia (2005), Zenodo, CC BY 4.0. Forme ricavate da frasi; punti nel centroide del comune; tipi raggruppati da Radar" : "AIS, reloaded – Università di Zurigo, CC BY-NC-SA 4.0: dati riservati, non pubblicabili senza autorizzazione");
    $("#map").setAttribute("aria-label", "Mappa delle forme di «" + w.label.toLowerCase() + "» in " + n + " località. Elenco accessibile sotto il pannello");
    listA11y(w, d, at); card();
  }
  function legend(w, d, at) {
    var cnt = new Map(), none = 0, multi = 0;
    at.forEach(function (forme) { var ts = []; forme.forEach(function (f) { if (ts.indexOf(f.t) < 0) ts.push(f.t); }); ts.forEach(function (t) { cnt.set(t, (cnt.get(t) || 0) + 1); }); if (ts.length > 1) multi++; });
    if (w.atlante === "alt") D.atl.alt.locs.forEach(function (l) { if (!(at.get(l.id) || []).length) none++; });
    var rows = d.tipi.filter(function (t) { return cnt.get(t.id); }).map(function (t) {
      return '<li tabindex="0" role="button" data-f="' + esc(t.id) + '" aria-pressed="' + (S.focus === t.id) + '" class="' + (S.focus && S.focus !== t.id ? "off" : "") + '"><span class="sw" style="background:var(' + t.color + ')"></span><span>' + esc(t.label) + (t.etimo ? ' <span class="ex">' + esc(t.etimo) + "</span>" : t.comprende ? ' <span class="ex">tra cui ' + esc(t.comprende.join(", ")) + "</span>" : "") + '</span><span class="n">' + cnt.get(t.id) + "</span></li>";
    });
    if (multi) rows.push('<li aria-disabled="true"><span class="sw split"></span><span>Più tipi nella stessa località</span><span class="n">' + multi + "</span></li>");
    if (none) rows.push('<li tabindex="0" role="button" data-f="nessuna" aria-pressed="' + (S.focus === "nessuna") + '" class="' + (S.focus && S.focus !== "nessuna" ? "off" : "") + '"><span class="sw hollow"></span><span>Nessuna delle forme incluse nel dataset (non vuol dire «nessuna risposta»)</span><span class="n">' + none + "</span></li>");
    $("#legend").innerHTML = rows.join("");
    $$("#legend li[data-f]").forEach(function (li) {
      var go = function () { S.focus = S.focus === li.dataset.f ? null : li.dataset.f; renderWord(); };
      li.onclick = go; li.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    });
  }
  function listA11y(w, d, at) {
    var A = D.atl[w.atlante];
    $("#list ul").innerHTML = A.locs.filter(function (l) { return at.has(l.id) || w.atlante === "alt"; }).map(function (l) {
      var f = at.get(l.id) || []; return '<li><button data-l="' + esc(l.id) + '">' + esc(l.n) + " <span>" + esc(labelFor(f, w.atlante) || "–") + "</span></button></li>";
    }).join("");
    $$("#list button").forEach(function (b) { b.onclick = function () { var l = A.byId.get(b.dataset.l); select(l.id); zoomTo(l, Math.max(T.k, 3.5), 700); }; });
  }
  function select(lid) {
    S.sel = lid; renderWord(); writeHash();
    if (lid == null) $("#sheet").hidden = true;
  }
  function card() {
    var w = curWord(), slot = $("#card"), sheet = $("#sheet");
    if (!w || S.sel == null || S.period === "c") { slot.innerHTML = '<p class="card-empty">Tocca un punto sulla mappa per la scheda della località: forma registrata, trascrizione, tipo, periodo e fonte</p>'; sheet.hidden = true; return; }
    var d = D.docs[w.slug], A = D.atl[w.atlante], l = A.byId.get(S.sel), forme = d.at[S.period].get(S.sel) || [];
    var meta = A.meta;
    var when = w.atlante === "ms" ? "Pubblicato nel 2005; gli anni delle inchieste sul campo non sono nel dataset" : w.atlante === "alt" ? "Inchieste ALT 1974–1986 (l’anno della singola località non è nel dataset)" : S.period === "s" ? "Inchieste AIS 1919–1928 (anno del punto non nel dataset)" : (l.ch ? "AIS, reloaded, Svizzera meridionale, 2016–2019" : "AIS, reloaded, Lombardia e dintorni, 2021–2025");
    var head, rows = "";
    if (!forme.length) {
      head = '<p class="card-form" style="font-size:20px">Nessuna delle forme incluse</p>';
      rows = "<dt>Che cosa vuol dire</dt><dd>" + esc(meta.nota_dati) + "</dd>";
    } else {
      head = '<p class="card-form">' + forme.map(function (f) { return w.atlante === "ais" ? origHTML(f.orig || f.ipa) : w.atlante === "ms" ? '<span class="ipa">' + esc(f.ipa) + "</span>" : esc(f.t); }).join(" · ") + "</p>";
      forme.forEach(function (f, i) {
        var t = d.tmap.get(f.t);
        rows += (forme.length > 1 ? '<dt style="grid-column:1/-1;font-weight:700;color:var(--ink)">Risposta ' + (i + 1) + "</dt>" : "") +
          (w.atlante === "ais" ? "<dt>Trascrizione</dt><dd>" + origHTML(f.orig) + ' <span class="tag">originale AIS</span></dd>' : "") +
          '<dt>IPA</dt><dd class="ipa">' + esc(f.ipa) + ' <span class="tag">' + (w.atlante === "alt" ? "forma standardizzata della fonte" : w.atlante === "ms" ? "trascrizione della fonte, dalla frase «" + esc(d.glossa) + "»" : "conversione AIS, reloaded") + "</span></dd>" +
          "<dt>Tipo lessicale</dt><dd><span style=\"display:inline-block;width:9px;height:9px;border-radius:50%;background:var(" + t.color + ')"></span> ' + esc(t.label) + (f.tipo_fine && d.minori && d.minori[f.tipo_fine] ? " (" + esc(d.minori[f.tipo_fine]) + ")" : "") + (d.automatico ? ' <span class="tag auto">raggruppamento automatico Radar</span>' : ' <span class="tag">tipo della fonte</span>') + "</dd>" +
          "<dt>Etimologia</dt><dd>" + (t.etimo ? esc(t.etimo) + (t.etimo_url ? ' (<a href="' + esc(t.etimo_url) + '" target="_blank" rel="noopener">Treccani</a>)' : " (Treccani)") : "Non indicata: nessuna fonte consultata la documenta") + "</dd>";
      });
    }
    var html = '<div class="card"><button class="card-x" aria-label="Chiudi la scheda">×</button>' + head +
      '<p class="card-place">' + esc(l.n) + " <small>· " + (l.p != null ? "punto " + esc(meta.breve) + " " + esc(l.p) : esc(meta.breve) + ", località «" + esc(l.nome_fonte) + "» · coordinate del comune di " + esc(l.com.split("/")[0])) + "</small></p><dl>" +
      "<dt>Significato</dt><dd>" + esc(d.concetto) + "</dd>" + rows +
      "<dt>Periodo</dt><dd>" + esc(when) + "</dd>" +
      "<dt>Fonte</dt><dd>" + esc(meta.nome) + (d.carta ? ", carta " + esc(d.carta.numero) : "") + ' · <a href="' + esc(meta.url) + '" target="_blank" rel="noopener">dataset</a> · ' + esc(meta.licenza) + "</dd>" +
      "<dt>Audio</dt><dd>" + (forme.some(function (f) { return f.au; }) ? "Registrazione nell’archivio AIS, reloaded: non ripubblicata (licenza non commerciale)" : "Nessuna registrazione autentica utilizzabile") + "</dd>" +
      "</dl></div>";
    slot.innerHTML = html;
    $(".card-x", slot).onclick = function () { select(null); };
    sheet.innerHTML = '<button class="s-x" aria-label="Chiudi">×</button><div class="s-form">' + (forme.length ? forme.map(function (f) { return esc(formText(f, w.atlante)); }).join(" · ") : "–") + '</div><div class="s-place">' + esc(l.n) + " · " + esc(meta.breve) + " " + esc(S.period === "r" ? "2016–2025" : meta.periodo.split(";")[0]) + " · scheda completa sotto la mappa</div>";
    sheet.hidden = false;
    $(".s-x", sheet).onclick = function () { select(null); };
  }

  /* ================= viaggio ================= */
  var tour = { on: false, paused: false, i: -1, stops: [], timer: 0 };
  /* Il viaggio: una tappa per ogni forma principale, da nord a sud.
     In ogni tappa la mappa accende solo le località che usano quella forma e ne mostra un esempio. */
  var PROV = { AR: "Arezzo", FI: "Firenze", GR: "Grosseto", LI: "Livorno", LU: "Lucca", MS: "Massa-Carrara", PI: "Pisa", PT: "Pistoia", PO: "Prato", SI: "Siena" };
  function areaOf(l, toscana) {
    if (l._area) return l._area;
    if (toscana) { var best = null, bd = 1e9; D.comuni.forEach(function (c) { if (!PROV[c.pr]) return; var k = km(c, l); if (k < bd) { bd = k; best = c; } }); l._area = best ? "provincia di " + PROV[best.pr] : "Toscana"; }
    else { var r = regionOf(l); l._area = r ? r.name.split("/")[0] : "fuori dai confini regionali"; }
    return l._area;
  }
  function planTour() {
    var w = curWord(), d = D.docs[w.slug], A = D.atl[w.atlante], at = d.at[S.period === "c" ? "s" : S.period], tosc = A.meta.area === "Toscana";
    var by = new Map();
    A.locs.forEach(function (l) { (at.get(l.id) || []).forEach(function (f) { if (f.t === "altro" || f.t === "verbo") return; var g = by.get(f.t) || by.set(f.t, { t: f.t, locs: [], forms: {} }).get(f.t); if (g.locs.indexOf(l) < 0) g.locs.push(l); g.forms[l.id] = g.forms[l.id] || f; }); });
    var groups = Array.from(by.values()).filter(function (g) { return g.locs.length >= 3; }).sort(function (a, b) { return b.locs.length - a.locs.length; }).slice(0, 8);
    tour.tot = A.locs.filter(function (l) { return (at.get(l.id) || []).length; }).length;
    tour.minor = Array.from(by.values()).filter(function (g) { return groups.indexOf(g) < 0; });
    groups.forEach(function (g) {
      g.lat = d3.mean(g.locs, function (l) { return l.lat; });
      // esempio: la località più centrale del gruppo (minima distanza media dalle altre)
      g.ex = d3.least(g.locs, function (l) { return d3.mean(g.locs, function (m) { return km(l, m); }); });
      var cnt = d3.rollups(g.locs, function (v) { return v.length; }, function (l) { return areaOf(l, tosc); }).sort(function (a, b) { return b[1] - a[1]; });
      g.areas = cnt;
    });
    return groups.sort(function (a, b) { return b.lat - a.lat; });
  }
  function tourIntro() {
    var w = curWord(), A = D.atl[w.atlante], d = D.docs[w.slug];
    var n = tour.stops.length;
    return "Come si dice «" + w.label.toLowerCase() + "»? Il viaggio va da nord a sud e si ferma su " + n + (n === 1 ? " forma" : " forme") + ", le più diffuse, in ordine da nord a sud (secondo la posizione media delle località). A ogni tappa la mappa accende solo i paesi che usano quella forma, dice dove è più frequente e ne mostra un esempio cerchiato. " +
      "Fonte: " + A.meta.breve + ", " + (S.period === "r" ? "2016–2025" : A.meta.periodo.split(";")[0]) + ".";
  }
  function tourUI() {
    var n = tour.stops.length;
    $("#t-play").textContent = !tour.on ? (tour.done ? "Ricomincia" : "Avvia") : tour.paused ? "Riprendi" : "Pausa";
    $("#t-prev").disabled = !tour.on || tour.i <= 0; $("#t-next").disabled = !tour.on || tour.i >= n - 1;
    $("#t-exit").hidden = !tour.on;
    $("#t-bar").style.width = (tour.i < 0 ? 0 : ((tour.i + 1) / n) * 100) + "%";
  }
  function areaTxt(g) {
    var a = g.areas, tot = g.locs.length, top = a.slice(0, 2).filter(function (x) { return x[1] >= 2 || a.length === 1; });
    if (!top.length) return "sparse in più zone";
    var share = d3.sum(top, function (x) { return x[1]; });
    return (share === tot ? "tutte in " : "soprattutto in ") + top.map(function (x) { return x[0] + " (" + x[1] + ")"; }).join(" e ");
  }
  function tourGo(i) {
    clearTimeout(tour.timer);
    tour.i = Math.max(0, Math.min(tour.stops.length - 1, i));
    var g = tour.stops[tour.i], w = curWord(), d = D.docs[w.slug], t = d.tmap.get(g.t), ex = g.ex, f = g.forms[ex.id];
    S.focus = g.t; S.sel = null; renderWord();
    gRoute.selectAll("*").remove();
    gMark.selectAll("circle").data([ex]).join("circle").attr("class", "tourmark").attr("r", 15);
    var exForm = w.atlante === "alt" ? "" : " (" + formText(f, w.atlante) + ")";
    $("#t-text").innerHTML = '<b>Tappa ' + (tour.i + 1) + " di " + tour.stops.length + ": «" + esc(t.label) + "»</b><br>" +
      "La usano " + g.locs.length + " località su " + tour.tot + ", " + esc(areaTxt(g)) + ". Un esempio: " + esc(ex.n) + exForm + "." +
      (t.etimo ? " Etimologia: " + esc(t.etimo) + "." : "");
    var v = viewFor(g.locs, w.atlante === "alt" ? 10 : 7);
    svg.transition().duration(R.reduced ? 0 : 1400).ease(d3.easeCubicInOut).call(zoom.transform, v);
    tourUI(); R.scheduleHeight();
    if (!tour.paused) tour.timer = setTimeout(function () { if (tour.i >= tour.stops.length - 1) tourEnd(); else tourGo(tour.i + 1); }, 2500 + +$("#t-speed").value);
  }
  function tourEnd() {
    clearTimeout(tour.timer); tour.on = false; tour.done = true; gMark.selectAll("*").remove();
    var w = curWord(), d = D.docs[w.slug];
    S.focus = null; renderWord();
    var minor = tour.minor.map(function (g) { return d.tmap.get(g.t).label; });
    $("#t-text").textContent = "Fine del viaggio: " + tour.stops.length + " forme principali di «" + w.label.toLowerCase() + "», da nord a sud." +
      (minor.length ? " Altre forme compaiono in meno località (" + minor.join(", ") + ")." : "") +
      (d.tmap.has("altro") ? " In grigio le forme rare o non classificate." : "") +
      " Tocca una voce della legenda per riaccendere una forma sulla mappa.";
    goHome(1400); tourUI(); R.scheduleHeight();
  }
  function tourPause() { tour.paused = true; clearTimeout(tour.timer); tourUI(); }
  function tourStop(silent) { clearTimeout(tour.timer); var was = tour.on; if (was && S.focus) { S.focus = null; if (S.mode === "parole" && curWord() && D.docs[curWord().slug]) renderWord(); } tour.on = false; tour.paused = false; tour.i = -1; tour.done = false; gMark.selectAll("*").remove(); gRoute.selectAll("*").remove(); if (!silent || was) { $("#t-text").textContent = ""; } tourUI(); }
  if ($("#t-play")) {  // viaggio della parola: solo se la sezione «Le parole» è nella pagina
  $("#t-play").onclick = function () {
    if (!tour.on) {
      if (S.period === "c") { S.period = "s"; renderWord(); }
      tour.stops = planTour(); if (!tour.stops.length) return;
      tour.on = true; tour.paused = false; tour.done = false; gRoute.selectAll("*").remove();
      $("#t-text").textContent = tourIntro();
      goHome(600); tourUI();
      tour.timer = setTimeout(function () { tourGo(0); }, R.reduced ? 0 : 3500);
    } else if (tour.paused) { tour.paused = false; tourGo(tour.i < 0 ? 0 : tour.i); }
    else tourPause();
  };
  $("#t-prev").onclick = function () { tourGo(tour.i - 1); };
  $("#t-next").onclick = function () { tourGo(tour.i + 1); };
  $("#t-exit").onclick = function () { tourStop(); };
  $("#t-speed").onchange = function () { if (tour.on && !tour.paused && tour.i >= 0) tourGo(tour.i); };
  }

  /* ================= confronto ================= */
  var cmpSel = [null, null];
  function compare() {
    var w = curWord(), out = $("#cmp-out"); if (!w) return;
    var atl = w.atlante, cols = [], msg = [];
    if (atl === "ms") return compareMS(w, out);
    cmpSel.forEach(function (c) {
      if (!c) return;
      var r = atlasPoint(c, atl);
      if (!r || !r.ok) { msg.push("<b>" + esc(c.n) + "</b>: nessun punto dell’" + esc(D.atl[atl].meta.breve) + " entro " + MAXKM[atl] + " km" + (r ? " (il più vicino è " + esc(r.l.n) + ", a " + Math.round(r.d) + " km)" : "")); return; }
      cols.push({ c: c, r: r });
      msg.push("<b>" + esc(c.n) + "</b>: " + (r.same ? "punto " + esc(D.atl[atl].meta.breve) + " nel comune" : "non è un punto dell’atlante. Il più vicino è <b>" + esc(r.l.n) + "</b>, a " + Math.round(r.d) + " km: le sue forme non sono quelle di " + esc(c.n)));
    });
    if (!cmpSel[0] && !cmpSel[1]) { out.innerHTML = ""; return; }
    var ws = D.words.filter(function (x) { return x.atlante === atl; });
    Promise.all(ws.map(loadWord)).then(function (docs) {
      var per = atl === "ais" ? (S.period === "r" ? "r" : "s") : "u";
      var rows = docs.map(function (d, i) {
        var cells = cols.map(function (c) { return (d.at[per].get(c.r.l.id) || []).map(function (f) { return f.t; }).filter(function (t, j, a) { return a.indexOf(t) === j; }); });
        var same = cols.length === 2 && cells[0].length && cells[0].join() === cells[1].join();
        return "<tr><td>" + esc(ws[i].label) + "</td>" + cells.map(function (ts, j) { var f = d.at[per].get(cols[j].r.l.id) || []; return '<td class="f' + (same ? " same" : "") + '">' + (f.length ? esc(f.map(function (x) { return formText(x, atl); }).join(" · ")) : "–") + "</td>"; }).join("") + "</tr>";
      }).join("");
      out.innerHTML = (cols.length ? '<table><thead><tr><th>Parola</th>' + cols.map(function (c) { return "<th>" + esc(c.r.l.n) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table>" +
        (cols.length === 2 ? '<p class="msg">In grassetto le parole con gli stessi tipi documentati nei due punti. Non calcoliamo percentuali di somiglianza: non esiste un metodo condiviso su così poche parole</p>' : "") : "") +
        msg.map(function (m) { return '<p class="msg">' + m + "</p>"; }).join("") + '<p class="msg">' + esc(D.atl[atl].meta.nome) + ", " + esc(D.atl[atl].meta.periodo.split(";")[0]) + "</p>";
      if (cols[0]) { S.sel = cols[0].r.l.id; renderWord(); zoomTo(cols[0].r.l, 4, 900); }
      R.scheduleHeight();
    });
  }

  function compareMS(w, out) {
    var cs = cmpSel.filter(Boolean); if (!cs.length) { out.innerHTML = ""; return; }
    var ws = D.words.filter(function (x) { return x.atlante === "ms"; });
    Promise.all(ws.map(loadWord)).then(function () {
      var R2 = ws.map(function (x) { return cs.map(function (c) { return wordPoint(c, x); }); });
      var rows = ws.map(function (x, i) {
        var tt = R2[i].map(function (q) { return q && q.ok ? q.f.map(function (f) { return f.t; }).filter(function (t, j, a) { return a.indexOf(t) === j; }).join() : ""; });
        var same = cs.length === 2 && tt[0] && tt[0] === tt[1];
        return "<tr><td>" + esc(x.label) + "</td>" + R2[i].map(function (q, j) { return '<td class="f' + (same ? " same" : "") + '">' + (q && q.ok ? esc(q.f.map(function (z) { return formText(z, "ms"); }).join(" · ")) + ' <small class="lvl">' + nearTxt(q, cs[j]) + "</small>" : "–") + "</td>"; }).join("") + "</tr>";
      }).join("");
      out.innerHTML = '<table><thead><tr><th>Parola</th>' + cs.map(function (c) { return "<th>" + esc(c.n) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table>" +
        (cs.length === 2 ? '<p class="msg">In grassetto le parole con gli stessi tipi nelle due colonne. Per ogni comune e ogni parola mostriamo la località del corpus più vicina che la documenta, entro ' + NEARKM + " km, con la distanza: non sono le forme dei comuni scelti</p>" : "") +
        '<p class="msg">' + esc(D.atl.ms.meta.nome) + ", " + esc(D.atl.ms.meta.periodo) + "</p>";
      var q0 = wordPoint(cs[0], w); if (q0 && q0.ok) { S.sel = q0.l.id; renderWord(); zoomTo(q0.l, 4, 900); }
      R.scheduleHeight();
    });
  }

  /* ================= carta d'identità ================= */
  function areaOfComune(c) {
    if (!c || !c.area || !D.aree) return null;
    var f = D.aree.features.find(function (x) { return x.properties.codice === c.area; });
    if (!f) return null;
    var fam = D.aree.famiglie.find(function (x) { return x.id === f.properties.famiglia; });
    // varietà locale più vicina tra i nomi della carta (entro 60 km), di preferenza della stessa famiglia
    var vv = null, bd = 60;
    (D.aree.etichette || []).forEach(function (e) { var k = km(e, c) * (e.famiglia === fam.id ? 1 : 1.6); if (k < bd) { bd = k; vv = e; } });
    // isola linguistica segnata dalla carta entro 8 km
    var il = null, bi = 8;
    (D.aree.isole || []).forEach(function (e) { var k = km(e, c); if (k < bi) { bi = k; il = e; } });
    return { gruppo: f.properties.nome, famiglia: fam, transizione: c.area.indexOf("-") > 0, varieta: vv ? vv.nome : null, isola: il ? il.lingua : null };
  }
  function idcard(c) {
    S.comune = c; writeHash();
    setPin(c);
    var box = $("#idcard"); if (!c) { box.innerHTML = ""; R.scheduleHeight(); return; }
    var reg = regionOf(c), ar = areaOfComune(c);
    var rr = reg && D.istat.reg.find(function (x) { return +x.codice === +reg.code; });
    var tu = reg && D.istat.tut.find(function (x) { return +x.codice === +reg.code; });
    var areaHtml = "<h4>Area linguistica <span class=\"lvl\">carta Touring Club Italiano – Cnr, schema per comune</span></h4>" + (ar ?
      '<p class="id-area"><span class="sw" style="background:var(' + FAMC[ar.famiglia.id] + ')"></span><b>' + esc(ar.famiglia.nome) + "</b><br>" + esc(ar.gruppo) + (ar.varieta ? '<br><small class="lvl">Varietà indicata dalla carta nella zona: <i>' + esc(ar.varieta.toLowerCase()) + "</i></small>" : "") + (ar.isola ? '<br><small class="lvl">Nei dintorni la carta segna un’isola linguistica: ' + esc(ar.isola.toLowerCase()) + "</small>" : "") + (ar.famiglia.esempi ? '<br><small class="lvl">Varietà dell’area: ' + esc(ar.famiglia.esempi) + "</small>" : "") + "</p>" +
      '<p class="lvl">Ogni comune ha l’area che ne copre la maggior parte del territorio. Dentro un’area le parlate cambiano da paese a paese' + (ar.transizione ? "; questo comune è in un’area mista, di complessa classificazione" : "") + "</p>"
      : "<p>Il comune non è attribuito a nessuna area nella carta di riferimento</p>");
    var regHtml = rr ? "<h4>" + esc(rr.regione) + ' <span class="lvl">dato regionale, non comunale, Istat 2024</span></h4><p>Il <b>' + fmt1(R.num(rr.fam_dia)) + "%</b> delle persone di 6 anni e più parla solo o soprattutto dialetto in famiglia; il " + fmt1(R.num(rr.fam_alt)) + "% alterna italiano e dialetto" +
      (tu && R.num(tu.almeno_una) ? ". Il " + fmt1(R.num(tu.almeno_una)) + "% conosce almeno una lingua di minoranza tutelata" : "") + "</p>" : "";
    box.innerHTML = '<div class="idcard"><h3>' + esc(c.n) + '</h3><p class="sub">' + esc(c.pr) + (reg ? " · " + esc(reg.name) : "") + ' · carta d’identità linguistica</p><div>' + areaHtml + "</div><div>" + regHtml + "</div>" +
      '<div class="acts"><button class="btn primary" id="id-exp">Scarica la scheda</button><button class="btn" id="id-map">Vedi sulla mappa</button></div></div>';
    $("#id-exp").onclick = function () { exportCard(c, reg, rr); };
    $("#id-map").onclick = function () {
      S.layer = "aree"; S.sel = ar ? ar.famiglia.id : null; setMode("lingue");
      zoomTo(PIN, 4, 900); $(".stage").scrollIntoView({ behavior: R.reduced ? "auto" : "smooth" });
    };
    R.scheduleHeight();
  }
  function exportCard(c, reg, rr) {
    var dlg = $("#export"), body = $("#export-body");
    body.innerHTML = '<button class="dlg-x" aria-label="Chiudi">×</button><h2 id="export-t">Scarica la scheda di ' + esc(c.n) + '</h2><div class="chips small" role="radiogroup" aria-label="Formato">' +
      [["1:1", 1080, 1080], ["4:5", 1080, 1350], ["9:16", 1080, 1920], ["16:9", 1920, 1080]].map(function (f, i) { return '<button role="radio" aria-checked="' + (i === 0) + '" data-w="' + f[1] + '" data-h="' + f[2] + '">' + f[0] + "</button>"; }).join("") +
      '</div><img class="exp-prev" alt="Anteprima della scheda"><p class="note" id="exp-note"></p><button class="btn primary" id="exp-dl">Scarica PNG</button>';
    $(".dlg-x", body).onclick = function () { dlg.close(); };
    var cur = [1080, 1080];
    function draw() {
      var cv = renderCanvas(c, reg, rr, cur[0], cur[1]);
      $(".exp-prev", body).src = cv.toDataURL("image/png");
      $("#exp-dl").onclick = function () {
        cv.toBlob(function (b) {
          var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "italia-dei-dialetti-" + slug(c.n) + "-" + cur[0] + "x" + cur[1] + ".png";
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
          $("#exp-note").textContent = "Se il download non parte (succede dentro alcune app), tieni premuta l’immagine o fai clic destro per salvarla";
        });
      };
    }
    $$("[data-w]", body).forEach(function (b) { b.onclick = function () { $$("[data-w]", body).forEach(function (x) { x.setAttribute("aria-checked", x === b); }); cur = [+b.dataset.w, +b.dataset.h]; draw(); }; });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
    dlg.showModal();
  }
  function renderCanvas(c, reg, rr, w, h) {
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h; var x = cv.getContext("2d");
    var wide = w > h, pad = Math.round(w * 0.065), S1 = w / 1080;
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#1f4fd1"; x.fillRect(0, 0, w, Math.round(10 * S1));
    var y = pad + 30 * S1;
    x.fillStyle = "#1a1a1a"; x.font = "700 " + Math.round(26 * S1) + "px 'Libre Franklin', Arial"; x.fillText("RADAR · QN", pad, y);
    x.fillStyle = "#6b6b6b"; x.font = "400 " + Math.round(26 * S1) + "px 'Libre Franklin', Arial"; x.textAlign = "right"; x.fillText("L’Italia dei dialetti", w - pad, y); x.textAlign = "left";
    y += 90 * S1;
    x.fillStyle = "#0c0c0c"; x.font = "700 " + Math.round(Math.min(96, 1400 / Math.max(8, c.n.length)) * S1) + "px Newsreader, Georgia, serif"; x.fillText(c.n, pad, y);
    y += 46 * S1; x.fillStyle = "#6b6b6b"; x.font = "400 " + Math.round(26 * S1) + "px 'Libre Franklin', Arial"; x.fillText(c.pr + (reg ? " · " + reg.name : ""), pad, y);
    var colW = wide ? (w - pad * 3) / 2 : w - pad * 2, cx = pad, top = y + 50 * S1;
    y = top;
    var ar = areaOfComune(c);
    if (ar) {
      x.fillStyle = "#6b6b6b"; x.font = "400 " + Math.round(24 * S1) + "px 'Libre Franklin', Arial"; x.fillText("Area linguistica (carta Touring Club Italiano – Cnr)", cx, y, colW);
      var col = getComputedStyle(document.documentElement).getPropertyValue(FAMC[ar.famiglia.id]).trim() || "#1f4fd1";
      x.fillStyle = col; x.fillRect(cx, y + 26 * S1, 28 * S1, 28 * S1);
      x.fillStyle = "#0c0c0c"; x.font = "700 " + Math.round(48 * S1) + "px Newsreader, Georgia, serif"; x.fillText(ar.famiglia.nome, cx + 42 * S1, y + 54 * S1, colW - 42 * S1);
      x.fillStyle = "#1a1a1a"; x.font = "400 " + Math.round(28 * S1) + "px 'Libre Franklin', Arial"; x.fillText(ar.gruppo, cx, y + 100 * S1, colW);
      if (ar.famiglia.esempi) { x.fillStyle = "#6b6b6b"; x.font = "italic 400 " + Math.round(24 * S1) + "px Newsreader, Georgia, serif"; wrap(x, ar.famiglia.esempi, cx, y + 140 * S1, colW, 30 * S1); }
      y += 220 * S1;
    }
    if (wide) { cx = pad * 2 + colW; y = top; }
    if (rr) {
      x.fillStyle = "#d1452f"; x.font = "700 " + Math.round(84 * S1) + "px 'Libre Franklin', Arial"; x.fillText(fmt1(R.num(rr.fam_dia)) + "%", cx, y + 70 * S1);
      x.fillStyle = "#1a1a1a"; x.font = "400 " + Math.round(25 * S1) + "px 'Libre Franklin', Arial";
      wrap(x, "parla solo o soprattutto dialetto in famiglia. Regione " + rr.regione + ", dato regionale, Istat 2024", cx, y + 112 * S1, colW, 32 * S1);
    }
    x.strokeStyle = "#e3e3e3"; x.beginPath(); x.moveTo(pad, h - pad - 54 * S1); x.lineTo(w - pad, h - pad - 54 * S1); x.stroke();
    x.fillStyle = "#6b6b6b"; x.font = "400 " + Math.round(19 * S1) + "px 'Libre Franklin', Arial";
    var used = ar ? ["Touring Club Italiano – Cnr, «Lingue e dialetti in Italia» (1989-1992), CC BY-SA 4.0"] : [];
    wrap(x, "Fonti: " + (used.length ? used.join("; ") + "; " : "") + "Istat, CC BY 4.0. Elaborazione Radar – QN. " + location.href.split("#")[0], pad, h - pad - 26 * S1, w - pad * 2, 24 * S1);
    return cv;
  }
  function wrap(x, t, X, Y, maxW, lh) { var words = t.split(" "), line = ""; words.forEach(function (wd) { var test = line ? line + " " + wd : wd; if (x.measureText(test).width > maxW && line) { x.fillText(line, X, Y); Y += lh; line = wd; } else line = test; }); x.fillText(line, X, Y); }

  /* ================= LE LINGUE ================= */
  function buildLayers() {
    var L = [["aree", "Le aree dei dialetti"]];
    if (D.aisTratti) Object.keys(D.aisTratti).forEach(function (k) { L.push(["ais-" + k, D.aisTratti[k].titolo + " (AIS, riservato)"]); });
    $("#layers").innerHTML = L.map(function (l) { return '<button role="radio" aria-checked="false" data-v="' + l[0] + '">' + esc(l[1]) + "</button>"; }).join("");
    $$("#layers button").forEach(function (b) { b.onclick = function () { S.layer = b.dataset.v; S.sel = null; renderLingue(); writeHash(); }; });
    radioKeys($("#layers"));
    $("#layers").hidden = L.length < 2; /* nella versione pubblica c'è un solo livello: niente pulsanti */
  }
  var GC = {};
  // scala Radar: tinte di blu e di grigio, una per famiglia (le stesse del grafico dei gruppi)
  var FAMC = { galloitalici: "--f-galloitalici", veneti: "--f-veneti", toscani: "--f-toscani", mediani: "--f-mediani", meridionali: "--f-meridionali", estremi: "--f-estremi", sardi: "--f-sardi", friulani: "--f-friulani", ladini: "--f-ladini", sassgall: "--f-sassgall", minoranze: "--f-minoranze" };
  function renderAree(info) {
    var A = D.aree, fam = new Map(A.famiglie.map(function (f) { return [f.id, f]; }));
    var mixed = function (f) { return f.properties.codice.indexOf("-") > 0; };
    var tip = function (f) { var p = f.properties; return "<b>" + esc(p.nome) + "</b>" + esc(fam.get(p.famiglia).nome) + " · " + R.fmt(p.comuni, 0) + " comuni"; };
    var defs = svg.select("defs");
    A.famiglie.forEach(function (f) {
      if (!defs.select("#hatch-" + f.id).empty()) return;
      var pt = defs.append("pattern").attr("id", "hatch-" + f.id).attr("patternUnits", "userSpaceOnUse").attr("width", 4).attr("height", 4).attr("patternTransform", "rotate(45)");
      pt.append("rect").attr("width", 4).attr("height", 4).style("fill", "var(" + FAMC[f.id] + ")");
      pt.append("rect").attr("width", 1.3).attr("height", 4).style("fill", "var(--bg)").style("opacity", 0.9);
    });
    var dim = function (id) { return S.sel && S.sel !== id; };
    gArea.selectAll("path.area").data(A.features.slice().sort(function (a, b) { return b.properties.comuni - a.properties.comuni; }), function (f) { return f.properties.codice; }).join("path")
      .attr("class", function (f) { return "area" + (mixed(f) ? " mixed" : "") + (dim(f.properties.famiglia) ? " dim" : ""); })
      .attr("d", path).style("fill", function (f) { return mixed(f) ? "url(#hatch-" + f.properties.famiglia + ")" : "var(" + FAMC[f.properties.famiglia] + ")"; })
      .on("pointermove", function (e, f) { showTip(e, tip(f)); }).on("pointerleave", hideTip)
      .on("click", function (e, f) { e.stopPropagation(); showTip(e, tip(f)); });
    // fasci di isoglosse: segmenti indicativi, tratteggiati
    var isoP = function (l) { return "M" + l.linea.map(function (c) { return proj(c).join(","); }).join("L"); };
    gArea.selectAll("path.iso").data(A.isoglosse, function (l) { return l.nome; }).join("path").attr("class", "iso").attr("d", isoP)
      .on("pointermove", function (e, l) { showTip(e, "<b>Isoglossa " + esc(l.nome) + "</b>" + esc(l.descrizione)); }).on("pointerleave", hideTip)
      .on("click", function (e, l) { e.stopPropagation(); showTip(e, "<b>Isoglossa " + esc(l.nome) + "</b>" + esc(l.descrizione)); });
    // esempi di varietà: nei comuni che danno il nome (con un punto) o come etichette d'area
    // isole linguistiche: i simboli della carta, con la stessa lettera
    drawItems((A.isole || []).filter(function () { return !dim("minoranze"); }).map(function (e, i) {
      var q = proj([e.lon, e.lat]); return { key: "is" + i, o: { x: q[0], y: q[1] }, colors: ["--ink"], label: e.lettera, lcls: "wl isola-l", pr: 6, tip: "<b>Isola linguistica</b>" + esc(e.lingua) + " · posizione dalla carta TCI-CNR" };
    }));
    places = A.etichette.filter(function (e) { return e.tipo === "area" && !dim(e.famiglia); }).map(function (e) { var q = proj([e.lon, e.lat]); return { t: e.nome.toUpperCase(), x: q[0], y: q[1], cls: "place area-l" }; })
      .concat([].concat.apply([], A.isoglosse.map(function (l) { return [l.linea[0], l.linea[l.linea.length - 1]].map(function (c) { var a = proj(c); return { t: l.nome, x: a[0], y: a[1], cls: "place iso-l", pr: -8 }; }); })));
    layout();
    var isoU = []; A.isoglosse.forEach(function (l) { if (!isoU.some(function (u) { return u.nome === l.nome; })) isoU.push(l); });
    var ISOLE = {}; (A.isole || []).forEach(function (e) { ISOLE[e.lettera] = e.lingua; });
    info.innerHTML = '<p class="pane-x">Le aree linguistiche italiane secondo la carta «Lingue e dialetti in Italia» del Touring Club Italiano e del Cnr, comune per comune, con i nomi delle varietà locali, le isoglosse e le isole linguistiche. È uno schema: i confini tra dialetti sono graduali, e in molti comuni convivono più parlate</p>' +
      '<ul class="legend" id="aree-leg">' + A.famiglie.map(function (f) {
        return '<li role="button" tabindex="0" data-f="' + f.id + '" aria-pressed="' + (S.sel === f.id) + '"' + (dim(f.id) ? ' class="off"' : "") + '><span class="sw" style="background:var(' + FAMC[f.id] + ')"></span><span>' + esc(f.nome) + (f.esempi ? ' <span class="ex">' + esc(f.esempi) + "</span>" : "") + '</span><span class="n">' + R.fmt(f.comuni, 0) + "</span></li>";
      }).join("") + '<li aria-disabled="true"><span class="sw hatch"></span><span>Aree miste di complessa classificazione</span><span class="n"></span></li>' +
      '<li aria-disabled="true"><span class="sw isosw"></span><span>Isoglosse, con la lettera della carta</span><span class="n"></span></li>' +
      '<li aria-disabled="true"><span class="sw isolasw"></span><span>Isole linguistiche</span><span class="n">' + R.fmt((A.isole || []).length, 0) + "</span></li></ul>" +
      '<details class="isodet"><summary>Le isoglosse e le isole linguistiche</summary><dl class="isodl">' + isoU.map(function (l) { return "<dt>" + esc(l.nome) + "</dt><dd>" + esc(l.descrizione) + "</dd>"; }).join("") + "</dl>" +
      '<p class="isolel">' + Object.keys(ISOLE).sort().map(function (k) { return "<b>" + esc(k) + "</b> " + esc(ISOLE[k].toLowerCase()); }).join(" · ") + "</p></details>" +
      '<p class="note">Numero di comuni per area; tocca un’area per evidenziarla. Elaborazione Radar della carta «Lingue e dialetti in Italia» (Touring Club Italiano – Cnr, Atlante tematico 1989-1992), pubblicata dal Touring su Wikimedia Commons con licenza CC BY-SA 4.0, riusabile alle stesse condizioni. A ogni comune è assegnata l’area che ne copre la maggior parte del territorio sulla carta; le aree miste sono quelle che la carta segna a puntini. Isoglosse, nomi delle varietà e isole linguistiche sono ridisegnati nella posizione della carta, con un margine di errore di qualche chilometro. Non riportiamo le isofone tirolesi e due fasci dell’Italia centrale (la seconda linea C e la I–L), troppo intrecciati per ridisegnarli con certezza</p>';
    $$("#aree-leg li[data-f]").forEach(function (li) {
      var go = function () { S.sel = S.sel === li.dataset.f ? null : li.dataset.f; renderLingue(); writeHash(); };
      li.onclick = go; li.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    });
    home = d3.zoomIdentity;
    setNote("Aree, isoglosse e isole linguistiche: carta «Lingue e dialetti in Italia», Touring Club Italiano – Cnr (1989-1992), CC BY-SA 4.0; confini comunali Istat via Openpolis. Schema, non carta dialettologica");
    var big = A.famiglie.slice().sort(function (a, b) { return b.comuni - a.comuni; });
    $("#map").setAttribute("aria-label", "Mappa delle aree linguistiche italiane secondo la carta del Touring Club Italiano e del Cnr, per comune, con " + isoU.length + " isoglosse e " + (A.isole || []).length + " isole linguistiche. L’area più estesa per numero di comuni è " + big[0].nome.toLowerCase() + " (" + big[0].comuni + " comuni)");
    R.scheduleHeight();
  }
  function renderLingue() {
    $$("#layers button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S.layer); });
    places = []; clearChoro();
    var info = $("#layer-info");
    if (S.layer === "aree") return renderAree(info);
    if (S.layer === "lingue") {
      var groups = Array.from(new Set(D.glotto.moderne.map(function (m) { return m.gruppo; })));
      var GCL = TC.concat(["--t9", "--t10", "--t11", "--t12", "--t13"]); groups.forEach(function (g, i) { GC[g] = GCL[i % GCL.length]; });
      drawItems(D.glotto.moderne.map(function (m) {
        return { key: m.id, o: m, colors: [GC[m.gruppo]], label: m.nome_it || m.nome, lcls: "wl lang", pr: m.gruppo === "Gallo-italico" ? 0 : 1, sel: S.sel === m.id, tip: "<b>" + esc(m.nome) + "</b>" + esc(m.gruppo), onClick: function () { S.sel = m.id; renderLingue(); } };
      }));
      var m = D.glotto.moderne.find(function (x) { return x.id === S.sel; });
      info.innerHTML = '<p class="pane-x">Le lingue parlate in Italia secondo Glottolog, il catalogo del Max Planck Institute. Ogni punto è la posizione rappresentativa che Glottolog assegna a una lingua: non disegna la sua estensione. La classificazione è quella di Glottolog, diversa in parte dalla tradizione italiana (per esempio colloca il veneto nel romanzo dalmatico)</p>' +
        '<ul class="legend">' + groups.map(function (g) { return '<li aria-disabled="true"><span class="sw" style="background:var(' + GC[g] + ')"></span><span>' + esc(g) + '</span><span class="n">' + D.glotto.moderne.filter(function (x) { return x.gruppo === g; }).length + "</span></li>"; }).join("") + "</ul>" +
        (m ? '<div class="card"><button class="card-x" aria-label="Chiudi">×</button><p class="card-form" style="font-size:24px">' + esc(m.nome) + "</p><dl><dt>Gruppo</dt><dd>" + esc(m.gruppo) + (m.gruppo_glottolog ? " (" + esc(m.gruppo_glottolog) + ")" : "") + "</dd><dt>Classificazione</dt><dd>" + esc(m.classificazione.join(" › ")) + "</dd><dt>Stato</dt><dd>" + esc(m.stato) + ' <span class="tag">valutazione Glottolog (AES)</span></dd><dt>Codice</dt><dd>' + esc(m.id) + '</dd><dt>Fonte</dt><dd><a href="' + esc(m.url) + '" target="_blank" rel="noopener">Glottolog 5.4</a>, CC BY 4.0</dd></dl></div>' : '<p class="card-empty">Tocca un punto per la scheda della lingua</p>');
      var x = $(".card-x", info); if (x) x.onclick = function () { S.sel = null; renderLingue(); };
      home = d3.zoomIdentity; setNote("Glottolog 5.4, Max Planck Institute for Evolutionary Anthropology, CC BY 4.0. Punti rappresentativi, non aree");
      $("#map").setAttribute("aria-label", "Mappa di " + D.glotto.moderne.length + " lingue parlate in Italia secondo Glottolog");
    } else {
      var F = S.layer === "gorgia" ? D.gorgia : D.aisTratti[S.layer.slice(4)], A = D.atl[F.atlante];
      var col = d3.scaleQuantize().domain([0, 1]).range(["--grey-4", "--blue-4", "--blue-3", "--blue-2", "--blue-1"]);
      var list = F.punti.map(function (p) {
        var l = A.byId.get(Array.isArray(p) ? p[0] : p.l); if (!l) return null;
        var v = Array.isArray(p) ? p[1] : p.fric / p.n;
        return { key: l.id, o: l, colors: [Array.isArray(p) ? (v ? "--blue" : "--grey-4") : col(Math.min(0.999, v))], tip: "<b>" + esc(l.n) + "</b>" + (Array.isArray(p) ? esc(v ? F.si : F.no) : p.fric + " forme fricative su " + p.n + "<br>" + esc(p.forme.join("; "))), onClick: function () { } };
      }).filter(Boolean);
      drawItems(list);
      home = viewFor(A.locs, F.atlante === "alt" ? 6 : 1);
      info.innerHTML = '<p class="pane-x"><b>' + esc(F.domanda) + "</b> " + esc(F.testo) + "</p>" +
        (S.layer === "gorgia" ? '<div class="scale"><span>nessuna</span>' + ["--grey-4", "--blue-4", "--blue-3", "--blue-2", "--blue-1"].map(function (s) { return '<span class="bar" style="background:var(' + s + ')"></span>'; }).join("") + "<span>tutte</span></div>" : "") +
        '<p class="note">' + (S.layer === "gorgia" ? "Calcolo Radar sulle forme dell’Atlante Lessicale Toscano (1974–1986): lumaca, ciuco, capo, topo, popone. Passa il puntatore su un punto per vedere le forme. Le località con meno di due parole valide hanno un dato fragile" : "Calcolo Radar sulle trascrizioni AIS, versione riservata") + "</p>";
      setNote(S.layer === "gorgia" ? "Atlante Lessicale Toscano via Lexibank, CC BY 4.0. Elaborazione Radar" : "AIS, reloaded, CC BY-NC-SA 4.0: riservato");
      $("#map").setAttribute("aria-label", F.titolo);
    }
    if (!S._keepView) goHome(600);
  }

  /* ================= LA STORIA ================= */
  var CAPI = ["Tante lingue", "Una lingua per scrivere", "Una lingua per parlare"];
  function buildStoria() {
    $("#timeline").innerHTML = CAPI.map(function (c, k) {
      var items = D.storia.map(function (s, i) { return [s, i]; }).filter(function (x) { return x[0].capitolo === k; });
      return '<div class="cap" data-k="' + k + '"><button type="button" class="cap-t" data-i="' + items[0][1] + '"><span>' + (k + 1) + "</span> " + esc(c) + ' <small>' + items[0][0].anno + "–" + items[items.length - 1][0].anno.split("–").pop() + " · " + items.length + ' tappe</small></button><ol class="cap-l">'  + items.map(function (x) {
        return '<li><button type="button" data-i="' + x[1] + '"><span class="y">' + esc(x[0].anno) + '</span><span class="tt">' + esc(x[0].titolo) + "</span></button></li>"; }).join("") + "</ol></div>";
    }).join("");
    $$("#timeline button").forEach(function (b) { b.onclick = function () { S.stage = +b.dataset.i; renderStoria(); writeHash(); if (window.innerWidth < 760) $("#step").scrollIntoView({ behavior: R.reduced ? "auto" : "smooth", block: "start" }); }; });
  }
  var STCSV = {};
  function stCSV(f) { if (!STCSV[f]) STCSV[f] = R.loadCSV(B + "data/istat/" + f); return STCSV[f]; }
  function renderStoria() {
    var s = D.storia[S.stage]; clearChoro(); places = [];
    $$("#timeline .cap-l button").forEach(function (b) { var i = +b.dataset.i; if (i === S.stage) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); b.classList.toggle("done", i < S.stage); });
    $$("#timeline .cap").forEach(function (c) { var on = +c.dataset.k === s.capitolo; c.classList.toggle("on", on); $(".cap-t", c).setAttribute("aria-expanded", on); });
    var ids = s.fonti.slice(); [s.documento, s.grafico].forEach(function (x) { if (x) (x.fonti || [x.fonte]).forEach(function (i) { if (ids.indexOf(i) < 0) ids.push(i); }); });
    var src = ids.map(function (id) { var f = D.fonti[id]; return f ? '<li><a href="' + esc(f.u) + '" target="_blank" rel="noopener">' + esc(f.t) + "</a></li>" : ""; }).join("");
    var doc = s.documento ? '<figure class="doc"><figcaption>' + esc(s.documento.titolo) + "</figcaption>" + s.documento.righe.map(function (r) { return "<blockquote>" + esc(r) + "</blockquote>"; }).join("") + "<p>" + esc(s.documento.nota) + "</p></figure>" : "";
    var noteMap = s.mappa ? s.nota_mappa : s.grafico ? "Per questa tappa un grafico al posto della carta: i dati non hanno una geografia disegnabile con confini di oggi" : "Questa tappa non ha una carta: non ci sono dati geografici abbastanza precisi da disegnarla";
    var prev = D.storia[S.stage - 1], next = D.storia[S.stage + 1];
    $("#step").innerHTML = '<p class="step-k">Capitolo ' + (s.capitolo + 1) + " · " + esc(CAPI[s.capitolo]) + " · tappa " + (S.stage + 1) + " di " + D.storia.length + '</p><p class="step-y">' + esc(s.anno) + '</p><h3 class="step-t">' + esc(s.titolo) + '</h3><p class="step-s">' + esc(s.sintesi) + "</p>" + s.testo.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      (s.dati ? '<div class="tiles">' + s.dati.map(function (d) { return "<div><b>" + esc(d.valore) + "</b><span>" + esc(d.etichetta) + "</span></div>"; }).join("") + "</div>" : "") + doc +
      (s.grafico && s.grafico.nota ? '<p class="note">' + esc(s.grafico.nota) + "</p>" : "") +
      '<p class="note"><b>Fonti</b></p><ul class="srcs">' + src + '</ul><div class="stepnav"><button class="btn" id="st-prev"' + (prev ? "" : " disabled") + '>‹ ' + (prev ? esc(prev.anno) : "Indietro") + '</button><button class="btn primary" id="st-next"' + (next ? "" : " disabled") + ">" + (next ? esc(next.anno) + " · " + esc(next.titolo) : "Fine") + " ›</button></div>";
    $("#st-prev").onclick = function () { S.stage--; renderStoria(); writeHash(); };
    $("#st-next").onclick = function () { S.stage++; renderStoria(); writeHash(); };
    var mapNote = "";
    if (s.mappa === "antiche") {
      drawItems(D.glotto.antiche.map(function (m) { return { key: m.id, o: m, colors: ["--t8"], label: m.nome_it || m.nome, lcls: "wl lang", pr: 0, tip: "<b>" + esc(m.nome) + "</b>Glottolog " + esc(m.id), onClick: function () { } }; }));
      mapNote = "Glottolog 5.4, CC BY 4.0. Punti rappresentativi delle lingue documentate, non territori";
    } else if (s.mappa === "luoghi") {
      drawItems(s.luoghi.map(function (p, i) { return { key: "lu" + i, o: p, colors: ["--blue"], label: p.t, lcls: "wl lang", pr: 0, tip: "<b>" + esc(p.nome) + "</b>" + esc(p.t), onClick: function () { } }; }));
      mapNote = "Coordinate dei comuni attuali (Istat via Openpolis)";
    } else if (s.mappa === "choro") {
      drawItems([]); var mx = storiaChoro(s.choro); mapNote = s.choro.titolo + ". " + s.nota_mappa;
      $(".step-t").insertAdjacentHTML("afterend", '<div class="scale st-scale" aria-hidden="true"><span>0%</span>' + ["--blue-5", "--blue-4", "--blue-3", "--blue-2", "--blue-1"].map(function (c) { return '<span class="bar" style="background:var(' + c + ')"></span>'; }).join("") + "<span>" + fmt1(mx) + "%</span></div>");
    } else drawItems([]);
    home = s.mappa === "luoghi" ? viewFor(s.luoghi.map(function (p) { var q = proj([p.lon, p.lat]); return { x: q[0], y: q[1] }; }), 2.2) : d3.zoomIdentity; goHome(700);
    if (s.mappa === "luoghi" && s.luoghi.length === 1) { home = d3.zoomIdentity; goHome(0); }
    setNote(mapNote || (chartOnMap ? "Grafico al posto della carta: " + (s.grafico.nota || "dati senza una geografia disegnabile con i confini di oggi") : ""));
    $("#map").setAttribute("aria-label", "Tappa " + s.anno + ": " + s.titolo + (s.mappa === "choro" ? ". " + s.choro.titolo : ""));
    var vis = $("#stvis"), chartOnMap = s.grafico && !s.mappa;
    vis.hidden = !chartOnMap; vis.innerHTML = "";
    if (s.grafico) stCSV(s.grafico.csv).then(function (rows) {
      if (D.storia[S.stage] !== s) return;
      var box;
      if (chartOnMap) { vis.innerHTML = '<p class="stvis-y">' + esc(s.anno) + '</p><h4 class="stvis-t">' + esc(s.grafico.titolo) + '</h4><div class="stvis-c"></div>'; box = $(".stvis-c", vis); }
      else { $("#step .step-s").insertAdjacentHTML("afterend", '<figure class="stchart"><figcaption>' + esc(s.grafico.titolo) + '</figcaption><div id="st-chart"></div></figure>'); box = $("#st-chart"); }
      (s.grafico.tipo === "linea" ? stLine : stBars)(box, s.grafico, rows); R.scheduleHeight();
    });
    R.scheduleHeight();
  }
  function storiaChoro(c) {
    var rows = c.dati === "tut" ? D.istat.tut : D.istat.reg.filter(function (r) { return +r.codice > 0; });
    var by = new Map(rows.map(function (r) { return [+r.codice, r]; })), max = d3.max(rows, function (r) { return R.num(r[c.col]) || 0; }) || 1;
    var steps = ["--blue-5", "--blue-4", "--blue-3", "--blue-2", "--blue-1"], col = d3.scaleQuantize().domain([0, max]).range(steps);
    var tip = function (r) { var v = R.num(r[c.col]); return "<b>" + esc(r.regione) + "</b>" + (v ? fmt1(v) + "%" : "Dato non significativo o assente"); };
    gReg.selectAll("path").attr("class", "region choro").style("fill", function (f) { var r = by.get(f.properties.reg_istat_code_num), v = r && R.num(r[c.col]); return v ? "var(" + col(Math.min(max - 0.001, v)) + ")" : "var(--land)"; })
      .on("pointermove", function (e, f) { var r = by.get(f.properties.reg_istat_code_num); if (r) showTip(e, tip(r)); }).on("pointerleave", hideTip)
      .on("click", function (e, f) { e.stopPropagation(); var r = by.get(f.properties.reg_istat_code_num); if (r) showTip(e, tip(r)); });
    return max;
  }
  function stBars(box, g, rows) {
    var w = Math.max(260, box.clientWidth || 300), dec = g.dec == null ? 1 : g.dec;
    var data = rows.map(function (r) { return { k: r[g.cat], v: R.num(r[g.v]) }; }).filter(function (d) { return d.v != null && !isNaN(d.v); });
    var avail = box.clientHeight > 120 ? box.clientHeight : 0, bh = avail ? Math.max(12, Math.min(26, avail / data.length - 5)) : 18, gap = 5, lw = Math.min(130, w * 0.38), h = data.length * (bh + gap);
    var x = d3.scaleLinear().domain([0, d3.max(data, function (d) { return d.v; })]).range([0, w - lw - 46]);
    var svg = d3.select(box).html("").append("svg").attr("width", w).attr("height", h).attr("role", "img")
      .attr("aria-label", g.titolo + ": " + data.map(function (d) { return d.k + " " + R.fmt(d.v, dec); }).join("; "));
    var row = svg.selectAll("g").data(data).join("g").attr("transform", function (d, i) { return "translate(0," + i * (bh + gap) + ")"; });
    row.append("text").attr("x", lw - 8).attr("y", bh / 2).attr("dy", "0.35em").attr("text-anchor", "end").attr("class", "st-lab").text(function (d) { return d.k; });
    row.append("path").attr("d", function (d) { return R.barPathH(lw, 0, Math.max(1, x(d.v)), bh, 2); }).style("fill", function (d) { return d.k === g.evid ? "var(--red)" : "var(--blue)"; });
    row.append("text").attr("x", function (d) { return lw + x(d.v) + 5; }).attr("y", bh / 2).attr("dy", "0.35em").attr("class", "st-val").text(function (d) { return R.fmt(d.v, dec); });
  }
  function stLine(box, g, rows) {
    var w = Math.max(260, box.clientWidth || 300), h = box.clientHeight > 160 ? box.clientHeight : 210, m = { t: 10, r: 10, b: 24, l: 30 };
    var X = function (r) { return r[g.x] === "1987/88" ? 1988 : +r[g.x]; };
    var x = d3.scaleLinear().domain(d3.extent(rows, X)).range([m.l, w - m.r]);
    var ymax = d3.max(rows, function (r) { return d3.max(g.serie, function (s) { return R.num(r[s[0]]); }); });
    var y = d3.scaleLinear().domain([0, ymax]).nice().range([h - m.b, m.t]);
    var svg = d3.select(box).html("").append("svg").attr("width", w).attr("height", h).attr("role", "img")
      .attr("aria-label", g.titolo + ". " + g.serie.map(function (s) { return s[1] + ": " + rows.map(function (r) { return r[g.x] + " " + R.fmt(R.num(r[s[0]]), 1); }).join(", "); }).join(". "));
    svg.append("g").attr("class", "st-grid").selectAll("line").data(y.ticks(4)).join("line").attr("x1", m.l).attr("x2", w - m.r).attr("y1", y).attr("y2", y);
    svg.append("g").selectAll("text").data(y.ticks(4)).join("text").attr("class", "st-tick").attr("x", m.l - 5).attr("y", y).attr("dy", "0.35em").attr("text-anchor", "end").text(function (v) { return R.fmt(v, 0); });
    var xt = rows.map(X).filter(function (v, i, a) { return i === 0 || i === a.length - 1 || (w > 420 ? v % 40 === 1 || v % 20 === 0 : false); });
    svg.append("g").selectAll("text").data(xt).join("text").attr("class", "st-tick").attr("x", x).attr("y", h - 6).attr("text-anchor", function (v, i) { return i === 0 ? "start" : i === xt.length - 1 ? "end" : "middle"; }).text(function (v) { return v; });
    var end = g.etich === "fine", lab = [];
    g.serie.forEach(function (s) {
      var pts = rows.map(function (r) { return [x(X(r)), y(R.num(r[s[0]]))]; }), r0 = end ? rows[rows.length - 1] : rows[0], p0 = end ? pts[pts.length - 1] : pts[0];
      svg.append("path").attr("d", d3.line().curve(d3.curveMonotoneX)(pts)).attr("fill", "none").style("stroke", "var(" + s[2] + ")").attr("stroke-width", 2);
      svg.append("circle").attr("cx", p0[0]).attr("cy", p0[1]).attr("r", 3).style("fill", "var(" + s[2] + ")");
      lab.push({ y: p0[1], x: p0[0], c: s[2], t: s[1] + " " + R.fmt(R.num(r0[s[0]]), 1) + "%" });
    });
    // etichette dirette: ordinate e distanziate di almeno 14 px
    lab.sort(function (p, q) { return p.y - q.y; });
    lab.forEach(function (l, i) { l.ly = end ? l.y - 9 : l.y - 9; if (i && l.ly < lab[i - 1].ly + 14) l.ly = lab[i - 1].ly + 14; });
    lab.forEach(function (l) { svg.append("text").attr("class", "st-ser").attr("x", end ? l.x - 6 : l.x + 6).attr("text-anchor", end ? "end" : "start").attr("y", l.ly).style("fill", "var(" + l.c + ")").text(l.t); });
  }

  /* ================= OGGI ================= */
  function val(r, k) { return k === "tot" ? R.num(r[S.ctx + "_dia"]) + R.num(r[S.ctx + "_alt"]) : R.num(r[S.ctx + "_" + k]); }
  function renderOggi() {
    drawItems([]); places = [];
    ["#ctx", "#msr"].forEach(function (s) { $$(s + " button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S[s.slice(1)]); }); });
    $("#ctx").hidden = S.msr === "tut"; $("#tutelate").hidden = S.msr !== "tut";
    $$("#tutelate button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S.tut); });
    var steps = ["--blue-5", "--blue-4", "--blue-3", "--blue-2", "--blue-1"], rows, by, max, getv, tipf, it;
    if (S.msr === "tut") {
      rows = D.istat.tut; max = d3.max(rows, function (r) { return R.num(r[S.tut]) || 0; });
      getv = function (r) { return R.num(r[S.tut]); };
      tipf = function (r) { var v = getv(r); return "<b>" + esc(r.regione) + "</b>" + (v ? fmt1(v) + "% conosce " + (S.tut === "almeno_una" ? "almeno una lingua tutelata" : "la lingua: " + esc(labelTut(S.tut).toLowerCase())) : "Dato non significativo o assente"); };
      $("#big-n").textContent = fmt1(max) + "%";
      var top = rows.slice().sort(function (a, b) { return (getv(b) || 0) - (getv(a) || 0); })[0];
      $("#big-l").textContent = "il valore più alto: " + top.regione + ". Quota di persone di 6 anni e più che conoscono " + (S.tut === "almeno_una" ? "almeno una lingua tutelata" : labelTut(S.tut).toLowerCase()) + ", 2024";
      $("#map-src").textContent = "Istat, tavola 14 (2024): «persone di 6 anni e più per conoscenza delle lingue tutelate per legge», per 100 persone della regione. Conoscere una lingua non vuol dire usarla abitualmente né appartenere alla comunità. La conoscenza dell’albanese comprende anche chi è arrivato di recente dall’Albania. Tedesco e francese non sono nella tavola";
    } else {
      rows = D.istat.reg.filter(function (r) { return +r.codice > 0; }); it = D.istat.reg.find(function (r) { return +r.codice === 0; });
      max = S.msr === "tot" ? 70 : 25; getv = function (r) { return val(r, S.msr); };
      tipf = function (r) { return "<b>" + esc(r.regione) + "</b>" + CTX[S.ctx] + ", 2024:<br>solo o soprattutto dialetto " + fmt1(R.num(r[S.ctx + "_dia"])) + "%<br>alterna italiano e dialetto " + fmt1(R.num(r[S.ctx + "_alt"])) + "%<br>solo o soprattutto italiano " + fmt1(R.num(r[S.ctx + "_ita"])) + "%<br>altra lingua " + fmt1(R.num(r[S.ctx + "_altra"])) + "%"; };
      $("#big-n").textContent = fmt1(val(it, S.msr)) + "%";
      var base = D.istat.ctx.find(function (r) { return r.contesto.toLowerCase().indexOf(CTX[S.ctx].split(" ").pop()) >= 0; });
      $("#big-l").textContent = (S.msr === "dia" ? "parla solo o soprattutto dialetto " : "usa il dialetto, da solo o alternato all’italiano, ") + CTX[S.ctx] + ", Italia 2024" + (S.msr === "dia" && base ? ". Nel 1987/88 era il " + fmt1(R.num(base.dia_1988)) + "%" : "");
      $("#map-src").textContent = "Istat, «I cittadini e il tempo libero» 2024, tavola 3: per 100 persone di 6 anni e più della regione. In Sardegna, Friuli-Venezia Giulia e Alto Adige molti indicano la propria lingua come «altra lingua» e non come dialetto";
    }
    max = max || 1;
    by = new Map(rows.map(function (r) { return [+r.codice, r]; }));
    var col = d3.scaleQuantize().domain([0, max]).range(steps);
    gReg.selectAll("path").attr("class", "region choro").style("fill", function (f) { var r = by.get(f.properties.reg_istat_code_num); var v = r && getv(r); return v ? "var(" + col(Math.min(max - 0.001, v)) + ")" : "var(--land)"; })
      .on("pointermove", function (e, f) { var r = by.get(f.properties.reg_istat_code_num); if (r) showTip(e, tipf(r)); }).on("pointerleave", hideTip)
      .on("click", function (e, f) { e.stopPropagation(); var r = by.get(f.properties.reg_istat_code_num); if (r) showTip(e, tipf(r)); });
    $("#scale").innerHTML = "<span>0%</span>" + steps.map(function (s) { return '<span class="bar" style="background:var(' + s + ')"></span>'; }).join("") + "<span>" + fmt1(max) + "%" + (S.msr === "tut" ? "" : " e oltre") + "</span>";
    home = d3.zoomIdentity; goHome(600);
    setNote("Mappa per regione: un dato regionale non dice come si parla in un singolo comune");
    $("#map").setAttribute("aria-label", "Mappa regionale, dati Istat");
    chartSerie(); chartChange(); chartEta(); R.scheduleHeight();
  }
  function labelTut(k) { var t = TUT.find(function (x) { return x[0] === k; }); return t ? t[1] : k; }
  function chartSerie() {
    var box = $("#ch-serie"), data = D.istat.serie.map(function (r) { return { x: r.anno === "1987/88" ? 1988 : +r.anno, a: r.anno, ita: R.num(r.ita), dia: R.num(r.dia), alt: R.num(r.alt), altra: R.num(r.altra) }; });
    var w = box.clientWidth || 320, h = 180, m = { t: 10, r: 104, b: 22, l: 26 };
    var x = d3.scaleLinear().domain([1988, 2024]).range([m.l, w - m.r]), y = d3.scaleLinear().domain([0, 60]).range([h - m.b, m.t]);
    var SR = [["ita", "Italiano", "--grey-3"], ["alt", "Alternanza", "--blue-4"], ["dia", "Dialetto", "--blue"], ["altra", "Altra lingua", "--grey-4"]];
    var line = function (k) { return d3.line().curve(d3.curveMonotoneX).x(function (d) { return x(d.x); }).y(function (d) { return y(d[k]); })(data); };
    var lab = SR.map(function (s) { return { s: s, y: y(data[data.length - 1][s[0]]) }; }).sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 13) lab[i].y = lab[i - 1].y + 13;
    box.innerHTML = "<h3>In famiglia il dialetto è sceso da un italiano su tre a uno su dieci</h3><p class=\"s\">Lingua parlata in famiglia, % delle persone di 6 anni e più. Istat, indagini 1987/88–2024. Nel 2015 c’era anche la voce «altro» (0,3%), assente nel 2024</p>" +
      '<svg width="' + w + '" height="' + h + '" role="img" aria-label="Dialetto in famiglia dal ' + fmt1(data[0].dia) + "% del 1987/88 al " + fmt1(data[data.length - 1].dia) + '% del 2024">' +
      '<g class="grid">' + [0, 20, 40, 60].map(function (v) { return '<line x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '"></line><text x="' + (m.l - 4) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text>"; }).join("") + "</g>" +
      data.map(function (d) { return '<text x="' + x(d.x) + '" y="' + (h - 6) + '" text-anchor="middle">' + (d.x === 1988 ? "’88" : "’" + String(d.x).slice(2)) + "</text>"; }).join("") +
      SR.map(function (s) { return '<path d="' + line(s[0]) + '" fill="none" style="stroke:var(' + s[2] + ')" stroke-width="2.2"></path>' + data.map(function (d) { return '<circle cx="' + x(d.x) + '" cy="' + y(d[s[0]]) + '" r="2.5" style="fill:var(' + s[2] + ')"></circle>'; }).join(""); }).join("") +
      lab.map(function (l) { return '<text class="lbl" x="' + (w - m.r + 6) + '" y="' + (l.y + 4) + '">' + esc(l.s[1]) + " " + fmt1(data[data.length - 1][l.s[0]]) + "</text>"; }).join("") + "</svg>";
  }
  function chartChange() {
    var box = $("#ch-change"), a = D.istat.reg15, b = D.istat.reg;
    var rows = b.filter(function (r) { return +r.codice > 0; }).map(function (r) { var o = a.find(function (x) { return x.codice === r.codice; }); return { n: r.regione, v15: R.num(o[S.ctx + "_dia"]), v24: R.num(r[S.ctx + "_dia"]) }; }).sort(function (p, q) { return q.v15 - p.v15; });
    var w = box.clientWidth || 320, rh = 18, h = rows.length * rh + 28, m = { l: 118, r: 30 };
    var x = d3.scaleLinear().domain([0, 40]).range([m.l, w - m.r]);
    var down = rows.filter(function (r) { return r.v24 < r.v15; }).length;
    box.innerHTML = "<h3>Dal 2015 al 2024 il dialetto " + esc(CTX[S.ctx]) + " cala in " + down + " regioni su " + rows.length + "</h3><p class=\"s\">Solo o soprattutto dialetto, % per regione: pallino vuoto 2015, pieno 2024. Stessa indagine Istat; nel 2015 la voce «altro» valeva lo 0,3%. Le variazioni piccole possono rientrare nell’errore campionario, che l’Istat non riporta in queste tavole</p>" +
      '<svg width="' + w + '" height="' + h + '" role="img" aria-label="Confronto 2015 e 2024 per regione">' +
      '<g class="grid">' + [0, 10, 20, 30, 40].map(function (v) { return '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="0" y2="' + (h - 18) + '"></line><text x="' + x(v) + '" y="' + (h - 4) + '" text-anchor="middle">' + v + "</text>"; }).join("") + "</g>" +
      rows.map(function (r, i) { var yy = i * rh + 10; return '<text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(r.n.replace("Friuli-Venezia Giulia", "Friuli-V. Giulia").replace("Trentino-Alto Adige", "Trentino-A. Adige")) + '</text><line x1="' + x(r.v15) + '" x2="' + x(r.v24) + '" y1="' + yy + '" y2="' + yy + '" style="stroke:var(--grey-4)" stroke-width="2"></line><circle cx="' + x(r.v15) + '" cy="' + yy + '" r="4" style="fill:var(--bg);stroke:var(--grey-2)" stroke-width="1.5"></circle><circle cx="' + x(r.v24) + '" cy="' + yy + '" r="4.5" style="fill:var(--blue)"><title>' + esc(r.n) + ": " + fmt1(r.v15) + "% nel 2015, " + fmt1(r.v24) + "% nel 2024</title></circle>"; }).join("") + "</svg>";
  }
  function chartEta() {
    var box = $("#ch-eta"), rows = D.istat.eta;
    box.innerHTML = "<h3>Sopra i 75 anni il dialetto è sedici volte più diffuso che tra i bambini</h3><p class=\"s\">" + esc(CTX[S.ctx].replace(/^./, function (c) { return c.toUpperCase(); })) + ": solo o soprattutto dialetto (scuro) e alternanza (chiaro), % per età, 2024</p><div class=\"rows\">" +
      rows.map(function (r) { var a = R.num(r[S.ctx + "_dia"]), b = R.num(r[S.ctx + "_alt"]); return '<div class="row"><span>' + esc(r.classe) + ' anni</span><span class="track"><span class="fill" style="width:' + a + '%"></span><span class="fill alt" style="left:' + a + "%;width:" + b + '%"></span></span><span class="v">' + fmt1(a) + "</span></div>"; }).join("") + "</div>";
    // il titolo dipende dai dati della famiglia: lo ricontrollo
    var f6 = R.num(rows[0].fam_dia), f75 = R.num(rows[rows.length - 1].fam_dia);
    if (S.ctx !== "fam" || Math.round(f75 / f6) !== 16) $("h3", box).textContent = "Più anziani, più dialetto";
  }
  function buildOggi() {
    ["#ctx", "#msr"].forEach(function (s) { $$(s + " button").forEach(function (b) { b.onclick = function () { S[s.slice(1)] = b.dataset.v; renderOggi(); writeHash(); }; }); radioKeys($(s)); });
    $("#tutelate").innerHTML = TUT.map(function (t) { return '<button role="radio" aria-checked="false" data-v="' + t[0] + '">' + esc(t[1]) + "</button>"; }).join("");
    $$("#tutelate button").forEach(function (b) { b.onclick = function () { S.tut = b.dataset.v; renderOggi(); }; });
    radioKeys($("#tutelate"));
  }

  /* ================= modalità, tastiera, URL ================= */
  var tabs = $$(".modes button");
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () { setMode(b.dataset.mode); });
    b.addEventListener("keydown", function (e) { var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null; if (j == null) return; e.preventDefault(); var n = tabs[(j + tabs.length) % tabs.length]; n.focus(); setMode(n.dataset.mode); });
  });
  function setMode(m) {
    if (m !== "parole" && $("#t-play")) tourStop(true);
    var prev = S.mode; S.mode = m; if (prev !== m) S.sel = null;
    tabs.forEach(function (b) { var on = b.dataset.mode === m; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    $$(".pane").forEach(function (p) { p.hidden = p.id !== "pane-" + m; });
    $("#ocharts").hidden = m !== "oggi";
    $("#sheet").hidden = true; $("#stvis").hidden = true; $("#mwords").hidden = m !== "parole"; hideTip(); places = []; clearChoro(); gRoute.selectAll("*").remove(); gMark.selectAll("*").remove(); schedule();
    if (m === "parole") { if (S.word) { home = viewFor(D.atl[curWord().atlante].locs, curWord().atlante === "alt" ? 6 : 1); renderWord(); goHome(600); } }
    else if (m === "lingue") renderLingue(); else renderOggi();
    writeHash(); R.scheduleHeight();
  }
  function radioKeys(box) {
    box.addEventListener("keydown", function (e) {
      var bs = $$("button", box), i = bs.indexOf(document.activeElement); if (i < 0) return;
      var j = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : null;
      if (j == null) return; e.preventDefault(); var n = bs[(j + bs.length) % bs.length]; n.focus(); n.click();
    });
  }
  /* URL condivisibile: #modalita--w-parola--p-periodo--l-localita--c-comune--s-tappa (solo lettere, cifre e trattini) */
  var hashLock = false;
  function writeHash() {
    if (hashLock) return;
    var t = [S.mode];
    if (S.mode === "parole" && S.word) { t.push("w-" + S.word); if (S.period && S.period !== "u") t.push("p-" + S.period); if (S.sel) t.push("l-" + S.sel); }
    if (S.mode === "lingue") t.push("v-" + S.layer);
    if (S.mode === "oggi") t.push("x-" + S.ctx + "-" + S.msr);
    if (S.comune) t.push("c-" + S.comune.id);
    var h = "#" + t.join("--");
    if (location.hash !== h) { try { history.replaceState(null, "", h); } catch (e) { } }
  }
  function readHash() {
    var t = (location.hash || "").slice(1).split("--"), st = {};
    t.forEach(function (x, i) { if (i === 0) st.mode = x; else st[x.slice(0, 1)] = x.slice(2); });
    return st;
  }

  /* ================= nota metodologica ================= */
  function openMethod(focus) {
    var dlg = $("#method"), F = D.registro || [];
    $("#method-body").innerHTML = '<button class="dlg-x" aria-label="Chiudi">×</button><h2 id="method-t">Fonti e metodo</h2>' +
      "<p><b>Aree dei dialetti.</b> Dalla carta «Lingue e dialetti in Italia» del Touring Club Italiano e del Cnr (Atlante tematico 1989-1992), pubblicata dal Touring su Wikimedia Commons con licenza CC BY-SA 4.0. Abbiamo georeferenziato la carta e assegnato a ogni comune l’area che ne copre la maggior parte del territorio; isoglosse, nomi delle varietà e isole linguistiche sono ridisegnati nella loro posizione. È uno schema: i dialetti cambiano gradualmente</p>" +
      "<p><b>Uso del dialetto.</b> Istat, indagini 2015 e 2024. I dati sono regionali, non per comune</p>" +
      "<p><b>Confini.</b> Istat via Openpolis (CC BY 4.0); Natural Earth</p>" +
      '<p class="note">Elaborazione Radar – QN. La carta delle aree e i dati che ne derivano si possono riusare con licenza CC BY-SA 4.0</p>';
    $(".dlg-x", dlg).onclick = function () { dlg.close(); };
    dlg.showModal();
    if (focus) { var el = $("#src-" + focus); if (el) el.scrollIntoView({ block: "center" }); }
  }
  $("#open-method").onclick = function () { openMethod(); };
  ["#method", "#export"].forEach(function (s) { $(s).addEventListener("click", function (e) { if (e.target === e.currentTarget) e.currentTarget.close(); }); });

  /* ================= avvio ================= */
  var comboMain, comboA, comboB;
  function loadAtlas(root, id) {
    return Promise.all([getJSON(root + "atlanti/" + id + "/atlante.json"), getJSON(root + "atlanti/" + id + "/localita.json"), getJSON(root + "atlanti/" + id + "/parole.json")]).then(function (a) {
      var A = { meta: a[0], locs: a[1], byId: new Map() };
      // località dello stesso comune (stesse coordinate): disposte in cerchio a circa 2 km dal centroide, solo per renderle visibili
      var same = {}; A.locs.forEach(function (l) { var k = l.lat + "," + l.lon; (same[k] = same[k] || []).push(l); });
      Object.keys(same).forEach(function (k) { var g = same[k]; if (g.length < 2) return; g.forEach(function (l, i) { var an = 2 * Math.PI * i / g.length; l.lat += 0.018 * Math.cos(an); l.lon += 0.024 * Math.sin(an); l.spostato = true; }); });
      A.locs.forEach(function (l) { A.byId.set(l.id, l); }); D.atl[id] = A; D.words = D.words.concat(a[2]);
      var ORD = ["ms", "alt", "ais"]; D.words.sort(function (x, y) { return ORD.indexOf(x.atlante) - ORD.indexOf(y.atlante); });
    });
  }
  var core = [getJSON(B + "data/geo/stati.geojson"), getJSON(B + "data/geo/regioni.geojson"), getJSON(B + "data/geo/laghi.geojson"), Promise.resolve({ moderne: [], antiche: [] }), Promise.resolve(null), Promise.resolve(null), getJSON(B + "data/fonti.json"), getJSON(B + "registro/fonti.json").catch(function () { return []; }), getJSON(B + "data/lingue/aree.geojson"),
    R.loadCSV(B + "data/istat/uso-regioni-2024.csv"), R.loadCSV(B + "data/istat/uso-eta-2024.csv"), R.loadCSV(B + "data/istat/famiglia-serie.csv"), R.loadCSV(B + "data/istat/contesti-1988-2024.csv"), R.loadCSV(B + "data/istat/lingue-tutelate-2024.csv"), R.loadCSV(B + "data/istat/uso-regioni-2015.csv"),
    Promise.resolve(), Promise.resolve()];
  if (CFG.extra) core.push(loadAtlas(CFG.extra, "ais"), getJSON(CFG.extra + "fenomeni/ais-tratti.json").then(function (t) { D.aisTratti = t; }));
  Promise.all(core).then(function (a) {
    D.stati = a[0]; D.regioni = a[1]; D.laghi = a[2]; D.glotto = a[3]; D.gorgia = a[4]; D.storia = a[5]; D.fonti = a[6]; D.registro = a[7]; D.aree = a[8];
    D.istat = { reg: a[9], eta: a[10], serie: a[11], ctx: a[12], tut: a[13], reg15: a[14] };
    var NI = { "Arbëreshë Albanian": "Arbëresh (albanese)", "Apulian-Calabrian Greek": "Greco di Puglia e Calabria", "Continental Southern Italian": "Italiano meridionale", "Logudorese Sardinian": "Sardo logudorese", "Campidanese Sardinian": "Sardo campidanese", "Sassarese Sardinian": "Sassarese", "Gallurese Sardinian": "Gallurese",
      "Faeto and Celle San Vito Francoprovencal": "Francoprovenzale di Faeto e Celle", "Judeo-Italian": "Giudeo-italiano", Piemontese: "Piemontese", Lombard: "Lombardo", Ligurian: "Ligure", Emiliano: "Emiliano", Romagnol: "Romagnolo", Venetian: "Veneto", Friulian: "Friulano", Ladin: "Ladino", Italian: "Italiano", Sicilian: "Siciliano", Corsican: "Corso",
      Slavomolisano: "Croato molisano", Slovenian: "Sloveno", Walser: "Walser", Cimbrian: "Cimbro", "Mòcheno": "Mòcheno", Occitan: "Occitano", Gardiol: "Occitano di Guardia Piemontese", Algherese: "Catalano di Alghero", Romansh: "Romancio",
      Etruscan: "Etrusco", Venetic: "Venetico", Messapic: "Messapico", Oscan: "Osco", Umbrian: "Umbro", Faliscan: "Falisco", "Old Latin": "Latino arcaico", Lepontic: "Leponzio", "Cisalpine Gaulish": "Gallico cisalpino", Elymian: "Elimo", Sicula: "Siculo", Sicana: "Sicano" };
    D.glotto.moderne.concat(D.glotto.antiche).forEach(function (m) { m.nome_it = NI[m.nome] || m.nome; m.nome = m.nome_it + (NI[m.nome] ? "" : ""); });
    size(); drawBase(); buildLayers(); buildOggi();
    if (CFG.extra) { $("#reserved").hidden = false; $("#reserved").innerHTML = '<p class="reserved-flag">VERSIONE RISERVATA – contiene dati AIS, reloaded con licenza non commerciale (CC BY-NC-SA 4.0). Non pubblicare</p>'; }
    $("#loading").remove();
    Promise.all([getJSON(B + "data/comuni.json"), getJSON(B + "data/lingue/aree-comuni.json")]).then(function (cc2) {
      var c = cc2[0], AC = cc2[1], AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh";
      D.comuni = c.map(function (x, i) { var ch = AC.comuni[i]; return { n: x[0], pr: x[1], lat: x[2], lon: x[3], k: norm(x[0]), id: (x[1] + "-" + slug(x[0])).toLowerCase(), area: ch && ch !== "." ? AC.codici[AL.indexOf(ch)] : null }; });
      comboMain = combo($("#combo-main"), { placeholder: "Scrivi il nome del comune", label: "Cerca il tuo comune", onSelect: idcard, onClear: function () { idcard(null); } });
      var st = readHash();
      if (st.c) { var cc = findComune(st.c); if (cc) { comboMain.set(cc); idcard(cc); } }
    });
    var st = readHash(); hashLock = true;
    if (st.s && D.storia) { var si = D.storia.findIndex(function (s) { return s.id === st.s; }); if (si >= 0) S.stage = si; }
    if (st.v) S.layer = st.v;
    if (st.x) { var xx = st.x.split("-"); if (CTX[xx[0]]) S.ctx = xx[0]; if (["dia", "tot", "tut"].indexOf(xx[1]) >= 0) S.msr = xx[1]; }
    var m0 = (location.hash || "").slice(1).split("--")[0];
    setMode(["lingue", "oggi"].indexOf(m0) >= 0 ? m0 : "lingue");
    hashLock = false; writeHash();
  }).catch(function (e) { var l = $("#loading"); if (l) l.textContent = "Non è stato possibile caricare i dati. Riprova più tardi"; if (window.console) console.error(e); });

  var lastW = 0;
  window.addEventListener("resize", function () {
    clearTimeout(window.__rz); window.__rz = setTimeout(function () {
      if (!D.stati) return; var w = $("#mapwrap").getBoundingClientRect().width; if (w === lastW) return; lastW = w;
      size(); drawBase(); if (S.mode === "parole" && S.word) home = viewFor(D.atl[curWord().atlante].locs, curWord().atlante === "alt" ? 6 : 1);
      svg.call(zoom.transform, home); place(); if (S.mode === "oggi") { chartSerie(); chartChange(); chartEta(); }
    }, 150);
  });
})();
