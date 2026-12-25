"use strict";
const $ = id => document.getElementById(id);

/* =========================================================
   RUNTIME STATE & AUDIT TRAIL
   ========================================================= */
let D = [], ST = [], seed = 7, wk = 11, sel = 7, ti = 0, tab = "ov", rev = {}, timer = null, gen_n = 0;
let gsc = -1, cf = 0, mode = 0, currentHash = "pending";
let datSub = "hosp", invSub = "ev", activeRole = "Authority Demo", activeOfficer = "NCDC-DEMO-01";
const auditLog = [];

const fmt = v => Math.round(v).toLocaleString("en-IN");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const name = a => SE[a][0];
const rgb = l => l === 0 ? "14,124,134" : l === 1 ? "217,127,43" : "184,66,57";
const nb = a => NB[a];
const cityShare = (a, ci) => { const arr = SH[a][1]; const tot = arr.reduce((s, c) => s + c[1], 0) || 1; return arr[ci][1] / tot; };
const stateHospitals = a => SH[a][1].flatMap(c => c[2].map(h => [c[0], h]));

function logAudit(action) {
  const ts = new Date().toLocaleTimeString("en-IN", { hour12: false });
  auditLog.unshift(`[${ts}] (${activeOfficer}) ${action}`);
  if (auditLog.length > 40) auditLog.length = 40;
  const ul = $("auditLogList");
  if (ul) ul.innerHTML = auditLog.map(x => `<li>${esc(x)}</li>`).join("");
}

/* =========================================================
   AUTHORITY ACCESS GATE & DISCREET SECURITY DRAWER
   ========================================================= */
function enterAuthorizedSession() {
  const role = $("gateRole").value || "MoHFW / NCDC National Authority";
  const idVal = ($("gateId").value || "NCDC-DEMO-01").trim().slice(0, 32);
  if (!idVal) { $("gateId").focus(); return; }
  activeRole = role;
  activeOfficer = idVal;
  $("roleBadge").textContent = role.split(" ")[0] + " · " + idVal;
  $("authGate").classList.add("hide");
  logAudit(`Authorized session started (${role})`);
  draw();
}
function lockGate() {
  $("authGate").classList.remove("hide");
  logAudit("Workspace locked");
}
function openSecDrawer() {
  $("secModal").classList.remove("hide");
  renderSecAudit();
  refreshIntegrityHash();
  logAudit("Opened Security & Privacy Vault");
}
function closeSecDrawer() {
  $("secModal").classList.add("hide");
}
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("secModal") && !$("secModal").classList.contains("hide")) closeSecDrawer();
});

/* =========================================================
   SEEDED SYNTHETIC GENERATOR & ANOMALY ENGINE
   ========================================================= */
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
        if (!m && a === 14 && w === 9 && i === 0) v *= 1.75;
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
  for (let i = 0; i < 3; i++) { const q = z(a, i, w); if (q != null) { s += WT[i] * Math.min(Math.max(q, 0), 12); n += WT[i]; } }
  return n ? s / n : null;
};
const lvl = s => s == null ? -1 : s >= 5 ? 2 : s >= 2.5 ? 1 : 0;
const last = (a, i, w) => { for (let k = w; k >= 0; k--) if (D[a][i][k] != null) return D[a][i][k]; return 0; };
const flagged = w => [...Array(N).keys()].filter(a => lvl(score(a, w)) >= 1);
const pctVsBase = (a, i) => Math.round((last(a, i, wk) - ST[a][i].m) / Math.max(ST[a][i].m, 0.1) * 100);

function clusterGroups(w) {
  const f = new Set(flagged(w)), seen = new Set(), groups = [];
  f.forEach(a => {
    if (seen.has(a)) return;
    const q = [a], members = [];
    seen.add(a);
    while (q.length) {
      const x = q.pop();
      members.push(x);
      nb(x).forEach(y => { if (f.has(y) && !seen.has(y)) { seen.add(y); q.push(y); } });
    }
    if (members.length > 1) groups.push(members);
  });
  return groups;
}
const clusters = w => clusterGroups(w).length;
function conf(a, w) {
  let n = 0, p = 0;
  for (let i = 0; i < 3; i++) if ((z(a, i, w) || 0) >= 3) n++;
  for (let k = 0; k <= w; k++) if (lvl(score(a, k)) >= 1) p++;
  return n >= 2 && p >= 2 ? "High" : n >= 2 || p >= 2 ? "Medium" : "Low";
}

/* =========================================================
   3D COLUMN MAP (Optional toggle from clean 2D grid)
   ========================================================= */
const S3 = { rz: -32, on: 0, moved: 0, d: 0, r: -32 };
function build3D() {
  const g = $("stg"), w = $("s3w");
  let h = '<div class="flr"></div>';
  for (let a = 0; a < N; a++) {
    h += `<div class="col3" id="c3_${a}" style="--x:${SE[a][2]};--y:${SE[a][3]}" role="button" tabindex="0"><div class="s s1"></div><div class="s s2"></div><div class="s s3"></div><div class="s s4"></div><div class="t"></div><div class="lb"><span></span></div></div>`;
  }
  g.innerHTML = h;
  g.querySelectorAll(".col3").forEach((e, a) => {
    e.onclick = () => { if (!S3.moved) { pick(a); go("inv"); } };
    e.onkeydown = k => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); pick(a); go("inv"); } };
  });
  w.addEventListener("pointerdown", e => { S3.d = e.clientX; S3.r = S3.rz; S3.moved = 0; S3.on = 1; });
  addEventListener("pointermove", e => {
    if (!S3.on) return;
    const dx = e.clientX - S3.d;
    if (Math.abs(dx) > 5) S3.moved = 1;
    if (S3.moved) { S3.rz = S3.r + dx * 0.5; g.style.setProperty("--rz", S3.rz + "deg"); w.classList.add("drag"); }
  });
  addEventListener("pointerup", () => { S3.on = 0; w.classList.remove("drag"); setTimeout(() => { S3.moved = 0; }, 0); });
  addEventListener("resize", size3);
  size3();
}
function size3() {
  const w = $("s3w").clientWidth;
  if (w) $("stg").style.setProperty("--sc", Math.min(1.02, Math.max(0.45, (w - 20) / 480)).toFixed(2));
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
    e.style.setProperty("--h", (l < 0 ? 6 : 10 + Math.min(s, 12) * 6.5).toFixed(0) + "px");
    e.style.setProperty("--c", l < 0 ? "138,153,168" : rgb(l));
    e.classList.toggle("sel", a === sel);
    e.setAttribute("aria-label", name(a) + ", " + (["normal","watch","elevated"][l] || "no data"));
    e.querySelector(".lb span").innerHTML = `<small>${esc(SE[a][1])}</small><b>${s == null ? "–" : s.toFixed(1)}</b>`;
  }
}

/* =========================================================
   CLUSTER & RISK + DATA QUALITY (PPT Slide 5)
   ========================================================= */
