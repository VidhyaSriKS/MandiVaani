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

Runs `node --test src/lib/parseUtterance.test.js src/lib/fuzzy.test.js src/lib/store.test.js src/lib/farmerIntegrity.test.js src/i18n/strings.test.js tests/queries.test.js`.

## Intent Evaluation (Offline TF-IDF Matcher)

Measured on 64 labelled queries in [tests/queries.test.js](tests/queries.test.js) (including unseen phrasings, misspellings, and code-mixed Tamil/Hindi/English queries):

- **Overall:** `64/64` (`100.0%`)
- **By language:** English `22/22` (`100.0%`), Tamil `21/21` (`100.0%`), Hindi `21/21` (`100.0%`)
- **By intent:** `status` `10/10`, `find` `9/9`, `count` `9/9`, `list` `9/9`, `dispute` `9/9`, `repeat` `6/6`, `slower` `6/6`, `switch_language` `6/6`

### Tamil and Hindi Support Caveat

- Tested languages: **English (`en`)**, **Tamil (`ta`)**, and **Hindi (`hi`)** across 64 labelled queries (`22 en`, `21 ta`, `21 hi`) with `100.0%` offline rules/TF-IDF accuracy on the evaluation set.
- Browser speech recognition (`SpeechRecognition`) and local TTS voices depend on the user's device/Chrome installation; when Tamil or Hindi voices are missing or offline, MandiVaani falls back to English TTS or the on-screen keypad/text box.

## Optional On-Device Embedding Classifier

- Controlled by `EMBEDDING_INTENT_ENABLED` in [src/config/featureFlags.js](src/config/featureFlags.js) (default: `false`).
- **Model:** `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (quantized ONNX `q8`), fetched lazily from Hugging Face Hub via `@huggingface/transformers` inside a background Web Worker ([src/workers/embeddingWorker.js](src/workers/embeddingWorker.js)). No model files are committed to this repository.
- **Size & Licence:** ~120 MB quantized ONNX; Apache 2.0 licence.
- **Offline & Docker safety:** Example vectors are cached in IndexedDB after first load. If the model download fails or times out (10 seconds), or when running `docker compose up` with no network access to the model host, the app still renders immediately and falls back silently to the rules + TF-IDF matcher (`Intent: rules`). Slots (`lotNumber`, `commodity`, `bags`, `statusWord`, `dateWord`) are always extracted by rules and fuzzy matching, never by the model.

## Acceptance Tests (from PRD)

- **A1:** Open `/clerk` (PIN `1234`), add Lot `17` (`groundnut`, `25` bags, `Done`, `Pending`), and save. On `/`, ask `"lot 17 groundnut payment status"`, confirm **Yes**, and verify the spoken/displayed status comes from Lot 17's fields.
- **A2:** In `/clerk`, edit Lot `17` to `Paid` and save. Ask again on `/` (in the same or another tab) and verify the updated `Paid` status is spoken immediately.
- **A3:** On `/`, report a weight dispute on Lot `8`. Verify ticket `D-17` appears on `/clerk`. Enter a clerk reply, click **Mark Resolved**, and query Lot `8` again on `/` to hear the resolved ticket and reply.
- **A4:** Verify 5+ unseen phrasings parse accurately (e.g., `"my maize lot 5, weight is wrong"`, `"twenty five bags groundnut for lot seventeen"`, `"லாட் நாற்பத்தி இரண்டு 18 மூட்டை மஞ்சள் பணம் வரவில்லை"`, `"लॉट 42, 18 बोरी हल्दी, पैसे नहीं मिले"`).
- **A5:** Ask for an unknown lot (e.g. `"lot 999"`), confirm **Yes**, and verify the not-found reply and **Call Clerk** button appear.
- **A6:** Trigger two 5-second speech timeouts to verify the keypad and **Call Clerk** appear; say **No** at confirmation to verify nothing is saved to `localStorage` and only the selected wrong field is re-asked.

## Known Limits & Browser / Voice Requirements

- **Supported browsers:** Works best in **Google Chrome** or **Microsoft Edge** (desktop and Android) where `SpeechRecognition` and `speechSynthesis` are supported. Other browsers (Firefox, Safari, or restricted webviews) automatically fall back to the on-screen **keypad**, **text input**, and **Yes/No buttons**.
- **Languages & local voices:** Supports **Tamil (`ta-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)**. Spoken Tamil/Hindi output requires the corresponding OS/browser TTS voice; if missing, MandiVaani shows a dismissible notice and speaks using the closest English voice.
- **Chrome speech requires internet:** `SpeechRecognition` in Chrome/Chromium sends audio to cloud speech servers and generally requires internet access; offline/unparsed fallback uses the keypad and text box.
- **Simulated mandi data:** Lot records are sample data seeded into browser `localStorage`, not connected to a live mandi ERP.
- **Single-browser `localStorage`:** Cross-tab sync via the `storage` event works across tabs of the same browser profile and origin, not across separate devices.
- **Client-side PIN:** The `/clerk` PIN (`1234`) is a simple client-side prototype gate, not real authentication or security; real login is planned for the full version.
