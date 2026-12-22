# Contributing to AarogyaNet India

Thanks for helping improve this prototype! Follow these guidelines so the codebase stays clean, verified, and privacy-safe.

## Workflow
1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/your-change
   ```
2. Keep `index.html` **self-contained** (no external CDNs, no tracking scripts, no unescaped HTML insertion).
3. Before committing, open `index.html` in a browser and check:
   - All 6 tabs load with zero console errors.
   - Tab 3 city shares sum properly and contain no `NaN`.
   - Tab 6 encryption + decryption roundtrip succeeds and rejects wrong passphrases.
   - Run any new CSV or snippet through **Tab 6 → Developer & PII Leak Scanner**.
4. Open a Pull Request describing what you changed and how you verified it.

## Adding or Updating Cities
In `index.html`, find `const SH = [...]`. Each state entry follows:
```js
["Capital Name", [
  ["City Name", populationInMillions, ["Public Hospital 1", "Public Hospital 2"]],
]]
```
Always use approximate public Census figures and real government/public medical colleges or hospitals.