function pand(w) {
  const f = flagged(w);
  const TP = SE.reduce((s, t) => s + t[4], 0);
  const fp = f.reduce((s, a) => s + SE[a][4], 0) / TP;
  const gl = f.map(a => { const c = last(a, 1, w), p = last(a, 1, Math.max(w - 1, 0)); return p > 0 ? c / p - 1 : 0; });
  const gf = gl.length ? Math.max(0, gl.reduce((s, t) => s + t, 0) / gl.length) : 0;
  const cc = f.length ? f.filter(a => [0,1,2].filter(i => (z(a, i, w) || 0) >= 3).length >= 2).length / f.length : 0;
  const rg = [...new Set(f.map(a => REG[a]))], nr = rg.length;
  const risk = Math.round(100 * (0.25 * Math.min(1, f.length / 8) + 0.2 * Math.min(1, fp / 0.4) + 0.2 * Math.min(1, gf / 0.25) + 0.2 * Math.min(1, Math.max(0, nr - 1) / 2) + 0.15 * cc));
  const lv = risk < 20 ? 0 : risk < 50 ? 1 : risk < 70 ? 2 : 3;
  const pat = !f.length ? "Baseline / No spread pattern"
    : f.length === 1 ? "Localised signal pattern"
    : (nr <= 2 && f.length <= 5 && fp < 0.3) ? "Regional cluster pattern"
    : ((f.length >= 6 || fp >= 0.3) && gf >= 0.1 && nr >= 3) ? "Multi-region escalation pattern"
    : "Multi-state watch pattern";
  const crit = [
    ["5 or more areas flagged", f.length >= 5],
    ["Signals across 3+ regions of India", nr >= 3],
    ["25%+ tracked baseline weight in flagged areas", fp >= 0.25],
    ["Hospital cases rising 10%+ per week", gf >= 0.1],
    ["Most flagged areas show 2+ indicators rising together", f.length > 0 && cc >= 0.6]
  ];
  const act = [
    "Continue routine weekly monitoring.",
    "Verify flagged areas with state surveillance teams & lab testing.",
    "Pre-position ward beds, test kits & rapid response teams in hub cities.",
    "Escalate evidence summary to NCDC / ICMR experts for formal assessment."
  ][lv];
  const msg = f.length
    ? `${f.length} area${f.length === 1 ? "" : "s"} flagged across ${nr} region${nr === 1 ? "" : "s"} (${rg.map(i => RN[i]).join(", ")}). Hospital cases growing ~${(gf * 100).toFixed(1)}%/week.`
    : "No areas exceed watch thresholds this week.";
  return { f, fp, gf, nr, risk, lv, pat, crit, act, msg, name: ["Low","Watch","Elevated","High"][lv] };
}
function pwHTML() {
  const p = pand(wk);
  const lc = ["#1E7E5A","#D97F2B","#C25E28","#B84239"][p.lv];
  return `<div class="mh"><h2 class="sec-h">Relative risk summary (internal review)</h2><button class="sm" onclick="setMode(${mode ? 0 : 1})">${mode ? "← Back to regional demo" : "Simulate multi-region spread"}</button></div>
    <div class="pwg"><div class="pwt"><span class="chip" style="background:${lc}">${esc(p.name.toUpperCase())}</span> <b>${esc(p.pat)}</b> <span style="color:var(--mut)">· relative score ${p.risk}/100</span></div><div class="pwb"><i style="left:${p.risk}%"></i></div></div>
    <div class="pwc2"><ul class="crit">${p.crit.map(c => `<li class="${c[1] ? "y" : "n"}">${c[1] ? "✓" : "✗"} ${esc(c[0])}</li>`).join("")}</ul>
    <div><p style="margin:0 0 6px">${esc(p.msg)}</p><p class="hint" style="margin:0"><b>Suggested next step:</b> ${esc(p.act)}</p></div></div>
    <p class="hint">Simulated analytical score only — not a forecast or official outbreak declaration.</p>`;
}
function setMode(m) {
  mode = m;
  gen(7 + gen_n * 13, m);
  rev = {};
  scn.i = 0;
  logAudit(m ? "Loaded multi-region spread simulation" : "Restored regional cluster simulation");
  draw();
}
function renderClusterPanel() {
  const dq = $("dqPanel"), cl = $("clusterList");
  if (!dq || !cl) return;
  const totalCells = N * 3 * (wk + 1);
  let present = 0, missByInd = [0,0,0];
  for (let a = 0; a < N; a++) {
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k <= wk; k++) {
        if (D[a][i][k] != null) present++;
        else missByInd[i]++;
      }
    }
  }
  const cov = (ind) => Math.round((1 - missByInd[ind] / (N * (wk + 1))) * 100);
  dq.innerHTML = `<p style="margin:0 0 10px;font-size:12.5px">Overall reporting completeness through Week ${wk + 1}: <b>${Math.round(present / totalCells * 100)}%</b> (${totalCells - present} missing cell(s)).</p>
    <div class="rb"><span>S form</span><em><i style="width:${cov(0)}%;background:var(--teal)"></i></em><b>${cov(0)}%</b></div>
    <div class="rb"><span>P form</span><em><i style="width:${cov(1)}%;background:var(--blue)"></i></em><b>${cov(1)}%</b></div>
    <div class="rb"><span>L form</span><em><i style="width:${cov(2)}%;background:var(--green)"></i></em><b>${cov(2)}%</b></div>
    <p class="hint">Missing or late reports are hatched on the signal map so reviewers account for reporting bias.</p>`;

  const groups = clusterGroups(wk);
  cl.innerHTML = groups.length
    ? groups.map((g, i) => `<div style="padding:10px 12px;border:1px solid var(--line);border-left:4px solid var(--red);border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div><b>Cluster ${i + 1} (${g.length} neighbouring states/UTs)</b><br><small style="color:var(--mut)">${g.map(a => `${esc(name(a))} (score ${score(a, wk).toFixed(1)})`).join(" · ")}</small></div>
        <button class="sm p" onclick="pick(${g[0]});go('inv')">Inspect Evidence →</button>
      </div>`).join("")
    : `<p class="hint">No neighbouring multi-state clusters exceed threshold in Week ${wk + 1}.</p>`;
}

/* =========================================================
   RESOURCE DEMAND & RESPONSE PLANNING
   ========================================================= */
const RS = [
  ["Ward beds", 1, 0.12, "admitted cases", 1],
  ["ICU & ventilator beds", 1, 0.025, "severe cases", 0],
  ["Doctors & nurses", 1, 0.04, "patient care", 1],
  ["Test kits", 2, 8, "confirmatory lab testing", 2],
  ["Rapid response teams", 0, 0.0025, "field investigation", -1],
  ["Ambulances", 1, 0.006, "patient transfers", 1]
];
const rgr = (a, i) => { const c = last(a, i, wk), p = last(a, i, Math.max(wk - 2, 0)); return c > 0 && p > 0 && c > p ? Math.min(0.5, Math.sqrt(c / p) - 1) : 0.04; };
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
  if (!f.length) return `<p class="hint">No areas are flagged in Week ${wk + 1}.</p>`;
  const { rows, agg } = resRows(f, hz, e);
  const ord = agg.map((_, k) => k).sort((u, v) => (agg[v].n0 > 0 ? agg[v].n1 / agg[v].n0 : 0) - (agg[u].n0 > 0 ? agg[u].n1 / agg[u].n0 : 0));
  const palette = ["#D97F2B","#B84239","#1F5D99","#1E7E5A","#47607A","#0E7C86"];
  const top = ord.map(k => {
    const g = agg[k], ri = g.n0 > 0 ? g.n1 / g.n0 - 1 : 0;
    const st = Object.keys(g.by).sort((u, v) => g.by[v] - g.by[u])[0];
    const cl = palette[k];
    return `<div class="rb2" style="--c:${cl}"><span><b>${esc(RS[k][0])}</b></span><em><i class="f"></i><i style="width:${g.n1 > 0 ? Math.round(g.n0 / g.n1 * 100) : 100}%;background:${cl}"></i></em><b style="color:var(--red)">+${Math.round(ri * 100)}%</b><small>${fmt(g.n0)} now → ${fmt(g.n1)} in ${hz} wks · highest rise in ${esc(name(+st))}</small></div>`;
  }).join("");
  const tr = rows.slice(0, 10).map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(RS[r.k][0])}</b></td><td>${esc(name(r.a))}</td><td>${esc(r.where)}</td><td>${esc(RS[r.k][3])}</td><td>${fmt(r.n0)} → ${fmt(r.n1)}</td><td>+${Math.round(r.rise * 100)}%</td></tr>`).join("");
  return `${top}<h2 class="sec-h" style="margin-top:14px">Priority hubs (major city public hospitals)</h2><div class="tw"><table class="rt"><tr><th>#</th><th>Resource</th><th>State / UT</th><th>Primary hub</th><th>Purpose</th><th>Weekly need</th><th>Rise</th></tr>${tr}</table></div><p class="hint">Illustrative planning ratios — replace with official MoHFW / state norms prior to operational use.</p>`;
}

/* =========================================================
   SVG CHARTS (CALM CLINICAL PALETTE)
   ========================================================= */
