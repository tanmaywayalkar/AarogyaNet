"use strict";
const $ = id => document.getElementById(id);

let D = [], ST = [], seed = 7, wk = 11, sel = 7, ti = 0, tab = "ov", rev = {}, timer = null, gen_n = 0;
let gsc = -1, cf = 0, mode = 0, currentHash = "pending";

/* Utilities */
const fmt = v => Math.round(v).toLocaleString("en-IN");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const name = a => SE[a][0];
const rgb = l => l === 0 ? "13,148,136" : l === 1 ? "245,158,11" : "220,38,38";
const nb = a => NB[a];
const cityShare = (a, ci) => {
  const arr = SH[a][1];
  const tot = arr.reduce((s, c) => s + c[1], 0) || 1;
  return arr[ci][1] / tot;
};
const stateHospitals = a => SH[a][1].flatMap(c => c[2].map(h => [c[0], h]));

/* Seeded synthetic generator */
function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
function gen(s, m) {
  seed = Math.max(1, s | 0);
  D = [];
  const AN = m ? ANOM2 : ANOM;
  for (let a = 0; a < N; a++) {
    const P = SE[a][4];
    const b = [P * 18 * (0.8 + rnd() * 0.4), P * 4.5 * (0.8 + rnd() * 0.4), P * 1.2 * (0.8 + rnd() * 0.4)];
    const r = [];
    for (let i = 0; i < 3; i++) {
      r.push([]);
      for (let w = 0; w < W; w++) {
        let v = b[i] * (1 + (rnd() - 0.5) * 0.16);
        const g = AN[a];
        if (g) v *= 1 + g[0] * Math.max(0, w - g[2] - g[1][i]);
        if (!m && a === 14 && w === 9 && i === 0) v *= 1.75; // single-indicator noise example (GJ W10)
        r[i].push(a === 21 && w === 11 ? null : Math.round(v * 10) / 10);
      }
    }
    D.push(r);
  }
  stats();
  refreshIntegrityHash();
}
function stats() {
  ST = D.map(r => r.map(s => {
    const x = s.slice(0, 8).filter(v => v != null && isFinite(v));
    const m = x.length ? x.reduce((p, c) => p + c, 0) / x.length : 0;
    const sd = x.length ? Math.sqrt(x.reduce((p, c) => p + (c - m) ** 2, 0) / x.length) : 1;
    return { m, sd: Math.max(sd, m * 0.03, 0.05) };
  }));
}
const z = (a, i, w) => { const v = D[a][i][w]; return v == null ? null : (v - ST[a][i].m) / ST[a][i].sd; };
const score = (a, w) => {
  let s = 0, n = 0;
  for (let i = 0; i < 3; i++) {
    const q = z(a, i, w);
    if (q != null) { s += WT[i] * Math.min(Math.max(q, 0), 12); n += WT[i]; }
  }
  return n ? s / n : null;
};
const lvl = s => s == null ? -1 : s >= 5 ? 2 : s >= 2.5 ? 1 : 0;
const last = (a, i, w) => { for (let k = w; k >= 0; k--) if (D[a][i][k] != null) return D[a][i][k]; return 0; };
const flagged = w => [...Array(N).keys()].filter(a => lvl(score(a, w)) >= 1);
const pctVsBase = (a, i) => Math.round((last(a, i, wk) - ST[a][i].m) / Math.max(ST[a][i].m, 0.1) * 100);

function clusters(w) {
  const f = new Set(flagged(w)), seen = new Set();
  let n = 0;
  f.forEach(a => {
    if (seen.has(a)) return;
    const q = [a]; seen.add(a); let sz = 0;
    while (q.length) {
      const x = q.pop(); sz++;
      nb(x).forEach(y => { if (f.has(y) && !seen.has(y)) { seen.add(y); q.push(y); } });
    }
    if (sz > 1) n++;
  });
  return n;
}
function conf(a, w) {
  let n = 0, p = 0;
  for (let i = 0; i < 3; i++) if ((z(a, i, w) || 0) >= 3) n++;
  for (let k = 0; k <= w; k++) if (lvl(score(a, k)) >= 1) p++;
  return n >= 2 && p >= 2 ? "High" : n >= 2 || p >= 2 ? "Medium" : "Low";
}

/* =========================================================
   THEME & DARK MODE
   ========================================================= */
function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  document.querySelectorAll(".theme-dots .dot").forEach(b => b.classList.toggle("on", b.dataset.t === t));
}
function toggleDark() {
  const cur = document.documentElement.getAttribute("data-mode");
  const next = cur === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-mode", next);
  $("modeBtn").textContent = next === "dark" ? "☀ Light" : "🌙 Dark";
}

/* =========================================================
   3D COLUMN MAP
   ========================================================= */
const S3 = { rz: -32, on: 0, moved: 0, d: 0, r: -32 };
function build3D() {
  const g = $("stg"), w = $("s3w");
  let h = '<div class="flr"></div><div class="sweep"></div>';
  for (let a = 0; a < N; a++) {
    h += `<div class="col3" id="c3_${a}" style="--x:${SE[a][2]};--y:${SE[a][3]}" role="button" tabindex="0"><div class="gl"></div><div class="s s1"></div><div class="s s2"></div><div class="s s3"></div><div class="s s4"></div><div class="t"></div><div class="lb"><span></span></div></div>`;
  }
  g.innerHTML = h;
  g.querySelectorAll(".col3").forEach((e, a) => {
    e.onclick = () => { if (!S3.moved) { pick(a); } };
    e.onkeydown = k => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); pick(a); } };
  });
  w.addEventListener("pointerdown", e => { S3.d = e.clientX; S3.r = S3.rz; S3.moved = 0; S3.on = 1; });
  addEventListener("pointermove", e => {
    if (!S3.on) return;
    const dx = e.clientX - S3.d;
    if (Math.abs(dx) > 5) S3.moved = 1;
    if (S3.moved) {
      S3.rz = S3.r + dx * 0.5;
      g.style.setProperty("--rz", S3.rz + "deg");
      w.classList.add("drag");
    }
  });
  addEventListener("pointerup", () => { S3.on = 0; w.classList.remove("drag"); setTimeout(() => { S3.moved = 0; }, 0); });
  addEventListener("resize", size3);
  size3();
}
function size3() {
  const w = $("s3w").clientWidth;
  if (w) $("stg").style.setProperty("--sc", Math.min(1.05, Math.max(0.45, (w - 20) / 480)).toFixed(2));
}
function view3(on) {
  $("s3w").classList.toggle("hide", !on);
  $("hint").classList.toggle("hide", !on);
  $("map").classList.toggle("hide", !!on);
  $("v3").classList.toggle("on", !!on);
  $("v2").classList.toggle("on", !on);
  size3();
}
function upd3() {
  for (let a = 0; a < N; a++) {
    const e = $("c3_" + a);
    if (!e) continue;
    const s = score(a, wk), l = lvl(s);
    e.style.setProperty("--h", (l < 0 ? 6 : 10 + Math.min(s, 12) * 7).toFixed(0) + "px");
    e.style.setProperty("--c", l < 0 ? "128,142,158" : rgb(l));
    e.classList.toggle("sel", a === sel);
    [0, 1, 2].forEach(i => e.classList.toggle("lv" + i, i === l));
    e.setAttribute("aria-label", name(a) + ", " + (["normal","watch","alert"][l] || "no data") + (s == null ? "" : ", score " + s.toFixed(1)));
    e.querySelector(".lb span").innerHTML = `<small>${esc(SE[a][1])}</small><b>${s == null ? "–" : s.toFixed(1)}</b>`;
  }
}

