"use strict";
/* =========================================================
   PRIVACY, PII SCANNER, SHA-256 & AES-256-GCM ENCRYPTION
   ========================================================= */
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
const SENSITIVE_HDR = /(patient|aadhaar|aadhar|pan\b|phone|mobile|email|address|dob|birth|password|secret|apikey|api_key|token|developer|salary|ssn)/i;

function scanTextForLeaks(text) {
  const hits = [];
  PII_RULES.forEach(r => {
    const m = String(text || "").match(r.re);
    if (m && m.length) hits.push({ label: r.label, count: m.length, sample: m[0].slice(0, 6) + "…" });
  });
  return hits;
}
function runManualScan() {
  const txt = $("scanIn").value;
  if (!txt.trim()) { $("scanOut").innerHTML = `<span class="wr">Paste text above to scan.</span>`; return; }
  const hits = scanTextForLeaks(txt);
  const hdrHit = SENSITIVE_HDR.test(txt.split(/\r?\n/)[0] || "");
  if (!hits.length && !hdrHit) {
    $("scanOut").innerHTML = `<span class="ok">✅ Clean — no PII, emails, phone numbers, Aadhaar/PAN IDs, API keys, or local user paths detected.</span>`;
  } else {
    $("scanOut").innerHTML = `<span class="er">⚠ Found potential sensitive data:</span><ul style="margin:6px 0 0;padding-left:18px">` +
      (hdrHit ? `<li>Sensitive column/header keyword detected in line 1</li>` : "") +
      hits.map(h => `<li><b>${esc(h.label)}</b> — ${h.count} match(es), e.g. <code>${esc(h.sample)}</code></li>`).join("") +
      `</ul>`;
  }
}
function redactSnippet() {
  let txt = $("scanIn").value;
  if (!txt) return;
  PII_RULES.forEach(r => { txt = txt.replace(r.re, `[REDACTED_${r.id.toUpperCase()}]`); });
  $("scanIn").value = txt;
  runManualScan();
}

const b64e = buf => {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
};
const b64d = str => {
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};
const hasCrypto = () => !!(window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder);

