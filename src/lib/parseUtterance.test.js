import test from "node:test";
import assert from "node:assert/strict";
import { parseUtterance, wordsToNumber } from "./parseUtterance.js";

/* ============================================================================
 * Parser Tests — 15+ phrases across English, Tamil, Hindi, and code-mixed
 * ============================================================================ */

// === English ===

test("parses standard English lot, bags, commodity, and weighment slip", () => {
  const res = parseUtterance("Lot 42, 18 bags of turmeric, weighment slip not updated yet.");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "turmeric",
    bags: 18,
    issueType: "weighment_pending"
  });
});

test("parses unseen phrasing: my maize lot 5, weight is wrong", () => {
  const res = parseUtterance("my maize lot 5, weight is wrong.");
  assert.deepEqual(res, {
    lotNumber: "5",
    commodity: "maize",
    bags: null,
    issueType: "dispute"
  });
});

test("parses English number words for both lot and bags", () => {
  const res = parseUtterance("twenty five bags groundnut for lot seventeen payment status");
  assert.deepEqual(res, {
    lotNumber: "17",
    commodity: "groundnut",
    bags: 25,
    issueType: "payment_status"
  });
});

test("parses adjacent number words without commas (lot forty two eighteen bags)", () => {
  const res = parseUtterance("lot forty two eighteen bags manjal money not received");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "turmeric",
    bags: 18,
    issueType: "payment_status"
  });
});

test("parses multi-hundred English lot numbers", () => {
  const res = parseUtterance("50 bags corn lot number two hundred thirty four");
  assert.deepEqual(res, {
    lotNumber: "234",
    commodity: "maize",
    bags: 50,
    issueType: "status_check"
  });
});

// === Tamil ===

test("parses Tamil Unicode query with number words and manjal", () => {
  const res = parseUtterance("லாட் நாற்பத்தி இரண்டு 18 மூட்டை மஞ்சள் பணம் வரவில்லை");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "turmeric",
    bags: 18,
    issueType: "payment_status"
  });
});

test("parses Tamil query with groundnut and dispute", () => {
  const res = parseUtterance("லாட் 23, 12 மூட்டை நிலக்கடலை எடை தவறு புகார்");
  assert.deepEqual(res, {
    lotNumber: "23",
    commodity: "groundnut",
    bags: 12,
    issueType: "dispute"
  });
});

test("parses Tamil code-mixed weighment slip query", () => {
  const res = parseUtterance("lot 8 மஞ்சள் weighment slip இன்னும் வரவில்லை");
  assert.deepEqual(res, {
    lotNumber: "8",
    commodity: "turmeric",
    bags: null,
    issueType: "weighment_pending"
  });
});

test("parses pure Tamil-script loanwords (லாட், மூட்டை, வெயிட்மென்ட், சிலிப்)", () => {
  const res = parseUtterance("லாட் 42, 18 மூட்டை மஞ்சள், வெயிட்மென்ட் சிலிப் இல்லை");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "turmeric",
    bags: 18,
    issueType: "weighment_pending"
  });
});

test("parses pure Tamil-script payment loanword (பேமெண்ட்)", () => {
  const res = parseUtterance("லாட் 17 நிலக்கடலை பேமெண்ட் நிலை");
  assert.deepEqual(res, {
    lotNumber: "17",
    commodity: "groundnut",
    bags: null,
    issueType: "payment_status"
  });
});

// === Hindi ===

test("parses Hindi query with haldi and payment", () => {
  const res = parseUtterance("लॉट 42, 18 बोरी हल्दी, पैसे नहीं मिले");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "turmeric",
    bags: 18,
    issueType: "payment_status"
  });
});

test("parses Hindi number words with moongfali and weighment slip", () => {
  const res = parseUtterance("लॉट बयालीस पच्चीस बोरी मूंगफली तौल पर्ची");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "groundnut",
    bags: 25,
    issueType: "weighment_pending"
  });
});

test("parses Hindi query with makka and dispute", () => {
  const res = parseUtterance("मेरा लॉट 58, 40 बोरी मक्का, वजन गलत है शिकायत");
  assert.deepEqual(res, {
    lotNumber: "58",
    commodity: "maize",
    bags: 40,
    issueType: "dispute"
  });
});

test("parses Hindi code-mixed payment query", () => {
  const res = parseUtterance("lot 15 हल्दी payment कब मिलेगा");
  assert.deepEqual(res, {
    lotNumber: "15",
    commodity: "turmeric",
    bags: null,
    issueType: "payment_status"
  });
});

test("parses pure Hindi-script loanwords (लॉट, बोरी, पेमेंट)", () => {
  const res = parseUtterance("लॉट 42, 18 बोरी हल्दी, पेमेंट नहीं मिला");
  assert.deepEqual(res, {
    lotNumber: "42",
    commodity: "turmeric",
    bags: 18,
    issueType: "payment_status"
  });
});

test("parses pure Hindi-script weighment loanword (वेटमेंट स्लिप)", () => {
  const res = parseUtterance("लॉट 17 मूंगफली वेटमेंट स्लिप");
  assert.deepEqual(res, {
    lotNumber: "17",
    commodity: "groundnut",
    bags: null,
    issueType: "weighment_pending"
  });
});

// === Code-mixed / Tanglish / Hinglish ===

test("parses Tanglish kadalai and weighment check", () => {
  const res = parseUtterance("is lot eight kadalai weighed yet");
  assert.deepEqual(res, {
    lotNumber: "8",
    commodity: "groundnut",
    bags: null,
    issueType: "weighment_pending"
  });
});

test("parses Hinglish query with peanut and amount", () => {
  const res = parseUtterance("lot das bees bag peanut paisa nahi mila");
  assert.deepEqual(res, {
    lotNumber: "10",
    commodity: "groundnut",
    bags: 20,
    issueType: "payment_status"
  });
});

test("parses a simple lot number only query as status_check", () => {
  const res = parseUtterance("lot 104");
  assert.deepEqual(res, {
    lotNumber: "104",
    commodity: null,
    bags: null,
    issueType: "status_check"
  });
});

// === wordsToNumber standalone tests ===

test("wordsToNumber handles standalone numbers cleanly", () => {
  assert.equal(wordsToNumber("seventeen"), 17);
  assert.equal(wordsToNumber("பன்னிரண்டு"), 12);
  assert.equal(wordsToNumber("अठारह"), 18);
});