/* =========================================================
   TICKER, PANDEMIC WATCH, RESOURCES
   ========================================================= */
function tick(al) {
  const it = al.length
    ? al.map(a => {
        const s = score(a, wk), l = lvl(s);
        return `<span style="margin-right:42px;color:${l === 2 ? "#ff9aa2" : "#ffd166"}">● ${esc(name(a))} · ${l === 2 ? "ALERT" : "WATCH"} · score ${s.toFixed(1)}</span>`;
      }).join("")
    : `<span style="margin-right:42px;color:#6ee7b7">● Week ${wk + 1}: no states flagged</span>`;
  const pd = pand(wk);
  const pt = pd.lv >= 2 ? `<span style="margin-right:42px;color:#ff8fa3;font-weight:800">⚠ PATTERN WATCH: ${esc(pd.name.toUpperCase())} · ${esc(pd.pat)}</span>` : "";
  const t = pt + it + `<span style="margin-right:42px;opacity:.88">🔒 AES-256-GCM encrypted offline build · All 28 states &amp; 8 UTs · ${TOTAL_CITIES} major cities · Simulated data</span>`;
  $("tkc").innerHTML = t + t;
}

function pand(w) {
  const f = flagged(w);
  const TP = SE.reduce((s, t) => s + t[4], 0);
  const fp = f.reduce((s, a) => s + SE[a][4], 0) / TP;
  const seen = new Set(), comps = [];
  f.forEach(a => {
    if (seen.has(a)) return;
    const q = [a]; seen.add(a); let n = 0;
    while (q.length) {
      const t = q.pop(); n++;
      nb(t).forEach(y => { if (f.includes(y) && !seen.has(y)) { seen.add(y); q.push(y); } });
    }
    comps.push(n);
  });
  const gl = f.map(a => {
    const c = last(a, 1, w), p = last(a, 1, Math.max(w - 1, 0));
    return p > 0 ? c / p - 1 : 0;
  });
  const gf = gl.length ? Math.max(0, gl.reduce((s, t) => s + t, 0) / gl.length) : 0;
  const cc = f.length ? f.filter(a => [0,1,2].filter(i => (z(a, i, w) || 0) >= 3).length >= 2).length / f.length : 0;
  const rg = [...new Set(f.map(a => REG[a]))], nr = rg.length;
  const risk = Math.round(100 * (0.25 * Math.min(1, f.length / 8) + 0.2 * Math.min(1, fp / 0.4) + 0.2 * Math.min(1, gf / 0.25) + 0.2 * Math.min(1, Math.max(0, nr - 1) / 2) + 0.15 * cc));
  const lv = risk < 20 ? 0 : risk < 50 ? 1 : risk < 70 ? 2 : 3;
  const pat = !f.length ? "No spread pattern"
    : f.length === 1 ? "Localised outbreak pattern"
    : (nr <= 2 && f.length <= 5 && fp < 0.3) ? "Regional epidemic pattern"
    : ((f.length >= 6 || fp >= 0.3) && gf >= 0.1 && nr >= 3) ? "Pandemic-potential pattern"
    : "Multi-state spread pattern";
  const crit = [
    ["5 or more states flagged", f.length >= 5],
    ["Spread across 3 or more regions of India", nr >= 3],
    ["25%+ of tracked population in flagged states", fp >= 0.25],
    ["Hospital cases rising 10%+ per week", gf >= 0.1],
    ["Most flagged states show 2+ indicators rising together", f.length > 0 && cc >= 0.6]
  ];
  const act = [
    "Maintain routine weekly surveillance review.",
    "Verify flagged states and strengthen laboratory testing.",
    "Alert state surveillance units; pre-position beds & test kits in major city hospitals.",
    "Escalate to national experts (NCDC, ICMR) for formal risk assessment."
  ][lv];
  const msg = f.length
    ? `${f.length} state${f.length === 1 ? "" : "s"} flagged (${Math.round(fp * 100)}% of tracked population) across ${nr} region${nr === 1 ? "" : "s"} (${rg.map(i => RN[i]).join(", ")}). Hospital cases growing ~${(gf * 100).toFixed(1)}%/week.`
    : "No states are flagged this week.";
  return { f, fp, gf, nc: comps.length, nr, risk, lv, pat, crit, act, msg, name: LN[lv] };
}

function pwHTML() {
  const p = pand(wk);
  return `<div class="mh"><h2>Pandemic early-warning · pattern watch</h2><button class="${mode ? "" : "vio-b"}" onclick="setMode(${mode ? 0 : 1})">${mode ? "← Back to regional demo" : "⚡ Demo: fast national spread"}</button></div>
    <div class="pwg"><div class="pwt"><span class="chip" style="background:${LC[p.lv]}">${esc(LN[p.lv].toUpperCase())}</span> <b>${esc(p.pat)}</b> <span style="color:var(--mut)">· risk ${p.risk}/100</span></div><div class="pwb"><i style="left:${p.risk}%"></i></div></div>
    <div class="pwc2"><ul class="crit">${p.crit.map(c => `<li class="${c[1] ? "y" : "n"}">${c[1] ? "✓" : "✗"} ${esc(c[0])}</li>`).join("")}</ul>
    <div><p style="margin:0 0 6px">${esc(p.msg)}</p><p class="hint" style="margin:0"><b>Suggested step:</b> ${esc(p.act)}</p></div></div>
    <p class="hint">Simulated pattern demo evaluating multi-state spread, growth rate, and S/P/L agreement — not a forecast or official declaration.</p>`;
}