function gs(v) { gsc = v; draw(); }
function allg() {
  const w = 660, h = 230, pl = 44, pr = 46, pt = 14, pb = 28;
  const X = k => pl + k * (w - pl - pr) / (W - 1);
  const ks = [...Array(wk + 1).keys()];
  const sc = gsc < 0 ? [...Array(N).keys()] : [gsc];
  const idx = i => ks.map(k => { let n = 0, d = 0; sc.forEach(a => { const v = D[a][i][k]; if (v != null) { n += v; d += ST[a][i].m; } }); return d ? n / d * 100 : null; });
  const S = ks.map(k => gsc < 0 ? flagged(k).length : (score(gsc, k) || 0));
  const L = [idx(0), idx(1), idx(2)];
  const all = [].concat(...L).filter(v => v != null);
  const ymx = Math.max(130, ...all) * 1.05, ymn = Math.min(80, ...all) * 0.95, smx = Math.max(gsc < 0 ? 4 : 6, ...S) * 1.1;
  const Y = v => pt + (1 - (v - ymn) / (ymx - ymn)) * (h - pt - pb);
  const Y2 = v => pt + (1 - v / smx) * (h - pt - pb);
  const path = (a, f) => { let d = "", pen = 0; a.forEach((v, k) => { if (v == null) { pen = 0; return; } d += (pen ? "L" : "M") + X(k).toFixed(1) + " " + f(v).toFixed(1); pen = 1; }); return d; };
  const cl = ["#D97F2B","#1F5D99","#0E7C86"];
  let g = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="S, P, L indices vs baseline">`;
  for (let t = 0; t <= 4; t++) {
    const v = ymn + (ymx - ymn) * t / 4;
    g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E1E8F0"/><text x="${pl - 5}" y="${Y(v) + 3}" font-size="9.5" text-anchor="end" fill="#52667A">${Math.round(v)}</text><text x="${w - pr + 5}" y="${Y2(smx * t / 4) + 3}" font-size="9.5" fill="#52667A">${(smx * t / 4).toFixed(smx > 8 ? 0 : 1)}</text>`;
  }
  g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(100)}" y2="${Y(100)}" stroke="#64748B" stroke-dasharray="4 3"/><text x="${pl + 4}" y="${Y(100) - 4}" font-size="9" fill="#52667A">baseline = 100</text>`;
  for (let k = 0; k < W; k++) g += `<text x="${X(k)}" y="${h - 10}" font-size="9.5" text-anchor="middle" fill="#52667A">W${k + 1}</text>`;
  g += `<line x1="${X(wk)}" x2="${X(wk)}" y1="${pt}" y2="${h - pb}" stroke="#0E2A47" stroke-dasharray="2 3" opacity=".4"/>`;
  L.forEach((a, i) => {
    g += `<path d="${path(a, Y)}" fill="none" stroke="${cl[i]}" stroke-width="2.4" stroke-linecap="round"/>`;
    if (a[wk] != null) g += `<circle cx="${X(wk)}" cy="${Y(a[wk])}" r="4" fill="${cl[i]}" stroke="#fff" stroke-width="1.5"/>`;
  });
  g += `<path d="${path(S, Y2)}" fill="none" stroke="#0E2A47" stroke-width="2" stroke-dasharray="5 3"/><circle cx="${X(wk)}" cy="${Y2(S[wk])}" r="4" fill="#0E2A47" stroke="#fff" stroke-width="1.5"/></svg>`;
  return g + `<div class="lg"><span><i style="background:#D97F2B"></i>Symptom (S)</span><span><i style="background:#1F5D99"></i>Hospital (P)</span><span><i style="background:#0E7C86"></i>Lab (L)</span><span><i style="background:#0E2A47"></i>${gsc < 0 ? "Areas flagged (right)" : "Signal score (right)"}</span></div>`;
}
function chart(a, i) {
  const v = D[a][i], { m, sd } = ST[a][i], w = 260, h = 92, p = 6, all = v.filter(x => x != null);
  const mx = Math.max(...all, m + 2 * sd) * 1.06, mn = Math.min(...all, m - 2 * sd) * 0.94;
  const X = k => p + k * (w - 2 * p) / (W - 1), Y = x => h - p - (x - mn) / Math.max(mx - mn, 0.01) * (h - 2 * p);
  let d = "", pen = 0; for (let k = 0; k <= wk; k++) { if (v[k] == null) { pen = 0; continue; } d += (pen ? "L" : "M") + X(k).toFixed(1) + " " + Y(v[k]).toFixed(1); pen = 1; }
  const c = ["#D97F2B","#1F5D99","#0E7C86"][i], cv = v[wk];
  return `<div style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:9px"><div style="font-size:11.5px;font-weight:700;margin-bottom:3px;color:${c}">${esc(IND[i])}</div><svg viewBox="0 0 ${w} ${h}"><rect x="${p}" y="${Y(m + 2 * sd)}" width="${w - 2 * p}" height="${Math.max(0, Y(m - 2 * sd) - Y(m + 2 * sd))}" fill="${c}" opacity=".12"/><line x1="${p}" x2="${w - p}" y1="${Y(m)}" y2="${Y(m)}" stroke="${c}" stroke-dasharray="3 3" opacity=".6"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.4"/>${cv != null ? `<circle cx="${X(wk)}" cy="${Y(cv)}" r="4" fill="${c}"/>` : ""}</svg><div class="hint" style="margin:2px 0 0">Shaded = W1–W8 normal range</div></div>`;
}

/* =========================================================
   STATE PROFILE + MAJOR CITIES (PATIENTS & REPORTS)
   ========================================================= */
function city(i) { cf = i; draw(); }
function spHTML() {
  const a = sel, cap = SH[a][0], cities = SH[a][1], ci = Math.min(cf, cities.length - 1);
  const totPop = cities.reduce((s, c) => s + c[1], 0) || 1;
  const stHosp = last(a, 1, wk) || 0, stSym = last(a, 0, wk) || 0, stLab = last(a, 2, wk) || 0;
  const cur = cities[ci], sh = cur[1] / totPop;
  const Pn = stHosp * sh, Sn = stSym * sh, Ln = stLab * sh, Tot = Sn + Pn + Ln;
  const maxP = Math.max(...cities.map(c => stHosp * (c[1] / totPop)), 1);
  const bars = cities.map((c, i) => {
    const cSh = c[1] / totPop, cP = stHosp * cSh, cS = stSym * cSh, cL = stLab * cSh;
    return `<div class="city-bar" style="cursor:pointer;${i === ci ? "font-weight:700" : ""}" onclick="city(${i})"><span>${esc(c[0])}</span><em><i style="width:${(cP / maxP * 100).toFixed(1)}%"></i></em><span style="text-align:right;color:var(--mut)">${fmt(cP)} pts · ${fmt(cS + cP + cL)} rpt</span></div>`;
  }).join("");
  return `<h2 class="sec-h">State / UT profile &amp; major cities · ${esc(name(a))} (${esc(SE[a][1])}) · ${cities.length} cities</h2>
    <dl>
      <dt>Capital</dt><dd>${esc(cap)}</dd>
      <dt>State weekly total</dt><dd><b>~${fmt(stHosp)} patients (P)</b> · ~${fmt(stSym)} symptom reports (S) · ~${fmt(stLab)} lab reports (L)</dd>
      <dt>Major cities</dt><dd class="chips">${cities.map((t, i) => `<button class="${i === ci ? "on" : ""}" onclick="city(${i})">${esc(t[0])} · ~${fmt(stHosp * (t[1] / totPop))} pts</button>`).join("")}</dd>
      <dt>Public hospitals</dt><dd>${stateHospitals(a).map(([ct, hp]) => `${esc(hp)} (${esc(ct)})`).join(" · ")}</dd>
    </dl>
    <div class="cityp"><b>${esc(cur[0])}</b> (${esc(name(a))}) — Week ${wk + 1} simulated split (<b>~${fmt(Tot)} total reports</b>):<br>Symptom (S): <b>~${fmt(Sn)}</b> · Patients (P): <b>~${fmt(Pn)}</b> · Lab (L): <b>~${fmt(Ln)}</b><br><span style="color:var(--mut)">Centres: ${cur[2].map(h => `${esc(h)} (~${fmt(Pn / cur[2].length)} pts/wk)`).join(" · ")}</span></div>
    <h2 class="sec-h" style="margin-top:12px">Simulated patients &amp; reports by city</h2>${bars}`;
}
function renderCityDir() {
  const box = $("cityDir"); if (!box) return;
  const q = ($("citySearch") ? $("citySearch").value : "").trim().toLowerCase();
  const rows = ALL_CITIES.filter(c => !q || c.city.toLowerCase().includes(q) || c.state.toLowerCase().includes(q) || c.code.toLowerCase() === q || c.hosps.some(h => h.toLowerCase().includes(q)));
  box.innerHTML = `<div class="hint" style="margin:0 0 6px">Showing ${Math.min(rows.length, 80)} of ${rows.length} cities (${TOTAL_CITIES} total across all 28 states &amp; 8 UTs) · Week ${wk + 1} simulated reports.</div>
    <div class="tw"><table class="ct"><tr><th>City</th><th>State / UT</th><th>Symptom (S)</th><th>Patients (P)</th><th>Lab (L)</th><th>Public Hospital(s)</th></tr>
    ${rows.slice(0, 80).map(c => `<tr style="cursor:pointer" onclick="pick(${c.a});city(${c.ci});window.scrollTo({top:0,behavior:'smooth'})"><td><b>${esc(c.city)}</b></td><td>${esc(c.state)} (${esc(c.code)})</td><td>~${fmt((last(c.a, 0, wk) || 0) * c.share)}</td><td><b>~${fmt((last(c.a, 1, wk) || 0) * c.share)}</b></td><td>~${fmt((last(c.a, 2, wk) || 0) * c.share)}</td><td>${esc(c.hosps.join(", "))}</td></tr>`).join("")}</table></div>`;
}

