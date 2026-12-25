# AarogyaNet India Prototype

An interactive, privacy-first, single-file public-health early-warning dashboard prototype for India covering **all 28 states & 8 UTs (36 total)** and **220+ major Indian cities**, modelled on India's **IDSP S, P, and L** reporting streams and scaled using **Census 2011** state baselines.

> **Disclaimer:** All weekly case numbers are simulated. AarogyaNet India is a hackathon concept prototype for exploration and early-warning demonstration — it does not diagnose individuals, declare outbreaks, or replace official NCDC/ICMR/MoHFW assessments.

---

## ✨ Key Features

- **Clean Authority-First Interface (Matched to Team Horizon VYOM PPT)** — Navy (`#0E2A47`) & Teal (`#0E7C86`) clinical palette with a 7-module left sidebar (`Data Ingestion`, `Signal Monitoring`, `Cluster & Risk`, `Investigation`, `Diseases & Symptoms`, `Response Planning`, `References`), authorized-role demo gate, and a discreet top-right corner lock icon for the Security & Privacy Vault drawer.
- **All 28 States & 8 Union Territories (36 total)** — Complete India coverage on an 8×8 2D tile grid & optional rotating 3D column map.
- **231 Major Cities & Public Hospitals** — Clean Investigation view showing simulated **patients (P), symptom reports (S), lab reports (L), and total reports** per city and hospital.
- **18 Infectious Diseases & Weighted Symptom Checker** — Hallmark symptoms carry 2× weight; includes anonymized case log (`SYN-*`), red flags, confirming IDSP L-form lab tests, and PII-guarded case entry.
- **Hospital Data Hub (Live Ingestion Simulator)** — Shows how every hospital/PHC/lab sends de-identified aggregate data (ABDM/FHIR R4, IDSP-IHIP, HMIS/DHIS2, CSV, SMS fallback) through Schema Check → PII Guard → SHA-256 → ephemeral AES-256-GCM → live dashboard sync.
- **Client-Side AES-256-GCM Encryption & Privacy Shield (Tab 6)**
  - Real Web Crypto API **PBKDF2-HMAC-SHA256 (150,000 iterations)** + **AES-256-GCM** encryption/decryption (`.hsenc` envelope).
  - Live **SHA-256 dataset integrity fingerprint**.
  - **Encrypted `sessionStorage` vault** + one-click **Panic Wipe**.
  - **Automated PII & Developer-Secret Leak Scanner** blocking emails, Indian mobile numbers, Aadhaar/PAN patterns, API keys, GitHub tokens, and local paths from accidental upload or commit.
  - Strict offline **Content Security Policy (`connect-src 'none'`)** — zero external fonts, zero CDNs, zero trackers, zero outbound network requests.
- **100% Offline Smart Assistant** — Answers questions about alerts, resources, pandemic risk, encryption, and any tracked state or city locally in the browser.

---

## 📁 Repository Structure

```text
AarogyaNet/
├── index.html                        # Complete single-file prototype (live on GitHub Pages)
├── frontend/                         # Separate modular frontend files (for teams & sharing)
│   ├── index.html                    # Clean HTML shell linking CSS & JS modules
│   ├── styles.css                    # Vibrant multi-theme design system (Light / Dark)
│   ├── data.js                       # All 28 states & 8 UTs (36) + 231 major cities & hospitals
│   ├── diseases.js                   # 18 viral/bacterial/parasitic diseases & symptom catalog
│   ├── crypto.js                     # AES-256-GCM encryption, SHA-256 hash & PII/secret scanner
│   └── app.js                        # 3D/2D maps, SVG charts, alerts, planner & offline AI
├── backend/                          # Zero-dependency Node.js REST API & secure server
│   ├── server.js                     # HTTP server + security headers + rate limit + REST routes
│   ├── data-store.js                 # Surveillance store, alerts, city API & PII scanner
│   ├── package.json                  # Package manifest (zero npm dependencies)
│   └── .env.example                  # Safe sample environment config (no real secrets)
├── README.md                         # Project overview & GitHub publishing guide
├── SECURITY.md                       # Encryption spec, threat model & developer protection
├── CONTRIBUTING.md                   # Team collaboration & PR guidelines
├── LICENSE                           # MIT License
├── .gitignore                        # Blocks secrets, .env, *.hsenc & local IDE junk
├── .github/
│   └── workflows/
│       └── pages.yml                 # Automated validation & GitHub Pages deployment
└── sample-data/
    └── synthetic-india-12w.csv       # Clean synthetic sample CSV (36 states/UTs, 432 rows)
```

