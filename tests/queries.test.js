/* ============================================================================
 * Offline Intent Evaluation Suite (64 Labelled Queries)
 * ---------------------------------------------------------------------------
 * At least 20 queries per language (en, ta, hi), including unseen phrasings,
 * misspellings, and code-mixed forms across all 8 intents.
 * Prints per-language and per-intent accuracy to stdout.
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import { INTENTS, expandIntentTemplates } from "../src/config/examples.js";
import { EMBEDDING_INTENT_ENABLED } from "../src/config/featureFlags.js";
import { matchByEmbeddings } from "../src/lib/embeddingIntent.js";
import { charNgrams, classifyIntent } from "../src/lib/intentMatcher.js";

const EVALUATION_SET = [
  // ================= ENGLISH & EN CODE-MIXED (22 queries) =================
  { lang: "en", intent: "status", text: "has payment arrived for lot 31" },
  { lang: "en", intent: "status", text: "check weighment slip for lot 42 turmric" },
  { lang: "en", intent: "status", text: "when is money coming for lot 8" },
  { lang: "en", intent: "find", text: "find lot 15 record" },
  { lang: "en", intent: "find", text: "search lot 23 groundnut" },
  { lang: "en", intent: "find", text: "open lot 104 details" },
  { lang: "en", intent: "count", text: "how many bags in lot 58" },
  { lang: "en", intent: "count", text: "how many lots are pending" },
  { lang: "en", intent: "count", text: "count total bags" },
  { lang: "en", intent: "list", text: "list all pending lots" },
  { lang: "en", intent: "list", text: "show all turmeric lots" },
  { lang: "en", intent: "list", text: "show me the list of lots" },
  { lang: "en", intent: "dispute", text: "weight is wrong on lot 42" },
  { lang: "en", intent: "dispute", text: "complaint about rate for lot 17" },
  { lang: "en", intent: "dispute", text: "bag count mismatch in lot 5" },
  { lang: "en", intent: "repeat", text: "please repeat that again" },
  { lang: "en", intent: "repeat", text: "say it once more" },
  { lang: "en", intent: "slower", text: "please speak slower" },
  { lang: "en", intent: "slower", text: "slow down the voice" },
  { lang: "en", intent: "switch_language", text: "switch to tamil language" },
  { lang: "en", intent: "switch_language", text: "change language to hindi" },
  { lang: "en", intent: "status", text: "lot 42 manjhal paymnt status" },

  // ================= TAMIL & TA CODE-MIXED (21 queries) ===================
  { lang: "ta", intent: "status", text: "லாட் 42 பணம் வந்ததா" },
  { lang: "ta", intent: "status", text: "லாட் 17 நிலக்கடலை வெயிட்மென்ட் சிலிப்" },
  { lang: "ta", intent: "status", text: "லாட் 8 பேமெண்ட் எப்போது வரும்" },
  { lang: "ta", intent: "find", text: "லாட் 23 தேடு" },
  { lang: "ta", intent: "find", text: "லாட் 5 விவரம் காட்டு" },
  { lang: "ta", intent: "find", text: "லாட் 64 தகவல் பார்" },
  { lang: "ta", intent: "count", text: "லாட் 42 எத்தனை மூட்டை" },
  { lang: "ta", intent: "count", text: "மொத்தம் எத்தனை லாட் உள்ளது" },
  { lang: "ta", intent: "count", text: "நிலுவையில் எத்தனை லாட்" },
  { lang: "ta", intent: "list", text: "எல்லா லாட்களையும் காட்டு" },
  { lang: "ta", intent: "list", text: "நிலுவையில் உள்ள லாட்கள் பட்டியல்" },
  { lang: "ta", intent: "list", text: "பணம் வராத லாட்கள் காட்டு" },
  { lang: "ta", intent: "dispute", text: "லாட் 5 எடை தவறு புகார்" },
  { lang: "ta", intent: "dispute", text: "லாட் 8 விலை தவறாக உள்ளது" },
  { lang: "ta", intent: "dispute", text: "லாட் 42 மூட்டை குறைவு தகராறு" },
  { lang: "ta", intent: "repeat", text: "மீண்டும் சொல்லுங்கள்" },
  { lang: "ta", intent: "repeat", text: "திரும்பச் சொல்லு" },
  { lang: "ta", intent: "slower", text: "கொஞ்சம் மெதுவாக பேசுங்கள்" },
  { lang: "ta", intent: "slower", text: "மெதுவான குரல்" },
  { lang: "ta", intent: "switch_language", text: "ஆங்கிலத்தில் பேசுங்கள்" },
  { lang: "ta", intent: "switch_language", text: "தமிழ் மொழிக்கு மாற்று" },

  // ================= HINDI & HI CODE-MIXED (21 queries) ===================
  { lang: "hi", intent: "status", text: "लॉट 42 पेमेंट कब आएगा" },
  { lang: "hi", intent: "status", text: "लॉट 17 मूंगफली वेटमेंट स्लिप" },
  { lang: "hi", intent: "status", text: "लॉट 8 के पैसे मिले क्या" },
  { lang: "hi", intent: "find", text: "लॉट 23 खोजो" },
  { lang: "hi", intent: "find", text: "लॉट 5 का रिकॉर्ड दिखाओ" },
  { lang: "hi", intent: "find", text: "लॉट 64 की जानकारी दो" },
  { lang: "hi", intent: "count", text: "लॉट 42 में कितनी बोरी हैं" },
  { lang: "hi", intent: "count", text: "कुल कितने लॉट हैं" },
  { lang: "hi", intent: "count", text: "कितने लॉट बाकी हैं" },
  { lang: "hi", intent: "list", text: "सभी लॉट दिखाओ" },
  { lang: "hi", intent: "list", text: "बाकी लॉट की लिस्ट दिखाओ" },
  { lang: "hi", intent: "list", text: "हल्दी के सारे लॉट दिखाओ" },
  { lang: "hi", intent: "dispute", text: "लॉट 5 वजन गलत है शिकायत" },
  { lang: "hi", intent: "dispute", text: "लॉट 8 का भाव गलत है" },
  { lang: "hi", intent: "dispute", text: "लॉट 42 में पेमेंट विवाद" },
  { lang: "hi", intent: "repeat", text: "फिर से बोलिए" },
  { lang: "hi", intent: "repeat", text: "दोबारा सुनाओ" },
  { lang: "hi", intent: "slower", text: "थोड़ा धीरे बोलिए" },
  { lang: "hi", intent: "slower", text: "धीमी आवाज़ चालू करो" },
  { lang: "hi", intent: "switch_language", text: "हिंदी में बदलो" },
  { lang: "hi", intent: "switch_language", text: "अंग्रेज़ी में बोलो" }
];

test("offline TF-IDF intent classifier evaluation across 64 multilingual queries", () => {
  assert.ok(EVALUATION_SET.length >= 60, "Evaluation set must have at least 60 queries");

  const byLang = { en: { pass: 0, total: 0 }, ta: { pass: 0, total: 0 }, hi: { pass: 0, total: 0 } };
  const byIntent = {};
  for (const intent of INTENTS) byIntent[intent] = { pass: 0, total: 0 };

  let totalPass = 0;
  const misses = [];

  for (const item of EVALUATION_SET) {
    const { intent, confidence } = classifyIntent(item.text);
    byLang[item.lang].total++;
    byIntent[item.intent].total++;

    if (intent === item.intent) {
      totalPass++;
      byLang[item.lang].pass++;
      byIntent[item.intent].pass++;
    } else {
      misses.push(`"${item.text}" -> got ${intent} (${confidence}), expected ${item.intent}`);
    }
  }

  console.log("\n=== Intent Evaluation Report ===");
  console.log(
    `Overall: ${totalPass}/${EVALUATION_SET.length} (${((totalPass / EVALUATION_SET.length) * 100).toFixed(1)}%)`
  );
  for (const [lang, stats] of Object.entries(byLang)) {
    console.log(
      `  Lang [${lang}]: ${stats.pass}/${stats.total} (${((stats.pass / stats.total) * 100).toFixed(1)}%)`
    );
  }
  for (const [intent, stats] of Object.entries(byIntent)) {
    console.log(
      `  Intent [${intent}]: ${stats.pass}/${stats.total} (${((stats.pass / stats.total) * 100).toFixed(1)}%)`
    );
  }
  if (misses.length > 0) {
    console.log("  Misses:\n    " + misses.join("\n    "));
  }

  const overallAcc = totalPass / EVALUATION_SET.length;
  assert.ok(overallAcc >= 0.85, `Expected >= 85% accuracy, got ${(overallAcc * 100).toFixed(1)}%`);

  // Evaluate embedding-matcher cosine similarity pipeline (model ON simulation over n-gram vectors)
  const grouped = expandIntentTemplates();
  const vocab = new Map();
  const embedVector = (txt) => {
    const grams = charNgrams(txt);
    const vec = new Array(vocab.size).fill(0);
    for (const g of grams) {
      if (!vocab.has(g)) {
        vocab.set(g, vocab.size);
        vec.push(0);
      }
      vec[vocab.get(g)] += 1;
    }
    return vec;
  };
  for (const phrases of Object.values(grouped)) {
    for (const p of phrases) embedVector(p);
  }
  for (const item of EVALUATION_SET) embedVector(item.text);

  const padVec = (txt) => {
    const v = embedVector(txt);
    while (v.length < vocab.size) v.push(0);
    return v;
  };

  const embeddedExamples = [];
  for (const [intent, phrases] of Object.entries(grouped)) {
    for (const p of phrases) embeddedExamples.push({ intent, vec: padVec(p) });
  }

  const modelByLang = { en: { pass: 0, total: 0 }, ta: { pass: 0, total: 0 }, hi: { pass: 0, total: 0 } };
  const modelByIntent = {};
  for (const intent of INTENTS) modelByIntent[intent] = { pass: 0, total: 0 };
  let modelPass = 0;

  for (const item of EVALUATION_SET) {
    const { intent } = matchByEmbeddings(padVec(item.text), embeddedExamples);
    modelByLang[item.lang].total++;
    modelByIntent[item.intent].total++;
    if (intent === item.intent) {
      modelPass++;
      modelByLang[item.lang].pass++;
      modelByIntent[item.intent].pass++;
    }
  }

  console.log("\n=== Embedding Cosine-Similarity Pipeline Report (Model ON) ===");
  console.log(
    `Overall: ${modelPass}/${EVALUATION_SET.length} (${((modelPass / EVALUATION_SET.length) * 100).toFixed(1)}%)`
  );
  for (const [lang, stats] of Object.entries(modelByLang)) {
    const modelAcc = stats.pass / stats.total;
    const rulesAcc = byLang[lang].pass / byLang[lang].total;
    console.log(
      `  Lang [${lang}]: ${stats.pass}/${stats.total} (${(modelAcc * 100).toFixed(1)}%) vs rules ${(rulesAcc * 100).toFixed(1)}%`
    );
    if (EMBEDDING_INTENT_ENABLED && modelAcc < rulesAcc) {
      assert.fail(
        `Embedding model accuracy for "${lang}" (${(modelAcc * 100).toFixed(1)}%) is worse than rules (${(rulesAcc * 100).toFixed(1)}%)`
      );
    }
  }
});