function setMode(m) {
  mode = m;
  gen(7 + gen_n * 13, m);
  rev = {};
  scn.i = 0;
  draw();
}

const RS = [
  ["Ward beds", 1, 0.12, "admitted cases", 1],
  ["ICU & ventilator beds", 1, 0.025, "severe cases", 0],
  ["Doctors & nurses", 1, 0.04, "patient care", 1],
  ["Test kits", 2, 8, "confirmatory lab testing", 2],
  ["Rapid response teams", 0, 0.0025, "field investigation", -1],
  ["Ambulances", 1, 0.006, "patient transfers", 1]
];
const rgr = (a, i) => {
  const c = last(a, i, wk), p = last(a, i, Math.max(wk - 2, 0));
  return c > 0 && p > 0 && c > p ? Math.min(0.5, Math.sqrt(c / p) - 1) : 0.04;
};
const need = (a, r, t, e) => (last(a, r[1], wk) || 0) * r[2] * Math.pow(1 + rgr(a, r[1]) * (1 - e), t);
function resRows(f, hz, e) {
  const rows = [], agg = RS.map(() => ({ n0: 0, n1: 0, by: {} }));
  f.forEach(a => RS.forEach((r, k) => {
    const n0 = need(a, r, 0, 0), n1 = need(a, r, hz, e);
    agg[k].n0 += n0; agg[k].n1 += n1; agg[k].by[a] = n1 - n0;
    const fl = stateHospitals(a);
    const fc = r[4] < 0 ? null : fl[Math.min(r[4], fl.length - 1)];
    rows.push({ a, k, n0, n1, rise: n0 > 0 ? n1 / n0 - 1 : 0, where: fc ? `${fc[1]} (${fc[0]})` : `District surveillance units, ${SH[a][0].split(" (")[0]}` });
  }));
  rows.sort((u, v) => v.rise - u.rise || (v.n1 - v.n0) - (u.n1 - u.n0));
  return { rows, agg };
}
function rsHTML(f, hz, e) {
  if (!f.length) return `<p style="color:var(--mut)">No states are flagged this week. Move the week slider forward or switch to fast national spread demo.</p>`;
  const { rows, agg } = resRows(f, hz, e);
  const ord = agg.map((_, k) => k).sort((u, v) => (agg[v].n0 > 0 ? agg[v].n1 / agg[v].n0 : 0) - (agg[u].n0 > 0 ? agg[u].n1 / agg[u].n0 : 0));
  const palette = ["#f97316","#dc2626","#2563eb","#10b981","#7c3aed","#0d9488"];
  const top = ord.map(k => {
    const g = agg[k], ri = g.n0 > 0 ? g.n1 / g.n0 - 1 : 0;
    const st = Object.keys(g.by).sort((u, v) => g.by[v] - g.by[u])[0];
    const cl = palette[k];
    return `<div class="rb2" style="--c:${cl}"><span><b>${esc(RS[k][0])}</b></span><em><i class="f"></i><i style="width:${g.n1 > 0 ? Math.round(g.n0 / g.n1 * 100) : 100}%;background:${cl}"></i></em><b style="color:var(--bad)">+${Math.round(ri * 100)}%</b><small>${fmt(g.n0)} now → ${fmt(g.n1)} in ${hz} weeks · biggest rise in ${esc(name(+st))}</small></div>`;
  }).join("");
  const tr = rows.slice(0, 12).map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(RS[r.k][0])}</b></td><td>${esc(name(r.a))}</td><td>${esc(r.where)}</td><td>${esc(RS[r.k][3])}</td><td>${fmt(r.n0)} → ${fmt(r.n1)}</td><td>+${Math.round(r.rise * 100)}%</td></tr>`).join("");
  return `<p style="margin:0 0 8px;color:var(--mut);font-size:13px">Projected weekly resource needs over ${hz} weeks across major city hubs (with response effect applied).</p>${top}<h2 style="margin-top:16px">Priority allocation · fastest-rising needs</h2><div class="tw"><table class="rt"><tr><th>#</th><th>Resource</th><th>State</th><th>Primary hub (hospital, city)</th><th>Purpose</th><th>Weekly need</th><th>Rise</th></tr>${tr}</table></div><p class="hint">Planning ratios are illustrative only; replace with official state/MoHFW norms before operational deployment.</p>`;
}

/* =========================================================
   CHARTS (GRADIENT AREA + MULTI-SERIES)
   ========================================================= */