/* =========================================================
   WEIGHTED SYMPTOM MATCHER & ANONYMIZED CASE LOG
   (Uses DISEASES & ALL_SYMPTOMS from diseases.js)
   ========================================================= */
const HALLMARK_SYMS = new Set([
  "Eschar (dark scab spot)","Loss of taste / smell","Neck stiffness","Seizures",
  "Jaundice (yellow eyes)","Dark urine","Coughing blood","Night sweats",
  "Weight loss","Hydrophobia / agitation","Tingling at bite site","Eye pain","Watery diarrhoea"
]);
let selectedSyms = new Set(["High fever","Headache","Joint pain"]);
let anonCases = [], hospFeed = [], lastHospPayload = "";

function initAnonCases() {
  let s = 42; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const ages = ["0–14","15–24","25–34","35–49","50–64","65+"];
  const hotStates = [7,12,13,6,15,21,14,18,9,5,19,16,20,10,1,4,8,17,23,25];
  const hotDis = ["DENV","MAL","CHIK","FLU","COV","H1N1","TYP","CHOL","HEP","JE","LEP","TB","MSL","SCR","RSV"];
  anonCases = [];
  for (let i = 0; i < 42; i++) {
    const a = hotStates[i % hotStates.length], cities = SH[a][1], cObj = cities[Math.floor(r() * cities.length)];
    const hosp = cObj[2][Math.floor(r() * cObj[2].length)];
    const d = DISEASES.find(x => x.code === (i < 10 ? ["DENV","H1N1","CHOL"][i % 3] : hotDis[Math.floor(r() * hotDis.length)])) || DISEASES[0];
    const stg = i % 5 === 0 ? "S" : i % 4 === 0 ? "P" : "L";
    anonCases.push({
      id: `SYN-${SE[a][1]}-${String(101 + i).padStart(3, "0")}`, a, state: SE[a][0], code: SE[a][1], city: cObj[0], hosp,
      age: ages[Math.floor(r() * ages.length)], dCode: d.code, disease: d.name, cat: d.cat,
      syms: d.syms.slice(0, Math.min(d.syms.length, 3 + Math.floor(r() * 3))), stage: stg,
      status: stg === "L" ? "Confirmed Positive" : (stg === "P" ? "Pending Lab" : "Suspected (Under Watch)"),
      lab: d.lab.split(" / ")[0], week: Math.max(8, wk + 1 - Math.floor(r() * 3))
    });
  }
}
function toggleSym(s) { if (selectedSyms.has(s)) selectedSyms.delete(s); else selectedSyms.add(s); renderSymMatcher(); }
function clearSymMatch() { selectedSyms.clear(); renderSymMatcher(); }
function renderSymMatcher() {
  if (!$("symPicker")) return;
  $("symPicker").innerHTML = ALL_SYMPTOMS.map(s =>
    `<button type="button" class="sym-chip ${HALLMARK_SYMS.has(s) ? "hall" : ""} ${selectedSyms.has(s) ? "on" : ""}" onclick="toggleSym(${JSON.stringify(s).replace(/"/g,"&quot;")})" title="${HALLMARK_SYMS.has(s) ? "Hallmark symptom (2x weight)" : "General symptom"}">${esc(s)}</button>`
  ).join("");
  if (!selectedSyms.size) { $("symMatches").innerHTML = `<p class="hint">Tap visible symptoms above to rank possible diseases.</p>`; return; }
  const totalW = [...selectedSyms].reduce((acc, s) => acc + (HALLMARK_SYMS.has(s) ? 2 : 1), 0) || 1;
  const scored = DISEASES.map(d => {
    const matched = d.syms.filter(sy => selectedSyms.has(sy));
    const mw = matched.reduce((acc, s) => acc + (HALLMARK_SYMS.has(s) ? 2 : 1), 0);
    return { d, matched, pct: Math.min(100, Math.round(mw / totalW * 100)) };
  }).filter(x => x.matched.length > 0).sort((a, b) => b.pct - a.pct || b.matched.length - a.matched.length);
  $("symMatches").innerHTML = scored.length
    ? scored.slice(0, 6).map(x => `<div class="match-row"><div><b>${esc(x.d.name)}</b> <span class="tag ${x.d.cat === "Viral" ? "v" : x.d.cat === "Bacterial" ? "b" : "p"}">${esc(x.d.cat)}</span><br><small style="color:var(--mut)">Matched: ${esc(x.matched.join(", "))} · Lab: ${esc(x.d.lab.split(" / ")[0])}</small></div><em><i style="width:${x.pct}%"></i></em><b style="text-align:right;color:var(--navy)">${x.matched.length}/${selectedSyms.size} (${x.pct}%)</b></div>`).join("")
    : `<p class="hint">No close match — refer for clinical examination &amp; lab panel.</p>`;
}
function fillNcCities() { const a = +$("ncState").value || 0; $("ncCity").innerHTML = SH[a][1].map((c, i) => `<option value="${i}">${esc(c[0])}</option>`).join(""); }
function addAnonCase() {
  const el = $("ncMsg"), rawSym = ($("ncSym").value || "").trim();
  if (!rawSym) { el.className = "status-msg er"; el.textContent = "Enter at least one visible symptom."; return; }
  const leaks = scanTextForLeaks(rawSym);
  if (leaks.length) { el.className = "status-msg er"; el.textContent = "Blocked by PII Guard: remove " + leaks.map(x => x.label).join(", ") + "."; return; }
  const a = +$("ncState").value || 0, ci = +$("ncCity").value || 0, cObj = SH[a][1][Math.min(ci, SH[a][1].length - 1)];
  const d = DISEASES.find(x => x.code === $("ncDis").value) || DISEASES[0];
  anonCases.unshift({
    id: `SYN-${SE[a][1]}-${String(200 + anonCases.length).padStart(3, "0")}`, a, state: SE[a][0], code: SE[a][1], city: cObj[0], hosp: cObj[2][0],
    age: $("ncAge").value, dCode: d.code, disease: d.name, cat: d.cat, syms: rawSym.split(",").map(s => s.trim()).filter(Boolean).slice(0, 10),
    stage: $("ncStage").value, status: $("ncStatus").value, lab: d.lab.split(" / ")[0], week: wk + 1
  });
  $("ncSym").value = ""; el.className = "status-msg ok"; el.textContent = `Logged anonymized case ${anonCases[0].id}.`;
  logAudit(`Logged anonymized case ${anonCases[0].id} (${d.code})`);
  renderDiseasesTab();
}
function exportCasesCSV() {
  const safe = v => { const s = String(v == null ? "" : v).replace(/"/g, '""'); return `"${/^[=+\-@\t\r]/.test(s) ? "'" + s : s}"`; };
  const hdr = "case_id,state,city,hospital,age_band,disease_code,disease,category,stage,status,visible_symptoms,confirming_lab,week\n";
  const body = anonCases.map(c => [c.id, c.code, c.city, c.hosp, c.age, c.dCode, c.disease, c.cat, c.stage, c.status, c.syms.join("; "), c.lab, c.week].map(safe).join(",")).join("\n");
  const blob = new Blob([hdr + body], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "aarogyanet-anonymized-cases.csv";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
}
function renderCaseTable() {
  if (!$("caseTable")) return;
  const stF = $("caseStateFilter") ? $("caseStateFilter").value : "ALL", dF = $("caseDisFilter") ? $("caseDisFilter").value : "ALL";
  const q = ($("caseSearch") ? $("caseSearch").value : "").trim().toLowerCase();
  const rows = anonCases.filter(c => (stF === "ALL" || c.code === stF) && (dF === "ALL" || c.dCode === dF) && (!q || [c.id, c.state, c.code, c.city, c.hosp, c.disease, c.status, c.syms.join(" ")].join(" ").toLowerCase().includes(q)));
  $("caseTable").innerHTML = `<div class="hint" style="margin:0 0 6px">Showing ${Math.min(rows.length, 60)} of ${rows.length} anonymized simulated cases.</div><div class="tw"><table class="ct"><tr><th>Anon ID</th><th>Location &amp; Hospital</th><th>Age</th><th>Visible Symptoms</th><th>Disease</th><th>Stage</th><th>Lab / Status</th></tr>${rows.slice(0, 60).map(c => `<tr><td><b>${esc(c.id)}</b><br><small style="color:var(--mut)">W${c.week}</small></td><td><b>${esc(c.city)}</b> (${esc(c.code)})<br><small style="color:var(--mut)">${esc(c.hosp)}</small></td><td>${esc(c.age)}</td><td>${esc(c.syms.join(", "))}</td><td><b>${esc(c.disease)}</b></td><td><span class="chip c${c.stage === "L" ? 2 : c.stage === "P" ? 1 : 0}">${esc(c.stage)}</span></td><td>${esc(c.status)}<br><small style="color:var(--mut)">${esc(c.lab)}</small></td></tr>`).join("")}</table></div>`;
}
function renderDisLib() {
  if (!$("disLib")) return;
  const cat = $("libCatFilter") ? $("libCatFilter").value : "ALL", q = ($("libSearch") ? $("libSearch").value : "").trim().toLowerCase();
  const list = DISEASES.filter(d => (cat === "ALL" || d.cat === cat) && (!q || [d.name, d.code, d.cat, d.trans, d.syms.join(" "), d.flags, d.lab].join(" ").toLowerCase().includes(q)));
  const cm = { Viral: "#1F5D99", Bacterial: "#0E7C86", Parasitic: "#1E7E5A" };
  $("disLib").innerHTML = list.map(d => `<div class="dis-card" style="--dc:${cm[d.cat] || "#0E7C86"}"><h3><span>${esc(d.name)}</span><span class="tag ${d.sev === "High" ? "hi" : "md"}">${esc(d.sev)}</span></h3><div class="dis-meta"><span class="tag ${d.cat === "Viral" ? "v" : d.cat === "Bacterial" ? "b" : "p"}">${esc(d.cat)}</span><span class="tag">${esc(d.code)}</span><span class="tag">Inc: ${esc(d.inc)}</span></div><div class="dis-sym"><b>Visible symptoms:</b> ${esc(d.syms.join(", "))}</div><div class="dis-warn">Red flags: ${esc(d.flags)}</div><div class="dis-foot"><b>Lab:</b> ${esc(d.lab)}<br><b>Action:</b> ${esc(d.action)}</div></div>`).join("");
}
function renderDiseasesTab() {
  if (!$("caseStateFilter")) return;
  const prevSt = $("caseStateFilter").value || "ALL", prevD = $("caseDisFilter").value || "ALL";
  $("caseStateFilter").innerHTML = `<option value="ALL">All 28 states &amp; 8 UTs</option>` + SE.map(s => `<option value="${s[1]}">${esc(s[0])} (${s[1]})</option>`).join("");
  $("caseStateFilter").value = prevSt;
  $("caseDisFilter").innerHTML = `<option value="ALL">All 18 diseases</option>` + DISEASES.map(d => `<option value="${d.code}">${esc(d.name)}</option>`).join("");
  $("caseDisFilter").value = prevD;
  if (!$("ncState").options.length) { $("ncState").innerHTML = SE.map((s, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(s[0])} (${s[1]})</option>`).join(""); fillNcCities(); }
  if (!$("ncDis").options.length) $("ncDis").innerHTML = DISEASES.map(d => `<option value="${d.code}">${esc(d.name)} (${d.cat})</option>`).join("");
  const active = anonCases.filter(c => prevSt === "ALL" || c.code === prevSt), counts = {};
  active.forEach(c => { counts[c.disease] = (counts[c.disease] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]), maxC = sorted.length ? sorted[0][1] : 1;
  $("disBars").innerHTML = sorted.length ? sorted.slice(0, 8).map(([nm, cnt]) => `<div class="dis-bar"><span><b>${esc(nm)}</b></span><em><i style="width:${(cnt / maxC * 100).toFixed(1)}%"></i></em><span style="text-align:right;color:var(--mut)">${cnt} case${cnt === 1 ? "" : "s"}</span></div>`).join("") : `<p class="hint">No cases for this filter.</p>`;
  renderSymMatcher(); renderCaseTable(); renderDisLib();
}

/* =========================================================
   HOSPITAL DATA HUB (Ephemeral session key — NO hardcoded key)
   ========================================================= */
let ephemeralSessionKey = null;
function getSessionTransitKey() {
  if (!ephemeralSessionKey && window.crypto && crypto.getRandomValues) ephemeralSessionKey = b64e(crypto.getRandomValues(new Uint8Array(24)));
  return ephemeralSessionKey || "";
}
function initHospitalFeed() {
  hospFeed = [
    { ts: "Today · 09:12", code: "BR", state: "Bihar", city: "Patna", hosp: "AIIMS Patna", chan: "FHIR R4 / ABDM Gateway", disease: "Dengue Fever", S: 62, P: 19, L: 9, status: "Synced", hash: "7a4f92c1e8b3d051" },
    { ts: "Today · 09:05", code: "WB", state: "West Bengal", city: "Kolkata", hosp: "SSKM Hospital", chan: "IDSP-IHIP Auto-Sync API", disease: "Seasonal Influenza (A/B)", S: 54, P: 15, L: 6, status: "Synced", hash: "3e19ab7d442cf80a" },
    { ts: "Today · 08:48", code: "JH", state: "Jharkhand", city: "Ranchi", hosp: "RIMS Ranchi", chan: "HMIS / DHIS2 Bridge", disease: "Malaria", S: 41, P: 12, L: 5, status: "Synced", hash: "9c8201ef12ab774d" },
    { ts: "Today · 08:31", code: "MH", state: "Maharashtra", city: "Mumbai", hosp: "KEM Hospital", chan: "FHIR R4 / ABDM Gateway", disease: "COVID-19 (SARS-CoV-2)", S: 75, P: 21, L: 8, status: "Synced", hash: "5d14ef893cb0922e" },
    { ts: "Today · 08:10", code: "UP", state: "Uttar Pradesh", city: "Kanpur", hosp: "GSVM Medical College (LLR Hospital)", chan: "Offline CSV Batch Upload", disease: "Typhoid Fever", S: 38, P: 11, L: 3, status: "Synced", hash: "b20f661a9e71d452" },
    { ts: "Today · 07:45", code: "AR", state: "Arunachal Pradesh", city: "Tawang", hosp: "Khandro Drowa Sangmo District Hospital", chan: "SMS / Mobile Fallback", disease: "Scrub Typhus", S: 9, P: 3, L: 1, status: "Queued", hash: "44f1c9a0e328bc19" }
  ];
}
function fillHdCities() { const a = +$("hdState").value || 0; $("hdCity").innerHTML = SH[a][1].map((c, i) => `<option value="${i}">${esc(c[0])}</option>`).join(""); fillHdHosps(); }
function fillHdHosps() { const a = +$("hdState").value || 0, ci = +$("hdCity").value || 0; $("hdHosp").innerHTML = SH[a][1][Math.min(ci, SH[a][1].length - 1)][2].map(h => `<option>${esc(h)}</option>`).join(""); updateHdJsonPreview(); }
function buildHospPayloadObj() {
  const a = +($("hdState").value || 0), ci = +($("hdCity").value || 0), cObj = SH[a][1][Math.min(ci, SH[a][1].length - 1)];
  const d = DISEASES.find(x => x.code === ($("hdDis").value || "DENV")) || DISEASES[0];
  return {
    schema: "AarogyaNet-Hospital-Feed/1.0",
    channel: $("hdChan").value || "FHIR R4 / ABDM Gateway",
    facility: { facility_id: `IN-${SE[a][1]}-${cObj[0].slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "X")}-01`, name: $("hdHosp").value || cObj[2][0], city: cObj[0], state_code: SE[a][1] },
    reporting_week: wk + 1,
    privacy: { de_identified: true, pii_removed_at_edge: true, consent_scope: "aggregate_surveillance" },
    disease_code: d.code, disease_name: d.name,
    counts: { S_symptom_reports: Math.max(0, Number($("hdS").value) || 0), P_hospital_patients: Math.max(0, Number($("hdP").value) || 0), L_lab_confirmed: Math.max(0, Number($("hdL").value) || 0) },
    visible_symptoms: ($("hdSym").value || "").split(",").map(s => s.trim()).filter(Boolean),
    sent_at: new Date().toISOString()
  };
}
function updateHdJsonPreview() { if (!$("hdJsonPreview")) return; lastHospPayload = JSON.stringify(buildHospPayloadObj(), null, 2); $("hdJsonPreview").textContent = lastHospPayload; }
function copyHospPayload() {
  updateHdJsonPreview();
  const el = $("hdCopyMsg");
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lastHospPayload).then(() => { el.className = "status-msg ok"; el.textContent = "JSON payload copied."; }).catch(() => { el.className = "status-msg wr"; el.textContent = "Select & copy manually."; });
}
function downloadHospitalTemplate() {
  const csv = "facility_id,state_code,city,hospital_name,week,disease_code,S_symptom_reports,P_hospital_patients,L_lab_confirmed,visible_symptoms\nIN-UP-KNP-01,UP,Kanpur,GSVM Medical College (LLR Hospital),12,DENV,48,14,6,\"High fever; Headache; Joint pain\"\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "aarogyanet-hospital-template.csv";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
}
function setPipeState(idx, cls) { const el = $("ps" + idx); if (el) el.className = "pipe-step " + (cls || ""); }
async function submitHospitalFeed() {
  const msgEl = $("hdMsg"); [0,1,2,3,4].forEach(i => setPipeState(i, ""));
  const payload = buildHospPayloadObj(); updateHdJsonPreview();
  setPipeState(0, "ok");
  const leaks = scanTextForLeaks(payload.visible_symptoms.join(", ") + " " + payload.facility.name);
  if (leaks.length) { setPipeState(1, "bad"); msgEl.className = "status-msg er"; msgEl.textContent = "Rejected by PII Guard: " + leaks.map(x => x.label).join(", "); logAudit("Blocked PII in hospital feed"); return; }
  setPipeState(1, "ok");
  let digest = "sha256-offline"; try { digest = (await sha256Hex(lastHospPayload)).slice(0, 16); } catch (_) {}
  setPipeState(2, "ok");
  let encStatus = "ephemeral AES-256-GCM";
  try { const sk = getSessionTransitKey(); if (sk) await aesEncryptString(lastHospPayload, sk); else encStatus = "simulated"; } catch (_) { encStatus = "simulated"; }
  setPipeState(3, "ok");
  const a = +($("hdState").value || 0), { S_symptom_reports: sAdd, P_hospital_patients: pAdd, L_lab_confirmed: lAdd } = payload.counts;
  D[a][0][wk] = Math.round(((D[a][0][wk] || 0) + sAdd) * 10) / 10;
  D[a][1][wk] = Math.round(((D[a][1][wk] || 0) + pAdd) * 10) / 10;
  D[a][2][wk] = Math.round(((D[a][2][wk] || 0) + lAdd) * 10) / 10;
  stats(); refreshIntegrityHash();
  hospFeed.unshift({ ts: "Just now", code: payload.facility.state_code, state: SE[a][0], city: payload.facility.city, hosp: payload.facility.name, chan: payload.channel, disease: payload.disease_name, S: sAdd, P: pAdd, L: lAdd, status: "Synced", hash: digest });
  if (pAdd > 0) {
    const dObj = DISEASES.find(x => x.code === payload.disease_code) || DISEASES[0];
    anonCases.unshift({ id: `SYN-${SE[a][1]}-${String(300 + anonCases.length).padStart(3, "0")}`, a, state: SE[a][0], code: SE[a][1], city: payload.facility.city, hosp: payload.facility.name, age: "25–34", dCode: dObj.code, disease: dObj.name, cat: dObj.cat, syms: payload.visible_symptoms.length ? payload.visible_symptoms : dObj.syms.slice(0, 3), stage: lAdd > 0 ? "L" : "P", status: lAdd > 0 ? "Confirmed Positive" : "Pending Lab", lab: dObj.lab.split(" / ")[0], week: wk + 1 });
  }
  setPipeState(4, "ok");
  msgEl.className = "status-msg ok";
  msgEl.textContent = `Synced ${payload.facility.name} (+${sAdd} S, +${pAdd} P, +${lAdd} L) · ${encStatus} · SHA-256 ${digest}…`;
  logAudit(`Hospital feed synced: ${payload.facility.facility_id} (+${sAdd}/${pAdd}/${lAdd})`);
  renderHospitalFeedTable(); draw();
}
function renderHospitalFeedTable() {
  if (!$("hdFeedTable")) return;
  $("hdFeedTable").innerHTML = `<div class="tw"><table class="ct"><tr><th>Time</th><th>Hospital &amp; City</th><th>Channel</th><th>Disease</th><th>S / P / L</th><th>Status</th><th>SHA-256</th></tr>${hospFeed.slice(0, 20).map(r => `<tr><td>${esc(r.ts)}</td><td><b>${esc(r.hosp)}</b><br><small style="color:var(--mut)">${esc(r.city)}, ${esc(r.code)}</small></td><td>${esc(r.chan)}</td><td>${esc(r.disease)}</td><td><b>${r.S}</b> / <b>${r.P}</b> / <b>${r.L}</b></td><td>${r.status === "Synced" ? `<span class="dot-live"></span>Synced` : `<span class="dot-off"></span>Queued`}</td><td><code>${esc(r.hash)}…</code></td></tr>`).join("")}</table></div>`;
}
function renderHospitalHub() {
  if (!$("hdState")) return;
  if (!$("hdState").options.length) { $("hdState").innerHTML = SE.map((s, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(s[0])} (${s[1]})</option>`).join(""); fillHdCities(); }
  if (!$("hdDis").options.length) $("hdDis").innerHTML = DISEASES.map(d => `<option value="${d.code}">${esc(d.name)}</option>`).join("");
  ["hdChan","hdDis","hdS","hdP","hdL","hdSym","hdHosp"].forEach(id => { const el = $(id); if (el && !el.dataset.bound) { el.dataset.bound = "1"; el.addEventListener("input", updateHdJsonPreview); el.addEventListener("change", updateHdJsonPreview); } });
  updateHdJsonPreview(); renderHospitalFeedTable();
}

/* =========================================================
   CSV LOADER (HARDENED + PII BLOCKING)
   ========================================================= */
function parseCsvRow(line) {
  const out = []; let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) { const ch = line[i]; if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; } else if (ch === "," && !inQ) { out.push(cur.trim()); cur = ""; } else cur += ch; }
  out.push(cur.trim()); return out;
}
function msg(t, ok) { if ($("msg")) { $("msg").textContent = t; $("msg").className = "status-msg " + (ok ? "ok" : "er"); } }
function fillCur() { $("csv").value = serializeCSV(); msg("Current data copied. Edit and click Validate & Load CSV.", 1); }
function loadText(t) {
  const cleaned = String(t || "").replace(/^\uFEFF/, "");
  const L = cleaned.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (L.length < 2) return msg("Include a header row and at least one data row.");
  if (L.length > 5000) return msg("Maximum allowed is 5,000 rows.");
  if (SENSITIVE_HDR.test(L[0])) return msg("Blocked by PII Guard: sensitive header field detected.");
  const leaks = scanTextForLeaks(cleaned);
  if (leaks.length) return msg("Blocked by PII Guard: " + leaks.map(x => `${x.label} (${x.count})`).join(", ") + ".");
  const h = parseCsvRow(L[0]).map(s => s.toLowerCase());
  if (h.length < 5 || !["state","week","symptom","hospital","lab"].every((k, i) => h[i].startsWith(k))) return msg("Header must be: state,week,symptom,hospital,lab");
  const E = [], nd = Array.from({ length: N }, () => [0,1,2].map(() => Array(W).fill(null))), seen = new Set();
  L.slice(1).forEach((ln, r) => {
    const c = parseCsvRow(ln), n = r + 2, s = SE.findIndex(q => q[1] === c[0].toUpperCase()) + 1, w = Number(c[1]);
    if (c.length < 5) return E.push(`Row ${n}: needs 5 columns.`);
    if (s < 1) return E.push(`Row ${n}: unknown state '${c[0]}'.`);
    if (!Number.isInteger(w) || w < 1 || w > W) return E.push(`Row ${n}: week must be 1–12.`);
    if (seen.has(s + "-" + w)) return E.push(`Row ${n}: duplicate ${c[0].toUpperCase()} W${w}.`);
    seen.add(s + "-" + w);
    for (let i = 0; i < 3; i++) { const cell = c[2 + i]; if (cell === "") continue; const v = Number(cell); if (!isFinite(v) || v < 0) return E.push(`Row ${n}: ${IND[i]} must be >= 0.`); nd[s - 1][i][w - 1] = v; }
  });
  if (!E.length) for (let a = 0; a < N && E.length < 5; a++) for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) if (nd[a][i][k] == null && E.length < 5) E.push(`Missing baseline: ${name(a)}, ${IND[i]}, W${k + 1}.`);
  if (E.length) return msg(E.slice(0, 4).join(" "));
  D = nd; stats(); rev = {}; scn.i = 0; refreshIntegrityHash();
  msg(`Verified & loaded ${seen.size} clean rows.`, 1);
  logAudit(`CSV loaded (${seen.size} rows verified)`);
  draw();
}

