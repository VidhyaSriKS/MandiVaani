/* ============================================================================
 * Single Configuration Object for Utterance Parsing
 * Add new commodity synonyms, issue keywords, or number words here without
 * modifying any parsing logic in src/lib/parseUtterance.js.
 * ============================================================================ */

export const WORDS_CONFIG = {
  commoditySynonyms: {
    turmeric: [
      "turmeric", "manjal", "manchal", "haldi",
      "மஞ்சள்", "हल्दी"
    ],
    groundnut: [
      "groundnut", "ground nut", "peanut", "peanuts",
      "kadalai", "verkadalai", "nilakadalai", "moongfali", "mungfali",
      "நிலக்கடலை", "வேர்க்கடலை", "கடலை", "मूंगफली"
    ],
    maize: [
      "maize", "corn", "makka", "makka cholam", "makkacholam", "cholam",
      "சோளம்", "மக்காச்சோளம்", "मक्का"
    ]
  },

  // Priority order: dispute keywords match before weighment/payment so
  // phrases like "weight wrong" classify as "dispute".
  issueKeywords: [
    {
      type: "dispute",
      label: "dispute",
      keywords: [
        "dispute", "complaint", "weight wrong", "weight is wrong",
        "wrong", "mismatch", "difference", "less", "shortage", "problem", "issue",
        "தகராறு", "புகார்", "தவறு", "எடை தவறு", "குறைவு", "பிரச்சனை",
        "शिकायत", "विवाद", "गलत", "वजन गलत", "कम", "समस्या"
      ]
    },
    {
      type: "payment_status",
      label: "payment status",
      keywords: [
        "money not received", "payment status", "payment", "money", "pay", "paid",
        "cash", "amount", "bank", "account", "settled", "paisa", "paise",
        "பணம்", "காசு", "வங்கி", "கணக்கு", "பணம் வரவில்லை", "பேமெண்ட்", "பேமண்ட்",
        "पैसा", "पैसे", "भुगतान", "पेमेंट", "रुपये", "पैसे नहीं मिले"
      ]
    },
    {
      type: "weighment_pending",
      label: "weighment status",
      keywords: [
        "weighment", "weigh", "weight", "weighed", "slip", "scale", "kanta",
        "எடை", "சீட்டு", "எடை சீட்டு", "தராசு", "ஸ்லிப்", "சிலிப்", "வெயிட்மென்ட்",
        "तौल", "तौलाई", "पर्ची", "कांटा", "वजन", "स्लिप", "वेमेंट", "वेटमेंट"
      ]
    }
  ],

  lotPrefixes: [
    "lot number is", "lot no is", "lot number", "lot no", "lot is", "lot",
    "லாட் எண்", "லாட்",
    "लॉट नंबर", "लॉट संख्या", "लॉट"
  ],

  bagUnits: [
    "bags", "bag", "sacks", "sack", "packets", "packet", "mootai", "moottai",
    "மூட்டைகள்", "மூட்டை", "பை",
    "बोरी", "बोरियां", "बोरे", "बैग"
  ],

  // English, Tamil, and Hindi number words
  numberWords: {
    // English
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
    sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90,
    hundred: 100, thousand: 1000,

    // Tamil Unicode
    "பூஜ்ஜியம்": 0, "ஒன்று": 1, "ஒண்ணு": 1, "இரண்டு": 2, "ரெண்டு": 2,
    "மூன்று": 3, "மூணு": 3, "நான்கு": 4, "நாலு": 4, "ஐந்து": 5, "அஞ்சு": 5,
    "ஆறு": 6, "ஏழு": 7, "எட்டு": 8, "ஒன்பது": 9, "பத்து": 10,
    "பதினொன்று": 11, "பன்னிரண்டு": 12, "பதின்மூன்று": 13, "பதினான்கு": 14,
    "பதினைந்து": 15, "பதினாறு": 16, "பதினேழு": 17, "பதினெட்டு": 18, "பத்தொன்பது": 19,
    "இருபது": 20, "இருபத்தி": 20, "முப்பது": 30, "முப்பத்தி": 30,
    "நாற்பது": 40, "நாற்பத்தி": 40, "ஐம்பது": 50, "ஐம்பத்தி": 50,
    "அறுபது": 60, "அறுபத்தி": 60, "எழுபது": 70, "எழுபத்தி": 70,
    "எண்பது": 80, "எண்பத்தி": 80, "தொண்ணூறு": 90, "தொண்ணூற்றி": 90,
    "நூறு": 100, "நூற்றி": 100, "ஆயிரம்": 1000,

    // Common Tanglish
    onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5,
    aaru: 6, ezhu: 7, ettu: 8, ombadhu: 9, paththu: 10,
    padhinettu: 18, irubadhu: 20, muppadhu: 30, naappadhu: 40, naappathi: 40,
    aimbadhu: 50, arubadhu: 60, ezhubadhu: 70, enbadhu: 80, nooru: 100,

    // Hindi Devanagari
    "शून्य": 0, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
    "छह": 6, "छः": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10,
    "ग्यारह": 11, "बारह": 12, "तेरह": 13, "चौदह": 14, "पंद्रह": 15,
    "सोलह": 16, "सत्रह": 17, "अठारह": 18, "उन्नीस": 19, "बीस": 20,
    "इक्कीस": 21, "बाईस": 22, "तेईस": 23, "चौबीस": 24, "पच्चीस": 25,
    "तीस": 30, "चालीस": 40, "बयालीस": 42, "पचास": 50,
    "साठ": 60, "सत्तर": 70, "अस्सी": 80, "नब्बे": 90,
    "सौ": 100, "हज़ार": 1000, "हजार": 1000,

    // Common Hinglish
    ek: 1, do: 2, teen: 3, char: 4, paanch: 5, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10,
    bees: 20, tees: 30, chalis: 40, pachas: 50, sau: 100
  },

  // Transliteration & native-script loanword normalisation map
  transliterations: {
    "லாட்": "lot",
    "लॉट": "lot",
    "மூட்டை": "bags",
    "மூட்டைகள்": "bags",
    "बोरी": "bags",
    "बोरियां": "bags",
    "बोरे": "bags",
    "பேமெண்ட்": "payment",
    "பேமண்ட்": "payment",
    "பணம்": "payment",
    "पेमेंट": "payment",
    "पैसा": "payment",
    "पैसे": "payment",
    "भुगतान": "payment",
    "வெயிட்மென்ட்": "weighment",
    "எடை": "weighment",
    "वेटमेंट": "weighment",
    "तौल": "weighment",
    "वजन": "weighment",
    "சிலிப்": "slip",
    "ஸ்லிப்": "slip",
    "சீட்டு": "slip",
    "स्लिप": "slip",
    "पर्ची": "slip"
  },

  statusWords: {
    done: ["done", "completed", "complete", "finished", "weighed", "முடிந்தது", "हो गई", "हो गया", "पूरा"],
    pending: ["pending", "waiting", "not done", "not updated", "நிலுவை", "बाकी", "बकाया"],
    paid: ["paid", "settled", "received", "credited", "வழங்கப்பட்டது", "मिल गया", "हो गया"]
  },

  dateWords: {
    today: ["today", "இன்று", "आज"],
    tomorrow: ["tomorrow", "நாளை", "कल"],
    yesterday: ["yesterday", "நேற்று"]
  },

  negationWords: [
    "don't", "dont", "don", "do not", "not", "no", "without", "forgot",
    "theriyathu", "theriyadhu", "maranthuten",
    "தெரியாது", "இல்லை", "மறந்துவிட்டது",
    "नहीं", "पता नहीं", "भूल गया", "बिना"
  ],

  noLotPhrases: [
    "don't know lot number", "dont know lot number", "don't know the lot number",
    "don't know my lot number", "dont know my lot number",
    "forgot my lot number", "forgot the lot number", "forgot lot number", "no lot number",
    "without lot number", "lot number theriyathu", "lot number theriyadhu",
    "லாட் எண் தெரியாது", "லாட் நம்பர் தெரியாது", "லாட் நம்பர் மறந்துவிட்டது",
    "लॉट नंबर नहीं पता", "लॉट नंबर भूल गया", "लॉट नंबर नहीं है"
  ],

  cancelPhrases: [
    "cancel", "start again", "start over", "never mind", "nevermind", "forget it",
    "ரத்து செய்", "மீண்டும் தொடங்கு", "வேண்டாம்",
    "रद्द करें", "फिर से शुरू करें", "छोड़ो", "रहने दो"
  ],

  // Misrecognitions of "lot" and "bags" in clerk-side English speech
  clerkLotAliases: ["lord", "lottery", "lotte", "lock", "slot", "lat"],
  clerkBagAliases: ["backs", "bag", "bags", "box", "pags"]
};