function gs(v) { gsc = v; draw(); }
function allg() {
  const w = 640, h = 240, pl = 44, pr = 46, pt = 14, pb = 28;
  const X = k => pl + k * (w - pl - pr) / (W - 1);
  const ks = [...Array(wk + 1).keys()];
  const sc = gsc < 0 ? [...Array(N).keys()] : [gsc];
  const idx = i => ks.map(k => {
    let n = 0, d = 0;
    sc.forEach(a => { const v = D[a][i][k]; if (v != null) { n += v; d += ST[a][i].m; } });
    return d ? n / d * 100 : null;
  });
  const S = ks.map(k => gsc < 0 ? flagged(k).length : (score(gsc, k) || 0));
  const L = [idx(0), idx(1), idx(2)];
  const all = [].concat(...L).filter(v => v != null);
  const ymx = Math.max(130, ...all) * 1.05;
  const ymn = Math.min(80, ...all) * 0.95;
  const smx = Math.max(gsc < 0 ? 4 : 6, ...S) * 1.1;
  const Y = v => pt + (1 - (v - ymn) / (ymx - ymn)) * (h - pt - pb);
  const Y2 = v => pt + (1 - v / smx) * (h - pt - pb);
  const path = (a, f) => {
    let d = "", pen = 0;
    a.forEach((v, k) => { if (v == null) { pen = 0; return; } d += (pen ? "L" : "M") + X(k).toFixed(1) + " " + f(v).toFixed(1); pen = 1; });
    return d;
  };
  const area = (a, f) => {
    const pts = [];
    a.forEach((v, k) => { if (v != null) pts.push([X(k), f(v)]); });
    if (pts.length < 2) return "";
    return `M${pts[0][0].toFixed(1)} ${(h - pb).toFixed(1)} ` + pts.map(p => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + ` L${pts[pts.length - 1][0].toFixed(1)} ${(h - pb).toFixed(1)} Z`;
  };
  const mu = 'style="fill:var(--mut)"';
  let g = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Trend of S, P, L indices and ${gsc < 0 ? "states flagged" : "alert score"}">`;
  g += `<defs>${COL.map((c, i) => `<linearGradient id="ag${i}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${c}" stop-opacity=".28"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join("")}</defs>`;
  for (let t = 0; t <= 4; t++) {
    const v = ymn + (ymx - ymn) * t / 4;
    g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--line)"/>
      <text x="${pl - 5}" y="${Y(v) + 3}" font-size="9.5" text-anchor="end" ${mu}>${Math.round(v)}</text>
      <text x="${w - pr + 5}" y="${Y2(smx * t / 4) + 3}" font-size="9.5" ${mu}>${(smx * t / 4).toFixed(smx > 8 ? 0 : 1)}</text>`;
  }
  g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(100)}" y2="${Y(100)}" stroke="#64748b" stroke-dasharray="4 3"/>
    <text x="${pl + 4}" y="${Y(100) - 4}" font-size="9" ${mu}>baseline = 100</text>`;
  for (let k = 0; k < W; k++) g += `<text x="${X(k)}" y="${h - 10}" font-size="9.5" text-anchor="middle" ${mu}>W${k + 1}</text>`;
  g += `<line x1="${X(wk)}" x2="${X(wk)}" y1="${pt}" y2="${h - pb}" style="stroke:var(--ink)" stroke-dasharray="2 3" opacity=".45"/>`;
  L.forEach((a, i) => {
    const ar = area(a, Y);
    if (ar) g += `<path d="${ar}" fill="url(#ag${i})"/>`;
    g += `<path d="${path(a, Y)}" fill="none" stroke="${COL[i]}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    const v = a[wk];
    if (v != null) g += `<circle cx="${X(wk)}" cy="${Y(v)}" r="4.2" fill="${COL[i]}" stroke="#fff" stroke-width="1.5"/>`;
  });
  g += `<path d="${path(S, Y2)}" fill="none" stroke="#7c3aed" stroke-width="2.4" stroke-dasharray="6 3"/>`;
  g += `<circle cx="${X(wk)}" cy="${Y2(S[wk])}" r="4.2" fill="#7c3aed" stroke="#fff" stroke-width="1.5"/></svg>`;
  return g + `<div class="lg">
    <span><i style="background:${COL[0]}"></i>${IND[0]}</span>
    <span><i style="background:${COL[1]}"></i>${IND[1]}</span>
    <span><i style="background:${COL[2]}"></i>${IND[2]}</span>
    <span><i style="background:#7c3aed"></i>${gsc < 0 ? "States flagged (right axis)" : "Alert score (right axis)"}</span>
  </div><p class="hint" style="margin:4px 0 0">Left axis: percent of W1–W8 baseline (100 = normal). Select any state to inspect its exact trajectory.</p>`;
}

function chart(a, i) {
  const v = D[a][i], { m, sd } = ST[a][i], w = 260, h = 96, p = 6;
  const all = v.filter(x => x != null);
  const mx = Math.max(...all, m + 2 * sd) * 1.06;
  const mn = Math.min(...all, m - 2 * sd) * 0.94;
  const X = k => p + k * (w - 2 * p) / (W - 1);
  const Y = x => h - p - (x - mn) / Math.max(mx - mn, 0.01) * (h - 2 * p);
  let d = "", pen = 0;
  for (let k = 0; k <= wk; k++) {
    if (v[k] == null) { pen = 0; continue; }
    d += (pen ? "L" : "M") + X(k).toFixed(1) + " " + Y(v[k]).toFixed(1);
    pen = 1;
  }
  const c = COL[i], cv = v[wk];
  return `<div style="background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px">
    <div style="font-size:12px;font-weight:800;margin-bottom:4px;color:${c}">${esc(IND[i])}</div>
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(IND[i])} trend">
      <rect x="${p}" y="${Y(m + 2 * sd)}" width="${w - 2 * p}" height="${Math.max(0, Y(m - 2 * sd) - Y(m + 2 * sd))}" fill="${c}" opacity=".14" rx="3"/>
      <line x1="${p}" x2="${w - p}" y1="${Y(m)}" y2="${Y(m)}" stroke="${c}" stroke-dasharray="3 3" opacity=".65"/>
      <path d="${d}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>
      ${cv != null ? `<circle cx="${X(wk)}" cy="${Y(cv)}" r="4.5" fill="${c}" stroke="#fff" stroke-width="1.5"/>` : ""}
    </svg>
    <div style="font-size:11px;color:var(--mut)">Shaded band = W1–W8 normal range</div>
  </div>`;
}

/* =========================================================
   STATE PROFILE + MAJOR CITIES (PATIENTS & REPORTS VIEW)
   ========================================================= */
