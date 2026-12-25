"use strict";
/**
 * AarogyaNet India — Backend Data Store, Disease Knowledge Base & Hospital Ingestion
 * Zero dependencies. Covers all 28 states & 8 UTs (36), 231 major cities, and 18 diseases.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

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

const DISEASES = [
  { code:"DENV", name:"Dengue Fever", cat:"Viral", trans:"Vector-borne (Aedes)", sev:"High", inc:"4–10 days", syms:["High fever","Severe headache","Eye pain","Joint pain","Muscle pain","Skin rash","Nausea / vomiting","Fatigue"], lab:"NS1 Antigen / IgM ELISA" },
  { code:"MAL", name:"Malaria", cat:"Parasitic", trans:"Vector-borne (Anopheles)", sev:"High", inc:"7–30 days", syms:["High fever","Chills / shivering","Sweating","Headache","Nausea / vomiting","Fatigue","Body ache"], lab:"RDT / Blood Smear" },
  { code:"CHIK", name:"Chikungunya", cat:"Viral", trans:"Vector-borne (Aedes)", sev:"Moderate", inc:"3–7 days", syms:["High fever","Joint pain","Muscle pain","Headache","Skin rash","Fatigue","Joint swelling"], lab:"CHIKV IgM ELISA / RT-PCR" },
  { code:"COV", name:"COVID-19 (SARS-CoV-2)", cat:"Viral", trans:"Airborne / Droplet", sev:"High", inc:"2–14 days", syms:["Fever","Dry cough","Sore throat","Breathing difficulty","Fatigue","Loss of taste / smell","Headache","Body ache"], lab:"RT-PCR / RAT" },
  { code:"FLU", name:"Seasonal Influenza (A/B)", cat:"Viral", trans:"Respiratory droplet", sev:"Moderate", inc:"1–4 days", syms:["Fever","Cough","Sore throat","Runny nose","Headache","Body ache","Chills / shivering","Fatigue"], lab:"RT-PCR (Influenza panel)" },
  { code:"H1N1", name:"Swine Flu (H1N1 pdm09)", cat:"Viral", trans:"Respiratory droplet", sev:"High", inc:"1–4 days", syms:["High fever","Cough","Sore throat","Runny nose","Breathing difficulty","Body ache","Chills / shivering","Nausea / vomiting"], lab:"Real-time RT-PCR (H1N1)" },
  { code:"TB", name:"Tuberculosis (TB)", cat:"Bacterial", trans:"Airborne", sev:"High", inc:"Weeks–months", syms:["Persistent cough (2+ wks)","Night sweats","Weight loss","Low-grade fever","Fatigue","Chest pain","Coughing blood"], lab:"CBNAAT / GeneXpert / AFB Smear" },
  { code:"TYP", name:"Typhoid Fever", cat:"Bacterial", trans:"Water / Food-borne", sev:"Moderate", inc:"6–30 days", syms:["High fever","Headache","Abdominal pain","Fatigue","Loss of appetite","Nausea / vomiting","Diarrhoea","Skin rash"], lab:"Blood Culture / Typhidot IgM" },
  { code:"CHOL", name:"Cholera / Acute Diarrhoea", cat:"Bacterial", trans:"Water / Food-borne", sev:"High", inc:"12 hrs–5 days", syms:["Watery diarrhoea","Nausea / vomiting","Dehydration","Abdominal cramps","Fatigue","Rapid pulse"], lab:"Stool Culture / Rapid Dipstick" },
  { code:"HEP", name:"Hepatitis A & E", cat:"Viral", trans:"Water / Food-borne", sev:"Moderate", inc:"15–50 days", syms:["Jaundice (yellow eyes)","Dark urine","Fatigue","Nausea / vomiting","Abdominal pain","Loss of appetite","Low-grade fever"], lab:"Anti-HAV / Anti-HEV IgM ELISA" },
  { code:"JE", name:"Japanese Encephalitis (JE)", cat:"Viral", trans:"Vector-borne (Culex)", sev:"High", inc:"5–15 days", syms:["High fever","Severe headache","Neck stiffness","Seizures","Confusion / altered sensorium","Nausea / vomiting"], lab:"CSF / Serum JE IgM ELISA" },
  { code:"LEP", name:"Leptospirosis", cat:"Bacterial", trans:"Flood water / Zoonotic", sev:"High", inc:"2–30 days", syms:["High fever","Severe headache","Muscle pain","Red eyes","Chills / shivering","Jaundice (yellow eyes)","Nausea / vomiting"], lab:"IgM ELISA / MAT / PCR" },
  { code:"MSL", name:"Measles", cat:"Viral", trans:"Airborne / Droplet", sev:"High", inc:"7–21 days", syms:["High fever","Skin rash","Cough","Runny nose","Red eyes","Sore throat","Fatigue"], lab:"Measles IgM ELISA / PCR" },
  { code:"RSV", name:"RSV Infection", cat:"Viral", trans:"Respiratory droplet", sev:"Moderate", inc:"2–8 days", syms:["Runny nose","Cough","Breathing difficulty","Wheezing","Fever","Loss of appetite","Fatigue"], lab:"Multiplex RT-PCR / Rapid Antigen" },
  { code:"NIP", name:"Nipah Virus (High-Alert)", cat:"Viral", trans:"Zoonotic / Droplet", sev:"High", inc:"4–14 days", syms:["High fever","Severe headache","Drowsiness","Confusion / altered sensorium","Cough","Breathing difficulty","Seizures","Sore throat"], lab:"BSL-3/4 RT-PCR (NIV Pune / VRDL)" },
  { code:"RAB", name:"Rabies (Suspected Exposure)", cat:"Viral", trans:"Zoonotic (bite/scratch)", sev:"High", inc:"20–90 days", syms:["Fever","Headache","Tingling at bite site","Confusion / altered sensorium","Difficulty swallowing","Hydrophobia / agitation"], lab:"Clinical exposure + ref. lab PCR" },
  { code:"ZIK", name:"Zika Virus", cat:"Viral", trans:"Vector-borne (Aedes)", sev:"Moderate", inc:"3–14 days", syms:["Low-grade fever","Skin rash","Joint pain","Red eyes","Headache","Muscle pain"], lab:"ZIKV RT-PCR" },
  { code:"SCR", name:"Scrub Typhus", cat:"Bacterial", trans:"Vector-borne (mite)", sev:"High", inc:"6–21 days", syms:["High fever","Headache","Body ache","Skin rash","Eschar (dark scab spot)","Chills / shivering","Fatigue"], lab:"Scrub Typhus IgM ELISA / PCR" }
];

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
  const reviews = {};
  const hospitalFeed = [];
  const anonCases = [];
  const auditLog = [];
  const addAudit = (actor, action) => {
    auditLog.unshift({ ts: new Date().toISOString(), actor: String(actor || "system"), action });
    if (auditLog.length > 200) auditLog.length = 200;
  };

  function generate(seedVal = initialSeed, mode = 0) {
    let s = Math.max(1, Number(seedVal) | 0);
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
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
    if (m !== activeMode) { activeMode = m; dataset = generate(initialSeed, activeMode); }
  }
  const last = (a, i, w) => { for (let k = w; k >= 0; k--) if (dataset.D[a][i][k] != null) return dataset.D[a][i][k]; return 0; };
  const z = (a, i, w) => { const v = dataset.D[a][i][w]; return v == null ? null : (v - dataset.ST[a][i].m) / dataset.ST[a][i].sd; };
  const score = (a, w) => {
    let s = 0, n = 0;
    for (let i = 0; i < 3; i++) { const q = z(a, i, w); if (q != null) { s += CAT.WT[i] * Math.min(Math.max(q, 0), 12); n += CAT.WT[i]; } }
    return n ? s / n : null;
  };
  const lvl = s => (s == null ? -1 : s >= 5 ? 2 : s >= 2.5 ? 1 : 0);

  return {
    meta() {
      return { app: "AarogyaNet India", statesAndUTs: CAT.N, totalCities: CAT.TOTAL_CITIES, diseases: DISEASES.length, weeks: CAT.W, simulated: true };
    },
    listStates(week = 12, mode = 0) {
      ensureMode(mode);
      const w = Math.min(Math.max((Number(week) || 12) - 1, 0), CAT.W - 1);
      return CAT.SE.map((s, a) => {
        const sc = score(a, w), lv = lvl(sc);
        return {
          index: a, name: s[0], code: s[1], region: CAT.RN[CAT.REG[a]], capital: CAT.SH[a][0], cityCount: CAT.SH[a][1].length,
          week: w + 1, score: sc == null ? null : Number(sc.toFixed(2)), level: lv < 0 ? "missing" : ["normal", "watch", "alert"][lv],
          symptomReports: Math.round(last(a, 0, w)), patients: Math.round(last(a, 1, w)), labReports: Math.round(last(a, 2, w)),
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
        return c.city.toLowerCase().includes(query) || c.state.toLowerCase().includes(query) || c.code.toLowerCase() === query || c.hosps.some(h => h.toLowerCase().includes(query));
      }).map(c => {
        const s = Math.round(last(c.a, 0, w) * c.share), p = Math.round(last(c.a, 1, w) * c.share), l = Math.round(last(c.a, 2, w) * c.share);
        return { city: c.city, state: c.state, code: c.code, week: w + 1, symptomReports: s, patients: p, labReports: l, totalReports: s + p + l, hospitals: c.hosps };
      });
    },
    getAlerts(week = 12, mode = 0) {
      return this.listStates(week, mode).filter(s => s.level === "watch" || s.level === "alert").sort((a, b) => (b.score || 0) - (a.score || 0));
    },
    listDiseases({ q = "", cat = "", symptom = "" } = {}) {
      const query = String(q || "").trim().toLowerCase();
      const cFilter = String(cat || "").trim().toLowerCase();
      const symList = String(symptom || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
      let list = DISEASES.filter(d => {
        if (cFilter && d.cat.toLowerCase() !== cFilter) return false;
        if (query && ![d.name, d.code, d.cat, d.syms.join(" "), d.lab].join(" ").toLowerCase().includes(query)) return false;
        return true;
      });
      if (symList.length) {
        list = list.map(d => {
          const matched = d.syms.filter(s => symList.some(qSym => s.toLowerCase().includes(qSym)));
          return { ...d, matchedSymptoms: matched, matchCount: matched.length };
        }).filter(d => d.matchCount > 0).sort((a, b) => b.matchCount - a.matchCount);
      }
      return list;
    },
    listCases({ state = "", disease = "" } = {}) {
      const st = String(state || "").trim().toUpperCase();
      const dc = String(disease || "").trim().toUpperCase();
      return anonCases.filter(c => (!st || c.code === st) && (!dc || c.dCode === dc));
    },
    scanPii(text) {
      const hits = [];
      for (const r of PII_RULES) {
        const m = String(text || "").match(r.re);
        if (m && m.length) hits.push({ type: r.id, label: r.label, count: m.length });
      }
      return { clean: hits.length === 0, findings: hits };
    },
    submitHospitalFeed(payload = {}) {
      const fac = payload.facility || {};
      const stCode = String(fac.state_code || "").trim().toUpperCase();
      const a = CAT.SE.findIndex(s => s[1] === stCode);
      if (a < 0) return { error: "Invalid facility.state_code." };
      const weekNum = Number(payload.reporting_week);
      if (!Number.isInteger(weekNum) || weekNum < 1 || weekNum > CAT.W) return { error: "reporting_week must be 1–12." };
      const counts = payload.counts || {};
      const sAdd = Number(counts.S_symptom_reports) || 0;
      const pAdd = Number(counts.P_hospital_patients) || 0;
      const lAdd = Number(counts.L_lab_confirmed) || 0;
      if (sAdd < 0 || pAdd < 0 || lAdd < 0) return { error: "Counts must be >= 0." };
      const syms = Array.isArray(payload.visible_symptoms) ? payload.visible_symptoms.map(String) : [];
      const pii = this.scanPii([fac.name, fac.city, syms.join(", ")].join(" "));
      if (!pii.clean) return { error: "Rejected by PII Guard: remove personal identifiers.", findings: pii.findings };

      const w = weekNum - 1;
      dataset.D[a][0][w] = Math.round(((dataset.D[a][0][w] || 0) + sAdd) * 10) / 10;
      dataset.D[a][1][w] = Math.round(((dataset.D[a][1][w] || 0) + pAdd) * 10) / 10;
      dataset.D[a][2][w] = Math.round(((dataset.D[a][2][w] || 0) + lAdd) * 10) / 10;

      const receiptHash = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
      const entry = {
        ts: new Date().toISOString(),
        facility_id: String(fac.facility_id || `IN-${stCode}-H01`),
        name: String(fac.name || "Unknown Facility"),
        city: String(fac.city || CAT.SH[a][0]),
        state_code: stCode,
        channel: String(payload.channel || "API"),
        disease_code: String(payload.disease_code || "UNSPEC"),
        counts: { S: sAdd, P: pAdd, L: lAdd },
        sha256: receiptHash
      };
      hospitalFeed.unshift(entry);
      if (pAdd > 0) {
        anonCases.unshift({
          id: `SYN-${stCode}-${String(500 + anonCases.length).padStart(3, "0")}`,
          code: stCode, city: entry.city, hosp: entry.name,
          dCode: entry.disease_code, syms, week: weekNum, stage: lAdd > 0 ? "L" : "P"
        });
      }
      addAudit(entry.facility_id, `Hospital feed synced (+${sAdd} S / +${pAdd} P / +${lAdd} L)`);
      return { ok: true, receiptHash, entry };
    },
    getHospitalFeed() {
      return hospitalFeed.slice(0, 50);
    },
    getAuditLog() {
      return auditLog.slice(0, 100);
    },
    setReview(stateCode, status, actor = "authority") {
      const code = String(stateCode || "").trim().toUpperCase();
      const found = CAT.SE.find(s => s[1] === code);
      if (!found) return { error: "Unknown state/UT code." };
      if (!["v", "d"].includes(status)) return { error: "Status must be 'v' (verify) or 'd' (dismiss)." };
      reviews[code] = { status, updatedAt: new Date().toISOString() };
      addAudit(actor, `Review set for ${code}: ${status === "v" ? "verification_requested" : "dismissed"}`);
      return { ok: true, state: found[0], code, review: reviews[code] };
    }
  };
}

module.exports = { createStore };
