# MandiVaani

**A voice-first helper for farmers and traders at agricultural mandis in India.**

At a mandi, farmers walk to a clerk's window again and again to ask whether their lot is weighed and when payment will come. MandiVaani lets them ask by voice, in Tamil, Hindi or English, and hear the answer. Complaints become tickets that the clerk can see and resolve.

> This is a hackathon prototype. The mandi records are simulated demo data.

## Live demo

- **Demo URL:** <https://mandivaani.netlify.app> *(replace with your deployed Netlify or Vercel URL)*
- **Browser-local data:** Each visitor's lot edits and tickets stay in their own browser (`localStorage`), seeded from `public/lots.json` and `public/tickets.json` on first load.
- **Clerk PIN:** `1234` (open `/clerk` or click **Staff login**).
- **Browser & mic requirements:** Use **Chrome** or **Edge** (desktop or Android) over HTTPS (or `localhost`) and allow microphone access for voice input; other browsers can still use typing, the keypad, and Yes/No buttons.

## What it does

**Farmer view (`/`)**
- Tap the mic and speak, type, or use the keypad.
- Asks about a lot ("Lot 42 status"), searches by crop and bags ("which lot has 18 bags of turmeric"), or raises a complaint (weight, rate or payment).
- Reads the request back for confirmation before anything is looked up or saved.
- Replies in text and speech, with a status card, replay and slow-speech options.
- Languages: Tamil, Hindi, English (code-mixed speech is supported).
- Read-only: the farmer side can never change lot data. It can only create a ticket after confirmation.

**Clerk dashboard (`/clerk`)**
- Add and edit lots (commodity, bags, weighment status, payment status, expected date, note), or use **Speak lot details** (`en-IN` voice draft with read-back confirmation and **Undo last change**; requires Chrome/Edge speech support and falls back to manual form entry).
- See farmer tickets, filter by All / Open / Resolved, reply, mark Resolved or Reopen.
- Demo PIN: `1234` (5 wrong attempts trigger a 30-second lockout; see Known limits).

## Run it

You need Docker. No API keys are needed.

```bash
git clone https://github.com/VidhyaSriKS/MandiVaani.git
cd MandiVaani
docker compose up
```

Then open **http://localhost:8080**.

To run without Docker (Node.js required):

```bash
npm ci
npm run dev
```

Run the tests:

```bash
npm test
```

## Try it in 2 minutes

1. Open `/clerk`, enter PIN `1234`, and note a lot (for example Lot 8, turmeric, payment pending).
2. Open `/` in another tab, tap the mic and say `"lot 8 payment status"`.
3. Confirm, and listen to the status.
4. Say `"I want to raise a complaint"`, follow the steps, and confirm.
5. Back on `/clerk`, open **Tickets**, write a reply, and click **Mark Resolved**.
6. Ask about the same lot again on `/` and hear the update.

Add `?debug=1` to the farmer address to see the debug lines (`Intent: rules/model`, `I understood`, `Speech debug`).

## Browsers and voices

- Use **Chrome** or **Edge** (desktop or Android). Speech recognition usually needs an internet connection; other browsers fall back to the keypad, text input, and Yes/No buttons.
- Tamil and Hindi spoken replies need the corresponding voice installed on the device. If none exists, the app shows the text reply in the selected language and falls back to English speech rather than speaking Tamil/Hindi text with an English accent. Check available voices in Chrome's console with `speechSynthesis.getVoices()`.
- Microphone access needs a secure page (`localhost` or HTTPS).

## How it understands a question

1. The browser turns speech into text.
2. The app normalises Unicode/numerals and extracts the lot number, crop, bags, status, and date using word lists and Levenshtein fuzzy matching (so `"manjal"`, `"manjhal"`, `"haldi"` and `"turmeric"` mean the same).
3. An offline character n-gram TF-IDF intent matcher chooses what the user wants (`status`, `find`, `count`, `list`, `dispute`, `repeat`, `slower`, `switch_language`, `no_lot_number`).
   - An optional on-device Transformers.js embedding classifier (`Xenova/paraphrase-multilingual-MiniLM-L12-v2`, ~120 MB quantized ONNX, Apache 2.0) is available behind `EMBEDDING_INTENT_ENABLED` in `src/config/featureFlags.js` (default `false`), loaded lazily in a Web Worker with IndexedDB caching and a 10-second fallback to rules.
4. The app reads the request back, then answers from the stored lot data using templates.

No AI cloud service is called, and nothing is sent to any server except the browser's own speech recognition.

## Project structure

```text
src/pages/        Farmer and Clerk screens
src/components/   MicButton, ConfirmCard, StatusCard, Keypad, LotForm, TicketTable
src/lib/          normalisation, fuzzy matching, TF-IDF intent matcher, search, status text, store
src/config/       word lists, examples, feature flags
src/i18n/         Tamil, Hindi, English strings and key-parity tests
src/workers/      optional on-device embedding Web Worker
public/lots.json     sample lots
public/tickets.json  sample tickets
tests/            64-query evaluation and behaviour tests
docs/PRD.md       product requirements
```

## Tests

`npm test` runs the full suite (`64/64` passing): parsing, fuzzy matching, relative dates, search, guided dispute flow, clerk voice lot entry, speech failure handling, translations (including zero-Latin checks for `ta` and `hi`), and static + snapshot checks that the farmer side never changes lot data.

Measured intent accuracy on 64 labelled queries (`22 en`, `21 ta`, `21 hi` in [tests/queries.test.js](tests/queries.test.js)):
- **Rules / TF-IDF (default):** `64/64` (`100.0%` across English, Tamil, and Hindi).

## Known limits

- **Simulated data.** Lots come from `public/lots.json` and the clerk's edits.
- **Browser storage.** Data is saved in the browser (`localStorage`), so the farmer page and the clerk page share data only in the same browser. A real version needs a shared database.
- **Demo PIN.** The clerk PIN (`1234`) is checked in the browser and is a prototype gate, not real authentication. A real version needs server-side login (for example phone OTP) and roles.
- **No farmer verification.** Anyone who knows a lot number can ask about it.
- **Speech accuracy.** Recognition can mishear words, especially in noise and in Tamil or Hindi. The confirmation step, keypad and Call clerk button are the safety nets.
- **Tamil & Hindi voices** depend on the device's installed voices.
- **Understanding is rule-based**, so unusual phrasings may fail and need a follow-up question.

## Next steps

Shared database and backend, real clerk login, farmer verification, integration with weighment and payment systems, review of failed questions to improve understanding, more languages, and a pilot at one mandi with measured results.

## Licence and credits

Built during the hackathon by VidhyaSriKS.