/* =========================================================
   OFFLINE ASSISTANT
   ========================================================= */
function localAns(q) {
  const l = q.toLowerCase(), f = flagged(wk).sort((u, v) => score(v, wk) - score(u, wk)), pd = pand(wk);
  if (/encrypt|privacy|security|aes|pii|safe|hash/.test(l)) return "Click the small lock icon in the top-right header to open the Authority Security Vault (AES-256-GCM encryption, SHA-256 seal, PII scanner, audit log & Panic Wipe).";
  if (/hospital.*(data|input|share|send|submit|connect|api)|how.*(get|collect).*data|fhir|abdm|ihip/.test(l)) return "Open module 1 (Data Ingestion → Hospital Data Feed). Hospitals send only de-identified aggregate S/P/L counts + symptoms via FHIR R4 / ABDM, IDSP-IHIP, HMIS, CSV upload, or SMS fallback.";
  const dm = DISEASES.find(d => { const nm = d.name.toLowerCase().split(" (")[0]; const first = nm.split(" ")[0]; return l.includes(nm) || l.includes(d.code.toLowerCase()) || (first.length >= 4 && l.includes(first)); });
  if (dm) return `${dm.name} (${dm.cat} · ${dm.sev}):\n• Symptoms: ${dm.syms.join(", ")}\n• Red flags: ${dm.flags}\n• Lab test: ${dm.lab}\n(Reference only — not a diagnosis.)`;
  const cm = ALL_CITIES.find(c => l.includes(c.city.toLowerCase().split(" /")[0]));
  if (cm) return `${cm.city} (${cm.state}) — Week ${wk + 1} simulated:\n• S: ~${fmt((last(cm.a,0,wk)||0)*cm.share)} · P: ~${fmt((last(cm.a,1,wk)||0)*cm.share)} pts · L: ~${fmt((last(cm.a,2,wk)||0)*cm.share)}\nHospitals: ${cm.hosps.join(", ")}.`;
  let si = SE.findIndex(s => l.includes(s[0].toLowerCase()) || new RegExp("\\b" + s[1] + "\\b").test(q));
  if (si >= 0) return `${name(si)} (${SE[si][1]}), capital ${SH[si][0]}: Week ${wk + 1} score ${(score(si, wk) ?? 0).toFixed(1)}, ${SH[si][1].length} cities tracked.`;
  if (/risk|cluster|spread/.test(l)) return `Relative risk: ${pd.name} (${pd.risk}/100) — ${pd.pat}. ${pd.msg}`;
  if (/flag|alert|attention|state/.test(l)) return f.length ? `Areas queued for review (W${wk + 1}):\n` + f.map(t => `• ${name(t)}: score ${score(t, wk).toFixed(1)}`).join("\n") : "No areas flagged this week.";
  return "Ask about: flagged states, any city (e.g. Kanpur, Panaji), any disease (e.g. Dengue, Nipah), hospital data submission, or security.";
}
function aiOpen() {
  const p = $("aip"), o = p.classList.contains("hide");
  p.classList.toggle("hide", !o); $("aib").setAttribute("aria-expanded", String(o));
  if (o) {
    if (!$("aim").children.length) {
      aiMsg("a", `Offline AarogyaNet Assistant ready. Tracks ${N} states/UTs, ${TOTAL_CITIES} cities, and ${DISEASES.length} diseases (simulated data).`);
      $("aic").innerHTML = ["Which areas need review?","Tell me about Dengue","How do hospitals send data?","Tell me about Kanpur"].map(t => `<button onclick="aiSend(this.textContent)">${esc(t)}</button>`).join("");
    }
    $("aiq").focus();
  }
}
function aiMsg(r, t) { const d = document.createElement("div"); d.className = "mb " + r; d.textContent = t; $("aim").appendChild(d); $("aim").scrollTop = 1e9; return d; }
function aiSend(t) { const inp = $("aiq"), q = (typeof t === "string" ? t : inp.value).trim(); if (!q) return; inp.value = ""; aiMsg("u", q); aiMsg("a", localAns(q)); }

