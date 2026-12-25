"use strict";
/**
 * AarogyaNet India — Secure Zero-Dependency REST API & Frontend Server
 * Run: cd backend && npm start
 * Serves ../frontend/ and provides read-only surveillance APIs + PII scanner.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const { createStore } = require("./data-store");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const CORS_ORIGIN = process.env.CORS_ORIGIN || `http://${HOST}:${PORT}`;
const FACILITY_API_KEY = process.env.FACILITY_API_KEY || ""; // Set in production .env to enforce header auth
const FRONTEND_DIR = path.resolve(__dirname, "..", "frontend");
const MAX_BODY_BYTES = 128 * 1024; // 128 KB limit
const store = createStore(Number(process.env.DEFAULT_SEED) || 7);

// Simple in-memory rate limiter (120 requests / minute / IP)
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60 * 1000;
const buckets = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const entry = buckets.get(ip) || { count: 0, resetAt: now + RATE_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_WINDOW_MS;
  }
  entry.count += 1;
  buckets.set(ip, entry);
  return entry.count > RATE_LIMIT;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".csv": "text/csv; charset=utf-8"
};

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; form-action 'none'; base-uri 'none';"
  );
  res.setHeader("Access-Control-Allow-Origin", CORS_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Facility-Key, X-Officer-ID");
}

function isAuthorizedWrite(req) {
  if (!FACILITY_API_KEY) return true; // Demo mode if key unset; set FACILITY_API_KEY in production!
  return req.headers["x-facility-key"] === FACILITY_API_KEY;
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("Payload too large (max 128 KB)."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(reqPath, res) {
  const safePath = reqPath === "/" ? "/index.html" : reqPath;
  const resolved = path.resolve(FRONTEND_DIR, "." + safePath);
  if (!resolved.startsWith(FRONTEND_DIR + path.sep) && resolved !== path.join(FRONTEND_DIR, "index.html")) {
    return sendJson(res, 403, { error: "Forbidden path." });
  }
  fs.readFile(resolved, (err, content) => {
    if (err) return sendJson(res, 404, { error: "Not found." });
    const ext = path.extname(resolved).toLowerCase();
    res.statusCode = 200;
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res);
  const ip = req.socket.remoteAddress || "unknown";
  if (isRateLimited(ip)) return sendJson(res, 429, { error: "Too many requests. Please slow down." });
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }

  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const p = url.pathname;

  try {
    if (req.method === "GET" && p === "/api/health") {
      return sendJson(res, 200, { status: "ok", ...store.meta(), time: new Date().toISOString() });
    }
    if (req.method === "GET" && p === "/api/states") {
      const week = url.searchParams.get("week") || 12;
      const mode = url.searchParams.get("mode") || 0;
      return sendJson(res, 200, { states: store.listStates(week, mode) });
    }
    if (req.method === "GET" && p === "/api/cities") {
      const q = url.searchParams.get("q") || "";
      const state = url.searchParams.get("state") || "";
      const week = url.searchParams.get("week") || 12;
      const mode = url.searchParams.get("mode") || 0;
      const cities = store.listCities({ q, state, week, mode });
      return sendJson(res, 200, { count: cities.length, cities });
    }
    if (req.method === "GET" && p === "/api/alerts") {
      const week = url.searchParams.get("week") || 12;
      const mode = url.searchParams.get("mode") || 0;
      const alerts = store.getAlerts(week, mode);
      return sendJson(res, 200, { count: alerts.length, alerts });
    }
    if (req.method === "GET" && p === "/api/diseases") {
      const q = url.searchParams.get("q") || "";
      const cat = url.searchParams.get("cat") || "";
      const symptom = url.searchParams.get("symptom") || "";
      const diseases = store.listDiseases({ q, cat, symptom });
      return sendJson(res, 200, { count: diseases.length, diseases });
    }
    if (req.method === "GET" && p === "/api/cases") {
      const state = url.searchParams.get("state") || "";
      const disease = url.searchParams.get("disease") || "";
      const cases = store.listCases({ state, disease });
      return sendJson(res, 200, { count: cases.length, cases });
    }
    if (req.method === "GET" && p === "/api/hospital-feed") {
      const feed = store.getHospitalFeed();
      return sendJson(res, 200, { count: feed.length, feed });
    }
    if (req.method === "GET" && p === "/api/audit-log") {
      if (!isAuthorizedWrite(req)) return sendJson(res, 401, { error: "Unauthorized: valid X-Facility-Key required." });
      const log = store.getAuditLog();
      return sendJson(res, 200, { count: log.length, log });
    }
    if (req.method === "POST" && p === "/api/hospital-submit") {
      if (!isAuthorizedWrite(req)) return sendJson(res, 401, { error: "Unauthorized: valid X-Facility-Key required." });
      const body = await readJsonBody(req);
      const out = store.submitHospitalFeed(body);
      return sendJson(res, out.error ? 400 : 201, out);
    }
    if (req.method === "POST" && p === "/api/scan-pii") {
      const body = await readJsonBody(req);
      return sendJson(res, 200, store.scanPii(body.text || ""));
    }
    if (req.method === "POST" && p === "/api/review") {
      if (!isAuthorizedWrite(req)) return sendJson(res, 401, { error: "Unauthorized: valid X-Facility-Key required." });
      const body = await readJsonBody(req);
      const out = store.setReview(body.state, body.status, req.headers["x-officer-id"] || "authority");
      return sendJson(res, out.error ? 400 : 200, out);
    }
    if (req.method === "GET") {
      return serveStatic(p, res);
    }
    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || "Bad request." });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`AarogyaNet India server running at http://${HOST}:${PORT}`);
  console.log(`Serving frontend from: ${FRONTEND_DIR}`);
  console.log(`API endpoints: /api/health, /api/states, /api/cities, /api/alerts, /api/diseases, /api/cases, /api/hospital-feed, /api/hospital-submit, /api/scan-pii, /api/review`);
});
