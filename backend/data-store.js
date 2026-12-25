"use strict";
/**
 * AarogyaNet India — Backend Data Store & Anomaly Engine
 * Zero dependencies. Covers all 28 states & 8 UTs (36) and 231 major cities.
 * Reuses the exact seeded synthetic generator and city list from ../frontend/data.js
 * when run inside the repository.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const DATA_PATH = path.join(__dirname, "..", "frontend", "data.js");

function loadCatalog() {
  const code = fs.readFileSync(DATA_PATH, "utf8");
  const sandbox = { moduleExports: null };
  vm.createContext(sandbox);
  vm.runInContext(
    code +
      "\nmoduleExports = { SE, SH, TOTAL_CITIES, ALL_CITIES, IND, WT, N, W, REG, RN, LN, NB, ANOM, ANOM2 };",
    sandbox
  );
  return sandbox.moduleExports;
}

const CAT = loadCatalog();

const PII_RULES = [
  { id: "email", label: "Email address", re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { id: "phone", label: "Indian mobile / phone", re: /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g },
  { id: "aadhaar", label: "Aadhaar-like 12-digit ID", re: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { id: "pan", label: "PAN-like ID", re: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { id: "gh_tok", label: "GitHub token", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g },
  { id: "api_key", label: "API / secret key", re: /\b(?:sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})\b/g },
  { id: "win_path", label: "Local Windows user path", re: /[A-Za-z]:\\Users\\[^\\\s"']+/gi },
  { id: "ipv4", label: "IPv4 address", re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g }
];

function createStore(initialSeed = 7) {
  let reviews = {}; // { stateCode: { status: "v"|"d", updatedAt: ISOString } }

  function generate(seedVal = initialSeed, mode = 0) {
    let s = Math.max(1, Number(seedVal) | 0);
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const AN = mode ? CAT.ANOM2 : CAT.ANOM;
    const D = [];
    for (let a = 0; a < CAT.N; a++) {
      const P = CAT.SE[a][4];
      const b = [P * 18 * (0.8 + rnd() * 0.4), P * 4.5 * (0.8 + rnd() * 0.4), P * 1.2 * (0.8 + rnd() * 0.4)];
      const r = [];
      for (let i = 0; i < 3; i++) {
        const arr = [];
        for (let w = 0; w < CAT.W; w++) {
          let v = b[i] * (1 + (rnd() - 0.5) * 0.16);
          const g = AN[a];
          if (g) v *= 1 + g[0] * Math.max(0, w - g[2] - g[1][i]);
          if (!mode && a === 14 && w === 9 && i === 0) v *= 1.75;
          arr.push(a === 21 && w === 11 ? null : Math.round(v * 10) / 10);
        }
        r.push(arr);
      }
      D.push(r);
    }
    const ST = D.map(r =>
      r.map(arr => {
        const x = arr.slice(0, 8).filter(v => v != null && Number.isFinite(v));
        const m = x.length ? x.reduce((p, c) => p + c, 0) / x.length : 0;
        const sd = x.length ? Math.sqrt(x.reduce((p, c) => p + (c - m) ** 2, 0) / x.length) : 1;
        return { m, sd: Math.max(sd, m * 0.03, 0.05) };
      })
    );
    return { D, ST };
  }

  let dataset = generate(initialSeed, 0);
  let activeMode = 0;

  function ensureMode(mode) {
    const m = Number(mode) ? 1 : 0;
    if (m !== activeMode) {
      activeMode = m;
      dataset = generate(initialSeed, activeMode);
    }
  }

  const last = (a, i, w) => {
    for (let k = w; k >= 0; k--) {
      if (dataset.D[a][i][k] != null) return dataset.D[a][i][k];
    }
    return 0;
  };
  const z = (a, i, w) => {
    const v = dataset.D[a][i][w];
    return v == null ? null : (v - dataset.ST[a][i].m) / dataset.ST[a][i].sd;
  };
  const score = (a, w) => {
    let s = 0, n = 0;
    for (let i = 0; i < 3; i++) {
      const q = z(a, i, w);
      if (q != null) { s += CAT.WT[i] * Math.min(Math.max(q, 0), 12); n += CAT.WT[i]; }
    }
    return n ? s / n : null;
  };
  const lvl = s => (s == null ? -1 : s >= 5 ? 2 : s >= 2.5 ? 1 : 0);

  return {
    meta() {
      return {
        app: "AarogyaNet India",
        statesAndUTs: CAT.N,
        totalCities: CAT.TOTAL_CITIES,
        weeks: CAT.W,
        simulated: true
      };
    },

    listStates(week = 12, mode = 0) {
      ensureMode(mode);
      const w = Math.min(Math.max((Number(week) || 12) - 1, 0), CAT.W - 1);
      return CAT.SE.map((s, a) => {
        const sc = score(a, w);
        const lv = lvl(sc);
        return {
          index: a,
          name: s[0],
          code: s[1],
          region: CAT.RN[CAT.REG[a]],
          capital: CAT.SH[a][0],
          cityCount: CAT.SH[a][1].length,
          week: w + 1,
          score: sc == null ? null : Number(sc.toFixed(2)),
          level: lv < 0 ? "missing" : ["normal", "watch", "alert"][lv],
          symptomReports: Math.round(last(a, 0, w)),
          patients: Math.round(last(a, 1, w)),
          labReports: Math.round(last(a, 2, w)),
          review: reviews[s[1]] || null
        };
      });
    },

    listCities({ q = "", state = "", week = 12, mode = 0 } = {}) {
      ensureMode(mode);
      const w = Math.min(Math.max((Number(week) || 12) - 1, 0), CAT.W - 1);
      const query = String(q || "").trim().toLowerCase();
      const stFilter = String(state || "").trim().toUpperCase();
      return CAT.ALL_CITIES.filter(c => {
        if (stFilter && c.code !== stFilter) return false;
        if (!query) return true;
        return (
          c.city.toLowerCase().includes(query) ||
          c.state.toLowerCase().includes(query) ||
          c.code.toLowerCase() === query ||
          c.hosps.some(h => h.toLowerCase().includes(query))
        );
      }).map(c => {
        const symptomReports = Math.round(last(c.a, 0, w) * c.share);
        const patients = Math.round(last(c.a, 1, w) * c.share);
        const labReports = Math.round(last(c.a, 2, w) * c.share);
        return {
          city: c.city,
          state: c.state,
          code: c.code,
          week: w + 1,
          symptomReports,
          patients,
          labReports,
          totalReports: symptomReports + patients + labReports,
          hospitals: c.hosps
        };
      });
    },

    getAlerts(week = 12, mode = 0) {
      return this.listStates(week, mode)
        .filter(s => s.level === "watch" || s.level === "alert")
        .sort((a, b) => (b.score || 0) - (a.score || 0));
    },

    setReview(stateCode, status) {
      const code = String(stateCode || "").trim().toUpperCase();
      const found = CAT.SE.find(s => s[1] === code);
      if (!found) return { error: "Unknown state/UT code." };
      if (!["v", "d"].includes(status)) return { error: "Status must be 'v' (verify) or 'd' (dismiss)." };
      reviews[code] = { status, updatedAt: new Date().toISOString() };
      return { ok: true, state: found[0], code, review: reviews[code] };
    },

    scanPii(text) {
      const hits = [];
      for (const r of PII_RULES) {
        const m = String(text || "").match(r.re);
        if (m && m.length) hits.push({ type: r.id, label: r.label, count: m.length });
      }
      return { clean: hits.length === 0, findings: hits };
    }
  };
}

module.exports = { createStore };