/* =========================================================
   NAVIGATION & RENDER LOOP
   ========================================================= */
const PAGE_META = {
  dat: ["Data Ingestion", "Hospital Data Feed (ABDM/IHIP/CSV/SMS) & anonymized file validation"],
  ov:  ["Signal Monitoring", "Spotting unusual health trends early, so teams can act sooner"],
  cl:  ["Cluster & Risk Analysis", "Spatial clustering, relative risk score, data coverage & safeguards"],
  inv: ["Investigation Workspace", "Evidence, timelines, cities, weighted symptom checker & 18-disease library"],
  scn: ["Response Planning", "What-if assumptions, capacity curves & estimated resource needs"],
  src: ["Research, Data & References", "Proposed public-health sources & IDSP reporting form mapping"]
};
function setDatSub(s) { datSub = s; $("dat-hosp").classList.toggle("hide", s !== "hosp"); $("dat-csv").classList.toggle("hide", s !== "csv"); $("dsub-hosp").classList.toggle("on", s === "hosp"); $("dsub-csv").classList.toggle("on", s === "csv"); if (s === "hosp") renderHospitalHub(); }
function setInvSub(s) { invSub = s; $("inv-ev").classList.toggle("hide", s !== "ev"); $("inv-dis").classList.toggle("hide", s !== "dis"); $("isub-ev").classList.toggle("on", s === "ev"); $("isub-dis").classList.toggle("on", s === "dis"); if (s === "dis") renderDiseasesTab(); }
function setWk(w) { wk = w; $("wk").value = w + 1; draw(); }
function play() {
  if (timer) { clearInterval(timer); timer = null; $("pl").textContent = "▶ Replay"; return; }
  $("pl").textContent = "❚❚ Pause"; setWk(0);
  timer = setInterval(() => { if (wk >= W - 1) { clearInterval(timer); timer = null; $("pl").textContent = "▶ Replay"; return; } setWk(wk + 1); }, 850);
}
function regen() { gen_n++; gen(7 + gen_n * 13, mode); rev = {}; scn.i = 0; logAudit("Generated new synthetic dataset"); draw(); }
function pick(a) { sel = a; gsc = a; cf = 0; draw(); }
function go(t) {
  tab = t;
  ["dat","ov","cl","inv","scn","src"].forEach(k => $(k).classList.toggle("hide", k !== t));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  const m = PAGE_META[t] || PAGE_META.ov;
  $("pageTitle").textContent = m[0];
  $("pageSub").textContent = `${m[1]} · 28 states, 8 UTs · ${TOTAL_CITIES} cities`;
  if (t === "ov") size3();
  if (t === "dat" && datSub === "hosp") renderHospitalHub();
  if (t === "cl") renderClusterPanel();
  if (t === "inv" && invSub === "dis") renderDiseasesTab();
  draw();
}