function city(i) { cf = i; draw(); }
function spHTML() {
  const a = sel, cap = SH[a][0], cities = SH[a][1];
  const ci = Math.min(cf, cities.length - 1);
  const totPop = cities.reduce((s, c) => s + c[1], 0) || 1;
  const stHosp = last(a, 1, wk) || 0;
  const stSym = last(a, 0, wk) || 0;
  const stLab = last(a, 2, wk) || 0;
  const cur = cities[ci];
  const sh = cur[1] / totPop;
  const Pn = stHosp * sh, Sn = stSym * sh, Ln = stLab * sh, Tot = Sn + Pn + Ln;
  const maxP = Math.max(...cities.map(c => stHosp * (c[1] / totPop)), 1);
  const bars = cities.map((c, i) => {
    const cSh = c[1] / totPop;
    const cP = stHosp * cSh, cS = stSym * cSh, cL = stLab * cSh;
    const barW = (cP / maxP * 100);
    return `<div class="city-bar" style="cursor:pointer;${i === ci ? "font-weight:800" : ""}" onclick="city(${i})">
      <span>${esc(c[0])}</span>
      <em><i style="width:${barW.toFixed(1)}%"></i></em>
      <span style="text-align:right;color:var(--mut)">${fmt(cP)} pts · ${fmt(cS + cP + cL)} rpt</span>
    </div>`;
  }).join("");
  return `<h2>State / UT profile &amp; major cities · ${esc(name(a))} (${esc(SE[a][1])}) · ${cities.length} cities</h2>
    <dl>
      <dt>Capital</dt><dd>${esc(cap)}</dd>
      <dt>State weekly total</dt><dd><b>~${fmt(stHosp)} patients (P)</b> · ~${fmt(stSym)} symptom reports (S) · ~${fmt(stLab)} lab reports (L)</dd>
      <dt>Major cities</dt><dd class="chips">${cities.map((t, i) => { const cP = stHosp * (t[1] / totPop); return `<button class="${i === ci ? "on" : ""}" onclick="city(${i})">${esc(t[0])} · ~${fmt(cP)} pts</button>`; }).join("")}</dd>
      <dt>Major public hospitals</dt><dd>${stateHospitals(a).map(([ct, hp]) => `${esc(hp)} (${esc(ct)})`).join(" · ")}</dd>
    </dl>
    <div class="cityp">
      <b>${esc(cur[0])}</b> (${esc(name(a))}) — Week ${wk + 1} simulated patients &amp; reports (<b>~${fmt(Tot)} total reports</b>):<br>
      Symptom reports (S): <b>~${fmt(Sn)}</b> · Patients / hospital cases (P): <b>~${fmt(Pn)}</b> · Lab reports (L): <b>~${fmt(Ln)}</b><br>
      <span style="color:var(--mut)">Public centres here: ${cur[2].map(h => `${esc(h)} (~${fmt(Pn / cur[2].length)} patients/wk)`).join(" · ")}</span>
    </div>
    <h2 style="margin-top:14px">Simulated patients &amp; total reports by city (tap a bar)</h2>
    ${bars}
    <p class="hint">All weekly patient and report counts are simulated splits of the state/UT total. No real patient data is stored.</p>`;
}

function renderCityDir() {
  const box = $("cityDir");
  if (!box) return;
  const q = ($("citySearch") ? $("citySearch").value : "").trim().toLowerCase();
  const rows = ALL_CITIES.filter(c =>
    !q ||
    c.city.toLowerCase().includes(q) ||
    c.state.toLowerCase().includes(q) ||
    c.code.toLowerCase() === q ||
    c.hosps.some(h => h.toLowerCase().includes(q))
  );
  const shown = rows.slice(0, 80);
  box.innerHTML = `<div style="font-size:12px;color:var(--mut);margin-bottom:6px">Showing ${shown.length} of ${rows.length} matching cities (${TOTAL_CITIES} total across all 28 states &amp; 8 UTs) — Week ${wk + 1} simulated reports.</div>
    <div class="tw"><table class="ct">
      <tr><th>City / Urban hub</th><th>State / UT</th><th>Symptom (S)</th><th>Patients (P)</th><th>Lab (L)</th><th>Public Hospital(s)</th></tr>
      ${shown.map(c => {
        const sWk = (last(c.a, 0, wk) || 0) * c.share;
        const pWk = (last(c.a, 1, wk) || 0) * c.share;
        const lWk = (last(c.a, 2, wk) || 0) * c.share;
        return `<tr style="cursor:pointer" onclick="pick(${c.a});city(${c.ci});window.scrollTo({top:0,behavior:'smooth'})">
          <td><b>${esc(c.city)}</b></td>
          <td>${esc(c.state)} (${esc(c.code)})</td>
          <td>~${fmt(sWk)}</td>
          <td><b>~${fmt(pWk)}</b></td>
          <td>~${fmt(lWk)}</td>
          <td>${esc(c.hosps.join(", "))}</td>
        </tr>`;
      }).join("")}
    </table></div>`;
}

/* =========================================================
   CSV LOADER (HARDENED + PII BLOCKING)
   ========================================================= */