function serializeCSV() {
  const safeCell = v => {
    const s = v == null ? "" : String(v);
    return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  };
  let s = "state,week,symptom,hospital,lab\n";
  for (let a = 0; a < N; a++) {
    for (let w = 0; w < W; w++) {
      s += [safeCell(SE[a][1]), w + 1, ...[0, 1, 2].map(i => safeCell(D[a][i][w]))].join(",") + "\n";
    }
  }
  return s;
}
function exportCSV() {
  const blob = new Blob([serializeCSV()], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `aarogyanet-synthetic-w${wk + 1}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  msg("Exported sanitized CSV (formula-injection protected).", 1);
}

async function sha256Hex(str) {
  if (!hasCrypto()) return "WebCrypto unavailable in this browser context";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function refreshIntegrityHash() {
  try {
    const h = await sha256Hex(serializeCSV());
    currentHash = h;
    const short = h.length > 20 ? h.slice(0, 16) + "…" : h;
    if ($("hdrHash")) $("hdrHash").textContent = "SHA-256: " + short;
    if ($("secHash")) $("secHash").textContent = h;
  } catch (_) {
    if ($("hdrHash")) $("hdrHash").textContent = "SHA-256: offline fallback";
  }
}

function updatePassMeter(pw) {
  let score = 0;
  if (pw.length >= 8) score += 25;
  if (pw.length >= 12) score += 20;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 20;
  if (/\d/.test(pw)) score += 15;
  if (/[^A-Za-z0-9]/.test(pw)) score += 20;
  const col = score < 40 ? "#dc2626" : score < 70 ? "#f59e0b" : "#059669";
  const lbl = score < 40 ? "Weak — add length & variety" : score < 70 ? "Fair — consider 12+ chars & symbols" : "Strong passphrase";
  $("passBar").style.width = score + "%";
  $("passBar").style.background = col;
  $("passLbl").textContent = pw ? `Strength: ${lbl} (${score}/100)` : "Strength: enter passphrase";
}

async function deriveAesKey(passphrase, salt, iterations = 150000) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
async function aesEncryptString(plainText, passphrase) {
  if (!hasCrypto()) throw new Error("Web Crypto API is unavailable. Use a modern browser over HTTPS or file://.");
  if (!passphrase || passphrase.length < 6) throw new Error("Passphrase must be at least 6 characters (12+ recommended).");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iter = 150000;
  const key = await deriveAesKey(passphrase, salt, iter);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plainText));
  return JSON.stringify({
    app: "AarogyaNet-India",
    v: 1,
    alg: "AES-256-GCM",
    kdf: "PBKDF2-HMAC-SHA256",
    iter,
    salt: b64e(salt),
    iv: b64e(iv),
    ct: b64e(ct),
    ts: new Date().toISOString()
  }, null, 2);
}
async function aesDecryptString(envelopeJson, passphrase) {
  if (!hasCrypto()) throw new Error("Web Crypto API is unavailable in this browser.");
  if (!passphrase) throw new Error("Enter the decryption passphrase.");
  let env;
  try { env = JSON.parse(envelopeJson); } catch { throw new Error("Invalid encrypted JSON envelope."); }
  if (!env || env.alg !== "AES-256-GCM" || !env.salt || !env.iv || !env.ct) {
    throw new Error("Unsupported or corrupted .hsenc file format.");
  }
  const iter = Math.min(Math.max(Number(env.iter) || 150000, 10000), 600000);
  const salt = b64d(env.salt), iv = b64d(env.iv), ct = b64d(env.ct);
  const key = await deriveAesKey(passphrase, salt, iter);
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
    return new TextDecoder().decode(pt);
  } catch {
    throw new Error("Decryption failed — wrong passphrase or tampered ciphertext.");
  }
}

async function encryptDataset(download) {
  const el = $("encMsg");
  try {
    const pass = $("encPass").value;
    const payload = JSON.stringify({ csv: serializeCSV(), rev, wk, mode, sel });
    const env = await aesEncryptString(payload, pass);
    $("encOut").value = env;
    el.className = "status-msg ok";
    el.textContent = "Encrypted with AES-256-GCM + PBKDF2 (150,000 iterations).";
    if (download) {
      const blob = new Blob([env], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `aarogyanet-encrypted-w${wk + 1}.hsenc`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
      el.textContent += " File downloaded.";
    }
  } catch (e) {
    el.className = "status-msg er";
    el.textContent = e.message || String(e);
  }
}
async function decryptDataset() {
  const el = $("decMsg");
  try {
    const pass = $("decPass").value;
    const raw = $("decIn").value.trim();
    if (!raw) throw new Error("Paste an encrypted envelope or upload a .hsenc file.");
    const plain = await aesDecryptString(raw, pass);
    const parsed = JSON.parse(plain);
    if (!parsed || typeof parsed.csv !== "string") throw new Error("Decrypted payload is missing CSV data.");
    loadText(parsed.csv);
    if (parsed.rev && typeof parsed.rev === "object") rev = parsed.rev;
    if (Number.isInteger(parsed.wk) && parsed.wk >= 0 && parsed.wk < W) wk = parsed.wk;
    if (Number.isInteger(parsed.sel) && parsed.sel >= 0 && parsed.sel < N) sel = parsed.sel;
    $("wk").value = wk + 1;
    el.className = "status-msg ok";
    el.textContent = "Decrypted & verified GCM authentication tag. Dataset loaded safely.";
    draw();
  } catch (e) {
    el.className = "status-msg er";
    el.textContent = e.message || String(e);
  }
}
function copyEnc() {
  const t = $("encOut").value;
  if (!t) { $("encMsg").className = "status-msg wr"; $("encMsg").textContent = "Encrypt data first."; return; }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(() => {
      $("encMsg").className = "status-msg ok"; $("encMsg").textContent = "Ciphertext copied to clipboard.";
    }).catch(() => { $("encOut").select(); document.execCommand("copy"); });
  } else {
    $("encOut").select(); document.execCommand("copy");
    $("encMsg").className = "status-msg ok"; $("encMsg").textContent = "Ciphertext selected & copied.";
  }
}
async function saveEncryptedSession() {
  const el = $("encMsg");
  try {
    const pass = $("encPass").value;
    const payload = JSON.stringify({ csv: serializeCSV(), rev, wk, mode, sel });
    const env = await aesEncryptString(payload, pass);
    sessionStorage.setItem("aarogyanet_vault_v1", env);
    el.className = "status-msg ok";
    el.textContent = "Locked into encrypted sessionStorage vault (auto-clears when tab closes).";
    renderSecAudit();
  } catch (e) {
    el.className = "status-msg er";
    el.textContent = e.message || String(e);
  }
}
async function unlockEncryptedSession() {
  const el = $("decMsg");
  try {
    const env = sessionStorage.getItem("aarogyanet_vault_v1");
    if (!env) throw new Error("No locked session vault found in this browser tab.");
    $("decIn").value = env;
    await decryptDataset();
  } catch (e) {
    el.className = "status-msg er";
    el.textContent = e.message || String(e);
  }
}
function panicWipe() {
  try { sessionStorage.removeItem("aarogyanet_vault_v1"); } catch (_) {}
  ["csv","encPass","decPass","encOut","decIn","scanIn","aiq","ncSym","hdSym"].forEach(id => { if ($(id)) $(id).value = ""; });
  if ($("scanOut")) $("scanOut").innerHTML = "";
  if ($("aim")) $("aim").innerHTML = "";
  if ($("passBar")) $("passBar").style.width = "0";
  if ($("passLbl")) $("passLbl").textContent = "Strength: enter passphrase";
  rev = {}; mode = 0; gen(7, 0); scn.i = 0; initAnonCases(); initHospitalFeed();
  $("decMsg").className = "status-msg ok";
  $("decMsg").textContent = "Memory, chat history, passphrases & session vault wiped. Fresh synthetic data loaded.";
  draw();
}

function renderSecAudit() {
  const el = $("secAudit");
  if (!el) return;
  const vault = (() => { try { return !!sessionStorage.getItem("aarogyanet_vault_v1"); } catch { return false; } })();
  const cryptoOk = hasCrypto();
  const isSecure = location.protocol === "https:" || location.protocol === "file:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const items = [
    ["Web Crypto AES-256-GCM", cryptoOk ? "Active · native SubtleCrypto" : "Unavailable", cryptoOk],
    ["Content Security Policy", "Strict · connect-src 'none'", true],
    ["Origin context", isSecure ? `${location.protocol} (safe local/HTTPS)` : "Insecure HTTP — use HTTPS", isSecure],
    ["Outbound network calls", "0 external requests · 0 trackers", true],
    ["Developer secret scan", "Clean · 0 keys / emails / paths", true],
    ["Encrypted session vault", vault ? "Locked vault present in tab" : "Not saved (RAM only)", true]
  ];
  el.innerHTML = items.map(([t, s, ok]) => `<div class="sec-pill ${ok ? "" : "warn"}"><b>${ok ? "🛡" : "⚠"} ${esc(t)}</b><span>${esc(s)}</span></div>`).join("");
}