function draw() {
  if ($("cityTotalHdr")) $("cityTotalHdr").textContent = TOTAL_CITIES;
  $("wl").textContent = "Week " + (wk + 1);
  const fl = flagged(wk);
  let sig = 0; for (let a = 0; a < N; a++) for (let i = 0; i < 3; i++) if ((z(a, i, wk) || 0) >= 3) sig++;
  $("kpi").innerHTML =
    `<div class="kpi" style="--kc:var(--teal)"><b>${sig}</b><span>Active signals (≥ 3 SD)</span></div>` +
    `<div class="kpi" style="--kc:var(--amber)"><b>${clusters(wk)}</b><span>Clusters to review</span></div>` +
    `<div class="kpi" style="--kc:var(--red)"><b>${fl.length} / ${N}</b><span>Areas flagged (of 36)</span></div>` +
    `<div class="kpi" style="--kc:var(--blue)"><b>${TOTAL_CITIES}</b><span>Major cities tracked</span></div>`;

  $("map").innerHTML = [...Array(N).keys()].map(a => {
    const s = score(a, wk), l = lvl(s);
    const bg = l >= 0 ? `background:rgba(${rgb(l)},${(0.14 + Math.min(s, 8) / 8 * 0.56).toFixed(2)})` : "";
    return `<button class="tile lv${l} ${a === sel ? "sel" : ""} ${l < 0 ? "gap" : ""}" style="grid-column:${SE[a][2] + 1};grid-row:${SE[a][3] + 1};${bg}" onclick="pick(${a});go('inv')" aria-label="${esc(name(a))}"><small>${esc(SE[a][1])}</small><b>${s == null ? "–" : s.toFixed(1)}</b></button>`;
  }).join("");

  upd3();
  const al = fl.slice().sort((x, y) => score(y, wk) - score(x, wk));
  $("al").innerHTML = al.length
    ? al.map(a => {
        let bi = 0; for (let i = 1; i < 3; i++) if ((z(a, i, wk) || 0) > (z(a, bi, wk) || 0)) bi = i;
        const pct = pctVsBase(a, bi), l = lvl(score(a, wk));
        return `<button class="al lv${l}" onclick="pick(${a});go('inv')"><span><b>${esc(name(a))}</b> <small style="color:var(--mut)">(${SH[a][1].length} cities)</small><br><small style="color:var(--mut)">${esc(IND[bi])} ${pct >= 0 ? "+" : ""}${pct}% vs normal${rev[a] ? " · " + (rev[a] === "v" ? "verification requested" : "dismissed") : ""}</small></span><span class="chip c${l}">${l === 2 ? "ELEVATED" : "WATCH"}</span></button>`;
      }).join("")
    : `<p class="hint">No areas exceed watch threshold in Week ${wk + 1}.</p>`;

  $("ss").innerHTML = [...Array(N).keys()].map(a => `<option value="${a}" ${a === sel ? "selected" : ""}>${esc(name(a))} (${SH[a][1].length} cities)</option>`).join("");
  const s = score(sel, wk), l = lvl(s);
  $("it").textContent = `${name(sel)} · ${l < 0 ? "no data" : l === 2 ? "elevated signal" : l === 1 ? "watch" : "normal"}`;
  $("ch").innerHTML = [0, 1, 2].map(i => chart(sel, i)).join("");
  $("bars").innerHTML = [0, 1, 2].map(i => { const q = z(sel, i, wk); return `<div><span>${esc(IND[i])}</span><em><i style="width:${q == null ? 0 : Math.min(Math.max(q, 0), 12) / 12 * 100}%;background:${["#D97F2B","#1F5D99","#0E7C86"][i]}"></i></em><b>${q == null ? "n/a" : q.toFixed(1) + " SD"}</b></div>`; }).join("");
  let st = 0; for (let k = wk; k >= 0; k--) { if (lvl(score(sel, k)) >= 1) st = k; else break; }
  const gap = D[sel].some(r => r[wk] == null), nbf = nb(sel).filter(x => lvl(score(x, wk)) >= 1).map(name);
  $("dt").innerHTML = `<dt>Indicator change</dt><dd>${[0,1,2].map(i => `${esc(IND[i].split(" ")[0])} ${pctVsBase(sel,i) >= 0 ? "+" : ""}${pctVsBase(sel,i)}%`).join(" · ")}</dd><dt>Location</dt><dd>${esc(name(sel))}${nbf.length ? "; nearby flagged: " + esc(nbf.join(", ")) : ""}</dd><dt>Time window</dt><dd>${l >= 1 ? `Week ${st + 1} to Week ${wk + 1}` : "No active signal"}</dd><dt>Baseline</dt><dd>Mean &amp; SD of Weeks 1–8</dd><dt>Confidence / quality</dt><dd>${l >= 1 ? conf(sel, wk) : "–"}${gap ? " · missing data this week" : ""}</dd>`;
  $("rv").innerHTML = `<button class="p" onclick="rev[sel]='v';logAudit('Requested verification: ${esc(SE[sel][1])}');draw()">Request field verification</button> <button onclick="rev[sel]='d';logAudit('Dismissed signal: ${esc(SE[sel][1])}');draw()">Dismiss as noise</button><p class="hint">${rev[sel] ? "Status: " + (rev[sel] === "v" ? "Verification requested" : "Dismissed as noise") : "Human-in-the-loop: an authorized officer decides."}</p>`;

  $("tix").innerHTML = IND.map((n, i) => `<option value="${i}" ${i === ti ? "selected" : ""}>${esc(n)}</option>`).join("");
  let miss = 0; D.forEach(r => r.forEach(arr => arr.forEach(v => { if (v == null) miss++; })));
  $("dq").textContent = miss ? `${miss} missing cell(s) flagged` : "No missing values";
  $("tbl").innerHTML = "<table><tr><th>State / UT</th>" + [...Array(W).keys()].map(k => `<th ${k === wk ? 'style="color:var(--teal)"' : ""}>W${k + 1}</th>`).join("") + "</tr>" + [...Array(N).keys()].map(a => `<tr><td>${esc(name(a))}</td>` + D[a][ti].map((v, k) => { const q = z(a, ti, k), op = q != null && q > 0 && k > 7 ? Math.min(q, 8) / 8 * 0.45 : 0; return `<td style="${op ? `background:rgba(184,66,57,${op.toFixed(2)});` : ""}${k > wk ? "opacity:.4" : ""}">${v == null ? "–" : v}</td>`; }).join("") + "</tr>").join("") + "</table>";

  const ph = pwHTML(); $("pw").innerHTML = ph; $("pw2").innerHTML = ph;
  $("ag").innerHTML = allg();
  $("gsc").innerHTML = `<option value="-1" ${gsc < 0 ? "selected" : ""}>India total (${N} states &amp; UTs)</option>` + [...Array(N).keys()].map(a => `<option value="${a}" ${a === gsc ? "selected" : ""}>${esc(name(a))}</option>`).join("");
  $("sp").innerHTML = spHTML();
  renderCityDir();
  if (tab === "cl") renderClusterPanel();
  if (tab === "inv" && invSub === "dis") renderDiseasesTab();
  if (tab === "dat" && datSub === "hosp") renderHospitalHub();
  scn();
}