function parseCsvRow(line) {
  const out = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === "," && !inQ) {
      out.push(cur.trim()); cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
function msg(t, ok) {
  $("msg").textContent = t;
  $("msg").className = "status-msg " + (ok ? "ok" : "er");
}
function fillCur() {
  $("csv").value = serializeCSV();
  msg("Current data copied into the editor. Edit safely and press Load & Scan CSV.", 1);
}
function loadText(t) {
  const cleaned = String(t || "").replace(/^\uFEFF/, "");
  const L = cleaned.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (L.length < 2) return msg("Nothing to load. Include a header row and at least one data row.");
  if (L.length > 5000) return msg("Too many rows. Maximum allowed is 5,000 rows.");
  // PII / developer-secret guard
  if (SENSITIVE_HDR.test(L[0])) return msg("Blocked by PII Guard: header contains personal/sensitive field names. Remove PII before loading.");
  const leaks = scanTextForLeaks(cleaned);
  if (leaks.length) return msg("Blocked by PII Guard: detected " + leaks.map(x => `${x.label} (${x.count})`).join(", ") + ". Redact personal/developer data first.");
  const h = parseCsvRow(L[0]).map(s => s.toLowerCase());
  if (h.length < 5 || !["state","week","symptom","hospital","lab"].every((k, i) => h[i].startsWith(k))) {
    return msg("Header must start with: state,week,symptom,hospital,lab");
  }
  const E = [], nd = Array.from({ length: N }, () => [0,1,2].map(() => Array(W).fill(null))), seen = new Set();
  L.slice(1).forEach((ln, r) => {
    const c = parseCsvRow(ln), n = r + 2;
    const s = SE.findIndex(q => q[1] === c[0].toUpperCase()) + 1;
    const w = Number(c[1]);
    if (c.length < 5) return E.push(`Row ${n}: needs 5 columns.`);
    if (s < 1) return E.push(`Row ${n}: unknown state code '${c[0]}'.`);
    if (!Number.isInteger(w) || w < 1 || w > W) return E.push(`Row ${n}: week must be 1–12.`);
    if (seen.has(s + "-" + w)) return E.push(`Row ${n}: duplicate ${c[0].toUpperCase()} week ${w}.`);
    seen.add(s + "-" + w);
    for (let i = 0; i < 3; i++) {
      const cell = c[2 + i];
      if (cell === "") continue;
      const v = Number(cell);
      if (!isFinite(v) || v < 0) return E.push(`Row ${n}: ${IND[i]} must be ≥ 0.`);
      nd[s - 1][i][w - 1] = v;
    }
  });
  if (!E.length) {
    for (let a = 0; a < N && E.length < 5; a++) {
      for (let i = 0; i < 3; i++) {
        for (let k = 0; k < 8; k++) {
          if (nd[a][i][k] == null && E.length < 5) E.push(`Missing baseline: ${name(a)}, ${IND[i]}, W${k + 1}.`);
        }
      }
    }
  }
  if (E.length) return msg(E.slice(0, 4).join(" ") + (E.length > 4 ? " (more errors)" : ""));
  D = nd; stats(); rev = {}; scn.i = 0;
  refreshIntegrityHash();
  msg(`Verified & loaded ${seen.size} clean rows (0 PII leaks detected).`, 1);
  draw();
}

/* =========================================================
   100% OFFLINE SMART ASSISTANT (ZERO DATA LEAKAGE)
   ========================================================= */
function localAns(q) {
  const l = q.toLowerCase();
  const f = flagged(wk).sort((u, v) => score(v, wk) - score(u, wk));
  const pd = pand(wk);
  const e = +$("e").value / 100;
  if (/encrypt|privacy|security|aes|pii|safe|hash|protect|developer/.test(l)) {
    return "AarogyaNet protects user & developer data with:\n• 100% offline processing (CSP connect-src 'none')\n• Real AES-256-GCM + PBKDF2 (150k iterations) encryption (.hsenc)\n• SHA-256 dataset integrity fingerprint\n• Automatic PII & API-key leak scanner\nOpen tab 6 (Privacy & Security) to encrypt or scan.";
  }
  // Check exact city match first
  const cm = ALL_CITIES.find(c => l.includes(c.city.toLowerCase().split(" /")[0]));
  if (cm) {
    const sWk = (last(cm.a, 0, wk) || 0) * cm.share;
    const pWk = (last(cm.a, 1, wk) || 0) * cm.share;
    const lWk = (last(cm.a, 2, wk) || 0) * cm.share;
    return `${cm.city} (${cm.state}) — Week ${wk + 1} simulated reports (~${fmt(sWk + pWk + lWk)} total):\n• Symptom reports (S): ~${fmt(sWk)}\n• Patients / hospital cases (P): ~${fmt(pWk)}\n• Lab reports (L): ~${fmt(lWk)}\nHospitals: ${cm.hosps.join(", ")}.`;
  }
  // State match (full name case-insensitive OR exact uppercase 2-letter code)
  let si = SE.findIndex(s => l.includes(s[0].toLowerCase()) || new RegExp("\\b" + s[1] + "\\b").test(q));
  if (si >= 0 || /selected state|this state/.test(l)) {
    if (si < 0) si = sel;
    const s = score(si, wk), cs = SH[si][1].map(t => t[0]);
    return `${name(si)} (${SE[si][1]}): capital ${SH[si][0]}.\nStatus W${wk + 1}: ${s == null ? "no data" : (lvl(s) === 2 ? "ALERT" : lvl(s) === 1 ? "WATCH" : "normal") + " (score " + s.toFixed(1) + ")"}.\n${cs.length} major cities: ${cs.slice(0, 8).join(", ")}${cs.length > 8 ? ` + ${cs.length - 8} more` : ""}.\n(Simulated data.)`;
  }
  if (/pandemic|spread|risk|national/.test(l)) {
    return `Pandemic watch: ${pd.name} (risk ${pd.risk}/100) — ${pd.pat}. ${pd.msg}\nSuggested step: ${pd.act} (Simulated pattern demo.)`;
  }
  if (/resource|need|demand|bed|kit|icu|ambulance|staff|doctor/.test(l)) {
    if (!f.length) return "No states are flagged this week, so no extra resources are projected.";
    const { rows } = resRows(f, 4, e);
    return "Top 4-week resource surges:\n" + rows.slice(0, 5).map(r => `• ${RS[r.k][0]}: ${name(r.a)} (${r.where}) +${Math.round(r.rise * 100)}%`).join("\n");
  }
  if (/state|alert|attention|flag|where|which/.test(l)) {
    return f.length
      ? `States flagged in W${wk + 1}:\n` + f.map(t => `• ${name(t)}: ${lvl(score(t, wk)) === 2 ? "ALERT" : "WATCH"} (score ${score(t, wk).toFixed(1)})`).join("\n")
      : `No states flagged in W${wk + 1}. Try advancing the week slider or fast-spread demo.`;
  }
  if (/city|cities|population|how many/.test(l)) {
    return `This prototype tracks ${TOTAL_CITIES} major cities across all 28 Indian states & 8 UTs (36 total). Ask me about any city (e.g. "Kanpur", "Panaji", "Shillong", "Imphal", "Surat") or browse Tab 3.`;
  }
  return "I run 100% offline with zero data leaving your browser. Ask about: flagged states, any Indian city/state (e.g. Kanpur, Pune, Surat), resource demand, pandemic risk, or encryption & privacy.";
}
function aiOpen() {
  const p = $("aip"), o = p.classList.contains("hide");
  p.classList.toggle("hide", !o);
  $("aib").setAttribute("aria-expanded", String(o));
  if (o) {
    if (!$("aim").children.length) {
      aiMsg("a", `Namaste! I’m your 100% offline AarogyaNet Assistant. Ask about alerts, any of the ${TOTAL_CITIES} major Indian cities, hospitals, pandemic risk, or AES-256 encryption.`);
      $("aic").innerHTML = ["Which states need attention?","Tell me about Kanpur","Resource demand?","How is data encrypted?"].map(t => `<button onclick="aiSend(this.textContent)">${esc(t)}</button>`).join("");
    }
    $("aiq").focus();
  }
}
function aiMsg(r, t) {
  const d = document.createElement("div");
  d.className = "mb " + r;
  d.textContent = t;
  $("aim").appendChild(d);
  $("aim").scrollTop = 1e9;
  return d;
}
function aiSend(t) {
  const inp = $("aiq");
  const q = (typeof t === "string" ? t : inp.value).trim();
  if (!q) return;
  inp.value = "";
  aiMsg("u", q);
  aiMsg("a", localAns(q));
}

/* =========================================================
   MAIN RENDER LOOP & NAVIGATION
   ========================================================= */
function setWk(w) { wk = w; $("wk").value = w + 1; draw(); }
function play() {
  if (timer) { clearInterval(timer); timer = null; $("pl").textContent = "▶ Replay weeks"; return; }
  $("pl").textContent = "❚❚ Pause";
  setWk(0);
  timer = setInterval(() => {
    if (wk >= W - 1) { clearInterval(timer); timer = null; $("pl").textContent = "▶ Replay weeks"; return; }
    setWk(wk + 1);
  }, 850);
}
function regen() { gen_n++; gen(7 + gen_n * 13, mode); rev = {}; scn.i = 0; draw(); }
function pick(a) { sel = a; gsc = a; cf = 0; draw(); }
function go(t) {
  tab = t;
  ["dat","ov","inv","scn","src","sec"].forEach(k => $(k).classList.toggle("hide", k !== t));
  if (t === "ov") size3();
  if (t === "sec") { renderSecAudit(); refreshIntegrityHash(); }
  draw();
}

function draw() {
  $("cityTotalHdr").textContent = TOTAL_CITIES;
  $("wl").textContent = "Week " + (wk + 1);
  $("tabs").innerHTML = [
    ["dat","1 · Data input"],
    ["ov","2 · Signals & map"],
    ["inv","3 · Investigation & cities"],
    ["scn","4 · Response planning"],
    ["src","5 · Indian sources"],
    ["sec","6 · Privacy & Security"]
  ].map(([k, t]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" onclick="go('${k}')">${esc(t)}</button>`).join("");

  const fl = flagged(wk);
  let sig = 0;
  for (let a = 0; a < N; a++) for (let i = 0; i < 3; i++) if ((z(a, i, wk) || 0) >= 3) sig++;
  $("kpi").innerHTML =
    `<div class="card kpi k1"><b>${sig}</b><span>Active signals (≥ 3 SD above baseline)</span></div>` +
    `<div class="card kpi k2"><b>${clusters(wk)}</b><span>Neighbouring clusters to review</span></div>` +
    `<div class="card kpi k3"><b>${fl.length} / ${N}</b><span>States &amp; UTs flagged this week</span></div>` +
    `<div class="card kpi k4"><b>${TOTAL_CITIES}</b><span>Major Indian cities tracked</span></div>`;

  $("map").innerHTML = [...Array(N).keys()].map(a => {
    const s = score(a, wk), l = lvl(s);
    const bg = l >= 0 ? `background:rgba(${rgb(l)},${(0.16 + Math.min(s, 8) / 8 * 0.56).toFixed(2)})` : "";
    return `<button class="tile lv${l} ${a === sel ? "sel" : ""} ${l < 0 ? "gap" : ""}" style="grid-column:${SE[a][2] + 1};grid-row:${SE[a][3] + 1};${bg}" onclick="pick(${a})" aria-label="${esc(name(a))}, ${["normal","watch","alert"][l] || "no data"}"><small>${esc(SE[a][1])}</small><b>${s == null ? "–" : s.toFixed(1)}</b></button>`;
  }).join("");

  const al = fl.slice().sort((x, y) => score(y, wk) - score(x, wk));
  upd3();
  tick(al);

  $("al").innerHTML = al.length
    ? al.map(a => {
        let bi = 0;
        for (let i = 1; i < 3; i++) if ((z(a, i, wk) || 0) > (z(a, bi, wk) || 0)) bi = i;
        const pct = pctVsBase(a, bi), l = lvl(score(a, wk));
        return `<button class="al lv${l}" onclick="pick(${a});go('inv')"><span><b>${esc(name(a))}</b> <small style="color:var(--mut)">(${SH[a][1].length} cities)</small><br><small style="color:var(--mut)">${esc(IND[bi])} ${pct >= 0 ? "+" : ""}${pct}% vs normal${rev[a] ? " · " + (rev[a] === "v" ? "verification requested" : "dismissed") : ""}</small></span><span class="chip c${l}">${l === 2 ? "ALERT" : "WATCH"}</span></button>`;
      }).join("")
    : `<p style="color:var(--mut)">No states flagged in Week ${wk + 1}. Advance the slider or try the fast national spread demo.</p>`;

  $("ss").innerHTML = [...Array(N).keys()].map(a => `<option value="${a}" ${a === sel ? "selected" : ""}>${esc(name(a))} (${SH[a][1].length} cities)</option>`).join("");
  const s = score(sel, wk), l = lvl(s);
  $("it").textContent = `${name(sel)} · ${l < 0 ? "no data this week" : l === 2 ? "ALERT" : l === 1 ? "WATCH" : "Normal"}`;
  $("ch").innerHTML = [0, 1, 2].map(i => chart(sel, i)).join("");
  $("bars").innerHTML = [0, 1, 2].map(i => {
    const q = z(sel, i, wk);
    const wPct = q == null ? 0 : Math.min(Math.max(q, 0), 12) / 12 * 100;
    return `<div><span>${esc(IND[i])}</span><em><i style="width:${wPct}%;background:${COL[i]}"></i></em><b>${q == null ? "n/a" : q.toFixed(1) + " SD"}</b></div>`;
  }).join("");

  let st = 0;
  for (let k = wk; k >= 0; k--) { if (lvl(score(sel, k)) >= 1) st = k; else break; }
  const gap = D[sel].some(r => r[wk] == null);
  const nbf = nb(sel).filter(x => lvl(score(x, wk)) >= 1).map(name);
  $("dt").innerHTML = `
    <dt>Indicator change</dt><dd>${[0, 1, 2].map(i => { const p = pctVsBase(sel, i); return `${esc(IND[i].split(" ")[0])} ${p >= 0 ? "+" : ""}${p}%`; }).join(" · ")}</dd>
    <dt>Location</dt><dd>${esc(name(sel))}${nbf.length ? "; flagged neighbours: " + esc(nbf.join(", ")) : ""}</dd>
    <dt>Active window</dt><dd>${l >= 1 ? `Week ${st + 1} to Week ${wk + 1}` : "No active signal"}</dd>
    <dt>Baseline</dt><dd>Mean &amp; SD of Weeks 1–8</dd>
    <dt>Confidence</dt><dd>${l >= 1 ? conf(sel, wk) : "–"}${gap ? " · missing data this week" : ""}${l >= 1 && conf(sel, wk) === "Low" ? " · single-indicator or single-week spike" : ""}</dd>`;
  $("rv").innerHTML = `<button class="p" onclick="rev[sel]='v';draw()">Request field verification</button> <button onclick="rev[sel]='d';draw()">Dismiss as noise</button><p style="color:var(--mut);margin:8px 0 0;font-size:12.5px">${rev[sel] ? "Status: " + (rev[sel] === "v" ? "Verification requested" : "Dismissed as noise") : "Human-in-the-loop: an officer always decides."}</p>`;

  $("tix").innerHTML = IND.map((n, i) => `<option value="${i}" ${i === ti ? "selected" : ""}>${esc(n)}</option>`).join("");
  let miss = 0; D.forEach(r => r.forEach(arr => arr.forEach(v => { if (v == null) miss++; })));
  $("dq").textContent = miss ? `${miss} missing value(s) flagged` : "No missing values";
  $("tbl").innerHTML = "<table><tr><th>State</th>" + [...Array(W).keys()].map(k => `<th ${k === wk ? 'style="color:var(--ink)"' : ""}>W${k + 1}</th>`).join("") + "</tr>" +
    [...Array(N).keys()].map(a => `<tr><td>${esc(name(a))}</td>` + D[a][ti].map((v, k) => {
      const q = z(a, ti, k);
      const alOp = q != null && q > 0 && k > 7 ? Math.min(q, 8) / 8 * 0.56 : 0;
      return `<td style="${alOp ? `background:rgba(220,38,38,${alOp.toFixed(2)});` : ""}${k > wk ? "opacity:.38" : ""}">${v == null ? "–" : v}</td>`;
    }).join("") + "</tr>").join("") + "</table>";

  const ph = pwHTML();
  $("pw").innerHTML = ph;
  $("pw2").innerHTML = ph;
  $("ag").innerHTML = allg();
  $("gsc").innerHTML = `<option value="-1" ${gsc < 0 ? "selected" : ""}>India total (${N} states &amp; UTs)</option>` + [...Array(N).keys()].map(a => `<option value="${a}" ${a === gsc ? "selected" : ""}>${esc(name(a))}</option>`).join("");
  $("sp").innerHTML = spHTML();
  renderCityDir();
  scn();
}

function scn() {
  const f = flagged(wk);
  let H = 0, H2 = 0;
  f.forEach(a => { H += last(a, 1, wk) || 0; H2 += last(a, 1, Math.max(wk - 2, 0)) || 0; });
  const g0 = H2 > 0 && H > H2 ? Math.min(0.5, Math.sqrt(H / H2) - 1) : 0.1;
  if (!scn.i && H > 0) {
    scn.i = 1;
    $("g").value = Math.round(g0 * 100);
    const mx = Math.max(100, Math.ceil(H * 4 / 100) * 100);
    $("c").max = mx;
    $("c").step = Math.max(1, Math.round(mx / 200));
    $("c").value = Math.round(H * 1.5);
  }
  const g = $("g").value / 100, e = $("e").value / 100, cap = +$("c").value;
  $("gv").textContent = Math.round(g * 100) + "%";
  $("ev").textContent = Math.round(e * 100) + "%";
  $("cv").textContent = fmt(cap);
  $("sc0").textContent = f.length
    ? `Flagged states: ${f.map(name).join(", ")}. Hospital cases (P) now: ~${fmt(H)}/week. Adjust sliders to test scenarios.`
    : "No states flagged this week. Move the week slider forward or switch to fast national spread demo.";
  const t = [0,1,2,3,4,5,6];
  const a = t.map(k => H * Math.pow(1 + g, k));
  const b = t.map(k => H * Math.pow(1 + g * (1 - e), k));
  const mx = Math.max(...a, cap, 1) * 1.1;
  const w = 360, h = 180, p = 26;
  const X = k => p + k * (w - 2 * p) / 6;
  const Y = v => h - p - v / mx * (h - 2 * p);
  const pa = arr => arr.map((v, k) => (k ? "L" : "M") + X(k).toFixed(1) + " " + Y(v).toFixed(1)).join("");
  const ex = a.findIndex(v => v > cap), ex2 = b.findIndex(v => v > cap);
  $("so").innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Projected hospital cases">
    <line x1="${p}" x2="${w - p}" y1="${Y(cap)}" y2="${Y(cap)}" style="stroke:var(--mut)" stroke-dasharray="4 4"/>
    <text x="${p + 3}" y="${Y(cap) - 4}" font-size="9.5" style="fill:var(--mut)">capacity (${fmt(cap)})</text>
    <path d="${pa(a)}" fill="none" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/>
    <path d="${pa(b)}" fill="none" stroke="#0d9488" stroke-width="2.8" stroke-linecap="round"/>
    ${t.map(k => `<text x="${X(k)}" y="${h - 7}" font-size="9.5" text-anchor="middle" style="fill:var(--mut)">${k ? "+" + k + "w" : "now"}</text>`).join("")}
  </svg>
  <div class="legend"><span><i style="background:#dc2626"></i>No action</span><span><i style="background:#0d9488"></i>With response</span></div>
  <p style="margin:10px 0 0">${f.length ? `No action: <b>${ex < 0 ? "stays within capacity" : "passes capacity ~week +" + ex}</b>. With response: <b>${ex2 < 0 ? "stays within capacity" : "passes capacity ~week +" + ex2}</b>. Week +6: ~${fmt(a[6])} vs ~${fmt(b[6])} cases/week.` : ""}</p>
  <p class="hint">Simple exponential what-if estimate on simulated data, not an epidemiological forecast.</p>`;
  $("rs").innerHTML = rsHTML(f, +$("hz").value, e);
}

/* File inputs & Keyboard bindings */
$("cf").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 2 * 1024 * 1024) { msg("File too large (max 2 MB)."); e.target.value = ""; return; }
  const r = new FileReader();
  r.onload = () => { $("csv").value = r.result; loadText(r.result); };
  r.onerror = () => msg("Could not read CSV file.");
  r.readAsText(f);
  e.target.value = "";
});
$("ef").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 4 * 1024 * 1024) { $("decMsg").className = "status-msg er"; $("decMsg").textContent = "Encrypted file too large (max 4 MB)."; e.target.value = ""; return; }
  const r = new FileReader();
  r.onload = () => { $("decIn").value = r.result; $("decMsg").className = "status-msg ok"; $("decMsg").textContent = "Encrypted file loaded. Enter passphrase and click Decrypt & Load."; };
  r.onerror = () => { $("decMsg").className = "status-msg er"; $("decMsg").textContent = "Could not read encrypted file."; };
  r.readAsText(f);
  e.target.value = "";
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && document.activeElement === $("aiq")) aiSend(); });

/* Initialize */
gen(7, 0);
build3D();
renderSecAudit();
go("ov");
