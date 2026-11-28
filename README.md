# MandiVaani

**MandiVaani** is a voice-first web prototype for farmers and commission agents (*adatiyas*) at an agricultural mandi, built with **Vite + React** and the browser **Web Speech API** (`ta-IN`, `hi-IN`, `en-IN`). It requires **no backend** and **no API keys** — all lot records and dispute tickets live in `localStorage`, seeded once from `public/lots.json`.

See [docs/PRD.md](docs/PRD.md) for the full Product Requirements Document.

## Project Structure

- `src/i18n/strings.js` & `src/i18n/useI18n.js` — Centralised translations (`ta`, `hi`, `en`) with `localStorage` persistence and English fallback warnings in dev.
- `src/i18n/strings.test.js` — Key-parity test ensuring every translation key exists in all three languages.
- `src/config/words.js` — Single config object with commodity synonyms (English, Tamil, Hindi), issue keywords, lot/bag markers, and number words.
- `src/lib/parseUtterance.js` — Pure utterance parser returning `{ lotNumber, commodity, bags, issueType }`.
- `src/lib/parseUtterance.test.js` — Unit tests covering 16 multilingual and unseen phrasings.
- `src/lib/store.js` — `localStorage` data layer seeded from `public/lots.json`, with cross-tab `storage` event sync and sample-data reset.
- `src/lib/statusText.js` — Generates one dynamic status sentence from a lot's fields and language (`ta-IN`, `hi-IN`, `en-IN`).
- `src/hooks/useSpeech.js` — Wraps `SpeechRecognition` and `speechSynthesis`, 5-second silence timeout, slow-speech toggle, and debug error codes.
- `src/pages/Farmer.jsx` (`/`) & `src/pages/Clerk.jsx` (`/clerk`) — Farmer voice UI and PIN-gated Clerk dashboard (`1234`).

## Languages

MandiVaani supports **Tamil (`ta-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)** with one-tap switching via the header pill (`தமிழ் | हिंदी | EN`), persisted in `localStorage`.

- **What is translated:** The entire Farmer view (`/`) — header subtitle, 3-step guide, mic button and hints, audio controls (Replay, Slow Speech), example chips (4 code-mixed phrases per language), confirmation prompts and Yes/No/correction/dispute buttons, keypad, text fallback, error/notice banners, spoken replies, and dynamic lot/ticket status sentences. Tamil and Hindi strings intentionally keep common mandi loanwords (`lot`, `bags`, `weighment`, `slip`, `payment`) as farmers actually speak them.
- **What stays in English:** The Clerk dashboard (`/clerk`) and the developer `Speech debug:` line remain in English.

## How to Run

### Option 1: Docker Compose (Recommended)

```bash
docker compose up --build
```

Open:
- Farmer View: `http://localhost:8080/`
- Clerk Dashboard: `http://localhost:8080/clerk`

## Clerk access

- **Demo PIN:** `1234` (5 wrong attempts trigger a 30-second lockout).
- This PIN check runs entirely in the browser and is a prototype gate, not real authentication; real login is planned for the full version.

### Option 2: Local Vite Dev Server

```bash
npm install
npm run dev
```

## How to Run Tests

```bash
npm test
```

Runs `node --test src/lib/parseUtterance.test.js src/i18n/strings.test.js` (16 parser assertions across English, Tamil, Hindi, and code-mixed inputs, plus 3 i18n key-parity and completeness checks).

## Acceptance Tests (from PRD)

- **A1:** Open `/clerk` (PIN `1234`), add Lot `17` (`groundnut`, `25` bags, `Done`, `Pending`), and save. On `/`, ask `"lot 17 groundnut payment status"`, confirm **Yes**, and verify the spoken/displayed status comes from Lot 17's fields.
- **A2:** In `/clerk`, edit Lot `17` to `Paid` and save. Ask again on `/` (in the same or another tab) and verify the updated `Paid` status is spoken immediately.
- **A3:** On `/`, report a weight dispute on Lot `8`. Verify ticket `D-17` appears on `/clerk`. Enter a clerk reply, click **Mark Resolved**, and query Lot `8` again on `/` to hear the resolved ticket and reply.
- **A4:** Verify 5+ unseen phrasings parse accurately (e.g., `"my maize lot 5, weight is wrong"`, `"twenty five bags groundnut for lot seventeen"`, `"லாட் நாற்பத்தி இரண்டு 18 மூட்டை மஞ்சள் பணம் வரவில்லை"`, `"लॉट 42, 18 बोरी हल्दी, पैसे नहीं मिले"`).
- **A5:** Ask for an unknown lot (e.g. `"lot 999"`), confirm **Yes**, and verify the not-found reply and **Call Clerk** button appear.
- **A6:** Trigger two 5-second speech timeouts to verify the keypad and **Call Clerk** appear; say **No** at confirmation to verify nothing is saved to `localStorage` and only the selected wrong field is re-asked.

## Known Limits

- **Simulated mandi data:** Lot records are sample data seeded into browser `localStorage`, not connected to a live mandi ERP.
- **Single-browser `localStorage`:** Cross-tab sync via the `storage` event works across tabs of the same browser profile and origin, not across separate devices.
- **Client-side PIN:** The `/clerk` PIN (`1234`) is a simple client-side demo gate, not real authentication or security.
- **Chrome speech requires internet:** `SpeechRecognition` in Chrome/Chromium sends audio to cloud speech servers and generally requires internet access; unsupported browsers fall back to the keypad, text input, and Yes/No buttons.