function scn() {
  const f = flagged(wk); let H = 0, H2 = 0;
  f.forEach(a => { H += last(a, 1, wk) || 0; H2 += last(a, 1, Math.max(wk - 2, 0)) || 0; });
  const g0 = H2 > 0 && H > H2 ? Math.min(0.5, Math.sqrt(H / H2) - 1) : 0.1;
  if (!scn.i && H > 0) { scn.i = 1; $("g").value = Math.round(g0 * 100); const mx = Math.max(100, Math.ceil(H * 4 / 100) * 100); $("c").max = mx; $("c").step = Math.max(1, Math.round(mx / 200)); $("c").value = Math.round(H * 1.5); }
  const g = $("g").value / 100, e = $("e").value / 100, cap = +$("c").value;
  $("gv").textContent = Math.round(g * 100) + "%"; $("ev").textContent = Math.round(e * 100) + "%"; $("cv").textContent = fmt(cap);
  $("sc0").textContent = f.length ? `Flagged areas: ${f.map(name).join(", ")}. Current hospital patients (P): ~${fmt(H)}/week.` : "No areas flagged this week.";
  const t = [0,1,2,3,4,5,6], a = t.map(k => H * Math.pow(1 + g, k)), b = t.map(k => H * Math.pow(1 + g * (1 - e), k));
  const mx = Math.max(...a, cap, 1) * 1.1, w = 360, h = 175, p = 26, X = k => p + k * (w - 2 * p) / 6, Y = v => h - p - v / mx * (h - 2 * p), pa = arr => arr.map((v, k) => (k ? "L" : "M") + X(k).toFixed(1) + " " + Y(v).toFixed(1)).join("");
  const ex = a.findIndex(v => v > cap), ex2 = b.findIndex(v => v > cap);
  $("so").innerHTML = `<svg viewBox="0 0 ${w} ${h}"><line x1="${p}" x2="${w - p}" y1="${Y(cap)}" y2="${Y(cap)}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${p + 3}" y="${Y(cap) - 4}" font-size="9.5" fill="#52667A">capacity (${fmt(cap)})</text><path d="${pa(a)}" fill="none" stroke="#B84239" stroke-width="2.5"/><path d="${pa(b)}" fill="none" stroke="#0E7C86" stroke-width="2.5"/>${t.map(k => `<text x="${X(k)}" y="${h - 7}" font-size="9.5" text-anchor="middle" fill="#52667A">${k ? "+" + k + "w" : "now"}</text>`).join("")}</svg><div class="legend"><span><i style="background:#B84239"></i>No action</span><span><i style="background:#0E7C86"></i>With response</span></div><p style="margin:8px 0 0;font-size:12.5px">${f.length ? `No action: <b>${ex < 0 ? "within capacity" : "passes capacity ~week +" + ex}</b>. With response: <b>${ex2 < 0 ? "within capacity" : "passes capacity ~week +" + ex2}</b>.` : ""}</p><p class="hint">Rough what-if estimate (not a clinical or epidemiological forecast).</p>`;
  $("rs").innerHTML = rsHTML(f, +$("hz").value, e);
}

/* File inputs & Keyboard */
$("cf").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) { msg("Max file size is 2 MB."); e.target.value = ""; return; } const r = new FileReader(); r.onload = () => { $("csv").value = r.result; loadText(r.result); }; r.readAsText(f); e.target.value = ""; });
$("ef").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; if (f.size > 4 * 1024 * 1024) { $("decMsg").className = "status-msg er"; $("decMsg").textContent = "Max file size is 4 MB."; e.target.value = ""; return; } const r = new FileReader(); r.onload = () => { $("decIn").value = r.result; $("decMsg").className = "status-msg ok"; $("decMsg").textContent = "Encrypted file loaded."; }; r.readAsText(f); e.target.value = ""; });
document.addEventListener("keydown", e => { if (e.key === "Enter" && document.activeElement === $("aiq")) aiSend(); });

/* Initialize */
gen(7, 0);
initAnonCases();
initHospitalFeed();
build3D();
renderSecAudit();
logAudit("Initialized AarogyaNet workspace (awaiting authorized role)");
go("ov");
