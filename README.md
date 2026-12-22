# AarogyaNet India Prototype

An interactive, privacy-first, single-file public-health early-warning dashboard prototype for India covering **all 28 states & 8 UTs (36 total)** and **220+ major Indian cities**, modelled on India's **IDSP S, P, and L** reporting streams and scaled using **Census 2011** state baselines.

> **Disclaimer:** All weekly case numbers are simulated. AarogyaNet India is a hackathon concept prototype for exploration and early-warning demonstration — it does not diagnose individuals, declare outbreaks, or replace official NCDC/ICMR/MoHFW assessments.

---

## ✨ Key Features

- **All 28 States & 8 Union Territories (36 total)** — Complete India coverage on an 8×8 2D tile grid & rotating 3D column map (includes Arunachal Pradesh, Goa, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura, Ladakh, Chandigarh, Dadra & Nagar Haveli and Daman & Diu, Puducherry, Andaman & Nicobar Islands, and Lakshadweep).
- **220+ Major Cities & Public Hospitals** — Clean Investigation & Cities view showing simulated **patients (P), symptom reports (S), lab reports (L), and total reports** per city and hospital (no cluttering city population tables).
- **Searchable All-India City Directory** — Filter across every tracked city, state code, or hospital on Tab 3 (*Investigation & cities*).
- **Vibrant Multi-Theme Frontend** — Switch instantly between **Aurora Bharat**, **Peacock Royal**, **Coral Sunset**, and **Emerald Prism**, plus **Light / Dark mode**.
- **Interactive 3D Column Map & 2D Tile Grid** — Drag to rotate the 3D signal map, inspect weekly replays, and view multi-indicator gradient area charts.
- **Pandemic Pattern Watch & Response Planning** — Simulate regional clusters or rapid multi-state spread and project ward beds, ICU beds, staff, test kits, RRTs, and ambulances.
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
AarogyaNet-India/
├── index.html                        # Complete self-contained single-file prototype
├── README.md                         # Project overview & GitHub publishing guide
├── SECURITY.md                       # Encryption spec, threat model & developer protection
├── CONTRIBUTING.md                   # Team collaboration & PR guidelines
├── LICENSE                           # MIT License
├── .gitignore                        # Blocks secrets, .env, *.hsenc & local IDE junk
├── .github/
│   └── workflows/
│       └── pages.yml                 # Automated validation & GitHub Pages deployment
└── sample-data/
    └── synthetic-india-12w.csv       # Clean synthetic sample CSV for testing
```

---

## 🚀 How to Run Locally (No Build Step Required)

1. Download or clone this repository.
2. Double-click **`index.html`** in Chrome, Edge, Firefox, or Safari.
3. Everything runs offline immediately — no `npm install`, no server, no API keys needed.

---

## 🌐 How to Publish on GitHub (for Team Members)

### Option A: Browser Upload (Fastest — No Git CLI Needed)
1. Go to [github.com/new](https://github.com/new) and create a repository named `AarogyaNet-India` (Public or Private).
2. Click **Add file → Upload files**.
3. Drag and drop **all files & folders** inside `AarogyaNet-India/` (make sure `.github` and `.gitignore` are included).
4. Click **Commit changes**.
5. Open **Settings → Pages**:
   - Under **Build and deployment → Source**, select **GitHub Actions** (or **Deploy from a branch → `main` / `/ (root)`**).
6. Within ~30 seconds, your team gets a live HTTPS link:
   `https://<your-username>.github.io/AarogyaNet-India/`

### Option B: Git CLI
```bash
cd AarogyaNet-India
git init
git add .
git commit -m "Initial release: AarogyaNet India encrypted prototype"
git branch -M main
git remote add origin https://github.com/<your-username>/AarogyaNet-India.git
git push -u origin main
```

### Option C: VS Code / GitHub Desktop
- Open the `AarogyaNet-India` folder in VS Code → click the **Source Control** icon → **Publish to GitHub** → choose Public or Private.

---

## 🔐 Privacy Before Sharing With Members

- **Never commit real patient data, `.env` files, API keys, or `.hsenc` exports.**
- Use **Tab 6 → Developer & PII Leak Scanner** before pushing new CSVs or code edits.
- Read [SECURITY.md](SECURITY.md) for hosting header recommendations (`HSTS`, `X-Frame-Options`, `X-Content-Type-Options`).

---

## 👥 Team Credits

Built as a concept prototype for public-health early-warning exploration (IDSP-style S, P, L reporting). Original concept: **Team Horizon · VYOM National Level Hackathon**.