---

## 🌐 Live Links
- **Live Prototype (GitHub Pages):** https://tanmaywayalkar.github.io/AarogyaNet/
- **GitHub Repository:** https://github.com/tanmaywayalkar/AarogyaNet

---

## 🚀 How to Run Locally

### Option 1: Instant Offline (No Install Needed)
Double-click **`index.html`** (single-file) or **`frontend/index.html`** (modular) in Chrome, Edge, Firefox, or Safari.

### Option 2: Run Full Frontend + Backend Server (Node.js ≥ 18)
```bash
cd backend
npm start
```
Then open **`http://127.0.0.1:3000`** in your browser.
Available REST endpoints:
- `GET /api/health` — Server status & state/city counts
- `GET /api/states?week=12&mode=0` — All 36 states & UTs with scores & S/P/L counts
- `GET /api/cities?q=Kanpur&state=UP&week=12` — Filter 231 cities with patients & reports
- `GET /api/alerts?week=12&mode=0` — Active watch/alert states sorted by score
- `GET /api/diseases?q=&cat=&symptom=` — 18 viral/bacterial/parasitic diseases & symptom matcher
- `GET /api/cases?state=&disease=` — Anonymized simulated patient case records
- `GET /api/hospital-feed` — Recent hospital ingestion receipts (with SHA-256 hashes)
- `POST /api/hospital-submit` — Submit de-identified hospital batch (schema check, PII guard, SHA-256 receipt, live dashboard sync)
- `POST /api/scan-pii` — Body: `{ "text": "..." }` → PII & secret scan report
- `POST /api/review` — Body: `{ "state": "BR", "status": "v" }` → Record human review decision (optional `X-Facility-Key` auth)
- `GET /api/audit-log` — Timestamped audit trail of hospital feeds & reviews (protected by `X-Facility-Key` when set)

---

## 🌐 How to Publish on GitHub (for Team Members)

### Option A: Browser Upload (Fastest — No Git CLI Needed)
1. Go to [github.com/new](https://github.com/new) and create a repository named `AarogyaNet` (Public or Private).
2. Click **Add file → Upload files**.
3. Drag and drop **all files & folders** inside `AarogyaNet/` (including `frontend/`, `backend/`, `.github/`, and `.gitignore`).
4. Click **Commit changes**.
5. Open **Settings → Pages**:
   - Under **Build and deployment → Source**, select **GitHub Actions** (or **Deploy from a branch → `main` / `/ (root)`**).
6. Within ~30 seconds, your team gets a live HTTPS link:
   `https://<your-username>.github.io/AarogyaNet/`

### Option B: Git CLI
```bash
cd AarogyaNet
git init
git add .
git commit -m "Add modular frontend, zero-dependency backend & 36-state prototype"
git branch -M main
git remote add origin https://github.com/<your-username>/AarogyaNet.git
git push -u origin main
```

### Option C: VS Code / GitHub Desktop
- Open the `AarogyaNet` folder in VS Code → click the **Source Control** icon → **Publish to GitHub** → choose Public or Private.

---

## 🔐 Privacy Before Sharing With Members

- **Never commit real patient data, `.env` files, API keys, or `.hsenc` exports.**
- Use **Tab 6 → Developer & PII Leak Scanner** before pushing new CSVs or code edits.
- Read [SECURITY.md](SECURITY.md) for hosting header recommendations (`HSTS`, `X-Frame-Options`, `X-Content-Type-Options`).

---

## 👥 Team Credits

Built as a concept prototype for public-health early-warning exploration (IDSP-style S, P, L reporting). Original concept: **Team Horizon · VYOM National Level Hackathon**.
