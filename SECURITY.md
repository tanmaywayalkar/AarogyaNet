# Security & Privacy Policy

## Architecture & Guarantees

AarogyaNet India is designed as a **zero-backend, offline-first, single-file web application** so neither user inputs nor developer metadata leave the browser.

### 1. Client-Side Encryption
- **Algorithm:** AES-256-GCM (authenticated encryption with 128-bit tag)
- **Key Derivation:** PBKDF2-HMAC-SHA256, 150,000 iterations, cryptographically random 16-byte salt
- **IV / Nonce:** Fresh 12-byte `crypto.getRandomValues` IV per encryption operation
- **Integrity:** Tampering with any byte of the `.hsenc` envelope causes GCM authentication to reject decryption; active datasets also display a live SHA-256 digest.

### 2. Browser Isolation & Developer Data Protection
- **Content Security Policy:**
  `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none';`
- **Zero External Dependencies:** No external fonts, CDNs, analytics scripts, or third-party AI API calls.
- **No Plaintext Persistence:** Data lives strictly in RAM unless the user explicitly locks it into `sessionStorage` with AES-256-GCM (automatically cleared when the tab closes).
- **XSS & CSV Formula Injection Protection:** Dynamic HTML strings pass through strict escaping (`esc()`), and exported CSV cells prefix risky formula characters (`=`, `+`, `-`, `@`, tab, CR).
- **PII / Secret Scanner:** CSV uploads are automatically scanned and blocked if they contain personal headers or patterns matching emails, Indian mobile numbers, Aadhaar/PAN IDs, GitHub tokens, API keys, or local Windows user paths.

### 3. Recommended Production Hosting Headers
If hosting beyond static GitHub Pages (e.g., Nginx, Cloudflare, Netlify), configure:
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### 4. Reporting a Vulnerability
Do **not** open a public issue with sensitive details. Use GitHub's **Private Vulnerability Reporting** feature under the repository's **Security** tab.

### 5. What Never To Commit
- Real patient, facility, or personal identifying records
- Passphrases, `.hsenc` vault exports, `.env` files, private keys, or API tokens
- Local absolute paths containing usernames
