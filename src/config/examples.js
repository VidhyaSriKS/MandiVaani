/* ============================================================================
 * Intent Training Examples & Template Generator (Offline NLU)
 * ---------------------------------------------------------------------------
 * At least 20 example sentences per intent (status, find, count, list,
 * dispute, repeat, slower, switch_language) across ta, hi, en, and
 * code-mixed forms, plus a template expander for slot placeholders.
 * ============================================================================ */

export const INTENTS = [
  "status",
  "find",
  "count",
  "list",
  "dispute",
  "repeat",
  "slower",
  "switch_language",
  "no_lot_number"
];

export const BASE_EXAMPLES = {
  status: [
    // English
    "lot 42 payment status",
    "what is the status of lot 8",
    "lot 17 groundnut weighment slip updated",
    "is my lot 42 weighed yet",
    "when will payment come for lot 5",
    "money not received for lot 42",
    "check payment status for lot 15",
    "weighment status for lot 23",
    // Tamil
    "லாட் 42 பேமெண்ட் நிலை",
    "லாட் 8 பணம் வந்ததா",
    "லாட் 17 வெயிட்மென்ட் சிலிப் வந்ததா",
    "லாட் 42 எடை முடிந்ததா",
    "லாட் 5 பணம் எப்போது வரும்",
    "லாட் 23 நிலை என்ன",
    "லாட் 18 மூட்டை மஞ்சள் பேமெண்ட்",
    // Hindi
    "लॉट 42 पेमेंट स्थिति",
    "लॉट 8 पैसे कब मिलेंगे",
    "लॉट 17 वेटमेंट स्लिप अपडेट हुई क्या",
    "लॉट 42 की तौल हो गई क्या",
    "लॉट 5 भुगतान हुआ या नहीं",
    "लॉट 23 का स्टेटस बताओ",
    // Code-mixed
    "lot 42 manjal payment status",
    "lot 8 kadalai weighment slip"
  ],

  find: [
    // English
    "find lot 42",
    "search for lot 17",
    "look up lot 8",
    "where is lot 23",
    "get details of lot 5",
    "open lot 31 record",
    "show lot 58",
    "check lot 64",
    "which lot has turmeric",
    "which slot has turmeric",
    "I want to know which lot has turmeric in it",
    "which lot has 15 bags of turmeric",
    // Tamil
    "லாட் 42 தேடு",
    "லாட் 17 விவரம் காட்டு",
    "லாட் 8 எங்கே உள்ளது",
    "லாட் 23 பதிவு பார்",
    "லாட் 5 விவரம் வேண்டும்",
    "லாட் 31 தகவல்",
    "லாட் 58 கண்டுபிடி",
    // Hindi
    "लॉट 42 खोजो",
    "लॉट 17 दिखाओ",
    "लॉट 8 कहाँ है",
    "लॉट 23 की जानकारी दो",
    "लॉट 5 का रिकॉर्ड दिखाओ",
    "लॉट 31 ढूंढो",
    // Code-mixed
    "find lot 42 manjal",
    "lot 17 details dikhao"
  ],

  count: [
    // English
    "how many bags in lot 42",
    "how many lots are there",
    "count total lots",
    "number of bags in lot 8",
    "how many bags of turmeric in lot 15",
    "total bags count",
    "how many pending lots",
    "bag count for lot 23",
    "how many groundnut lots",
    // Tamil
    "லாட் 42 இல் எத்தனை மூட்டை",
    "மொத்தம் எத்தனை லாட் உள்ளது",
    "எத்தனை மூட்டைகள் உள்ளன",
    "லாட் 8 மூட்டை எண்ணிக்கை",
    "நிலுவையில் எத்தனை லாட்",
    "லாட் 17 எத்தனை மூட்டை நிலக்கடலை",
    "மொத்த மூட்டை எவ்வளவு",
    // Hindi
    "लॉट 42 में कितनी बोरी हैं",
    "कुल कितने लॉट हैं",
    "लॉट 8 में बोरी की गिनती बताओ",
    "कितने लॉट बाकी हैं",
    "लॉट 15 में कितनी बोरी हल्दी है",
    "कुल बोरी कितनी है",
    // Code-mixed
    "lot 42 mein kitni bags hain",
    "lot 8 ethanai bags"
  ],

  list: [
    // English
    "list all lots",
    "show all lots",
    "show pending lots",
    "list unpaid lots",
    "which lots are pending",
    "show all records",
    "list all turmeric lots",
    "give me the list of lots",
    // Tamil
    "எல்லா லாட்களையும் காட்டு",
    "அனைத்து லாட் பட்டியல்",
    "நிலுவையில் உள்ள லாட்கள் எவை",
    "பணம் வராத லாட்கள் காட்டு",
    "எல்லா பதிவுகளையும் காட்டு",
    "மஞ்சள் லாட்கள் பட்டியல்",
    "வெயிட்மென்ட் முடியாத லாட்கள்",
    // Hindi
    "सभी लॉट दिखाओ",
    "सारे लॉट की लिस्ट दिखाओ",
    "बाकी लॉट कौन से हैं",
    "जिनका पेमेंट बाकी है वो लॉट दिखाओ",
    "पूरी सूची दिखाओ",
    "हल्दी के सभी लॉट दिखाओ",
    // Code-mixed
    "sabhi lots list karo",
    "pending lots list"
  ],

  dispute: [
    // English
    "lot 5 weight is wrong",
    "raise a dispute on lot 42",
    "complaint about lot 8 payment",
    "bag count is wrong for lot 23",
    "rate is wrong on lot 17",
    "weight mismatch in lot 58",
    "there is a problem with lot 31",
    "shortage in weight for lot 42",
    "i want to raise a complaint",
    "i have a problem",
    "complaint",
    "dispute",
    "my weight is wrong",
    "raise a complaint",
    "புகார் பதிவு செய்",
    "எனக்கு ஒரு பிரச்சனை",
    "मुझे शिकायत दर्ज करनी है",
    "मेरा वजन गलत है",
    "शिकायत",
    // Tamil
    "லாட் 5 எடை தவறு",
    "லாட் 42 புகார் பதிவு செய்",
    "லாட் 8 விலை தவறாக உள்ளது",
    "லாட் 23 மூட்டை எண்ணிக்கை தவறு",
    "லாட் 17 எடை குறைவு",
    "லாட் 58 தகராறு உள்ளது",
    "லாட் 31 பேமெண்ட் பிரச்சனை",
    // Hindi
    "लॉट 5 वजन गलत है",
    "लॉट 42 पर शिकायत दर्ज करें",
    "लॉट 8 का भाव गलत है",
    "लॉट 23 बोरी की संख्या गलत है",
    "लॉट 17 में वजन कम है",
    "लॉट 58 में गड़बड़ है",
    "लॉट 31 पेमेंट विवाद",
    // Code-mixed
    "lot 5 weight galat hai शिकायत",
    "lot 42 edai thavaru complaint"
  ],

  repeat: [
    // English
    "repeat that please",
    "say that again",
    "please repeat",
    "replay the message",
    "tell me again",
    "i did not hear, repeat",
    "can you say it once more",
    "speak again",
    // Tamil
    "மீண்டும் சொல்லுங்கள்",
    "மறுபடி சொல்லு",
    "திரும்பச் சொல்லுங்கள்",
    "கேட்கவில்லை மீண்டும் பேசுங்கள்",
    "இன்னொரு முறை சொல்லுங்கள்",
    "மறுபடி கேள்",
    "மீண்டும் ஒருமுறை",
    // Hindi
    "फिर से बोलिए",
    "दोबारा बताओ",
    "एक बार फिर कहें",
    "सुनाई नहीं दिया फिर से बोलें",
    "वापस बोलो",
    "दोबारा सुनाओ",
    // Code-mixed
    "please repeat பண்ணுங்க",
    "ek baar repeat karo"
  ],

  slower: [
    // English
    "speak slower please",
    "slow down",
    "talk slowly",
    "turn on slow speech",
    "too fast, speak slowly",
    "can you speak a bit slower",
    "slow voice mode",
    "read slowly",
    // Tamil
    "மெதுவாக பேசுங்கள்",
    "கொஞ்சம் மெதுவாக சொல்லுங்கள்",
    "வேகமாக உள்ளது மெதுவாக பேசு",
    "மெதுவான குரல்",
    "நிதானமாக சொல்லுங்கள்",
    "மெதுவாக வாசியுங்கள்",
    "ஸ்லோவாக பேசுங்கள்",
    // Hindi
    "धीरे बोलिए",
    "थोड़ा धीरे बोलें",
    "बहुत तेज़ है धीरे बोलो",
    "धीमी आवाज़ चालू करो",
    "आराम से बोलिए",
    "धीरे पढ़ो",
    // Code-mixed
    "slow ஆக பேசுங்கள்",
    "thoda slow bolo"
  ],

  switch_language: [
    // English
    "switch to tamil",
    "change language to hindi",
    "speak in english",
    "change language",
    "use tamil language",
    "switch to hindi",
    "english please",
    "i want tamil",
    // Tamil
    "தமிழ் மொழிக்கு மாற்று",
    "ஆங்கிலத்தில் பேசுங்கள்",
    "இந்தியில் மாற்று",
    "மொழியை மாற்று",
    "தமிழில் சொல்லுங்கள்",
    "தமிழ் வேண்டும்",
    "மொழி மாற்றம்",
    // Hindi
    "हिंदी में बदलो",
    "तमिल में बात करो",
    "अंग्रेज़ी में बोलो",
    "भाषा बदलो",
    "हिंदी भाषा चुनो",
    "अंग्रेज़ी में करो",
    // Code-mixed
    "tamil mein switch karo",
    "language change பண்ணு"
  ],

  no_lot_number: [
    // English
    "i don't know lot number",
    "i don't know the lot number",
    "i forgot my lot number",
    "no lot number",
    "i do not have my lot number",
    "without lot number",
    "forgot lot number",
    // Tamil
    "லாட் எண் தெரியாது",
    "லாட் நம்பர் தெரியாது",
    "என் லாட் எண் மறந்துவிட்டது",
    "லாட் எண் இல்லை",
    "லாட் நம்பர் நினைவில் இல்லை",
    "லாட் எண் தெரியவில்லை",
    // Hindi
    "लॉट नंबर नहीं पता",
    "मुझे लॉट नंबर नहीं पता",
    "मैं लॉट नंबर भूल गया",
    "लॉट नंबर याद नहीं है",
    "बिना लॉट नंबर के",
    "लॉट नंबर नहीं है",
    // Code-mixed
    "lot number theriyathu",
    "lot number nahi pata"
  ]
};

const TEMPLATE_SLOTS = {
  en: [
    { lot: "17", commodity: "groundnut", bags: "25" },
    { lot: "42", commodity: "turmeric", bags: "18" },
    { lot: "5", commodity: "maize", bags: "20" }
  ],
  ta: [
    { lot: "17", commodity: "நிலக்கடலை", bags: "25" },
    { lot: "42", commodity: "மஞ்சள்", bags: "18" },
    { lot: "5", commodity: "சோளம்", bags: "20" }
  ],
  hi: [
    { lot: "17", commodity: "मूंगफली", bags: "25" },
    { lot: "42", commodity: "हल्दी", bags: "18" },
    { lot: "5", commodity: "मक्का", bags: "20" }
  ]
};

const INTENT_TEMPLATES = {
  status: {
    en: ["lot {lot} {commodity} payment", "status of lot {lot}"],
    ta: ["லாட் {lot} {commodity} பேமெண்ட் நிலை", "லாட் {lot} வெயிட்மென்ட்"],
    hi: ["लॉट {lot} {commodity} पेमेंट", "लॉट {lot} वेटमेंट स्थिति"]
  },
  find: {
    en: ["find lot {lot} {commodity}", "lookup lot {lot}"],
    ta: ["லாட் {lot} {commodity} தேடு", "லாட் {lot} காட்டு"],
    hi: ["लॉट {lot} {commodity} खोजो", "लॉट {lot} दिखाओ"]
  },
  count: {
    en: ["how many bags in lot {lot}"],
    ta: ["லாட் {lot} எத்தனை மூட்டை"],
    hi: ["लॉट {lot} में कितनी बोरी"]
  },
  dispute: {
    en: ["lot {lot} {commodity} weight wrong"],
    ta: ["லாட் {lot} {commodity} எடை தவறு"],
    hi: ["लॉट {lot} {commodity} वजन गलत"]
  }
};

/**
 * Expand slot templates into concrete training sentences.
 */
export function expandIntentTemplates() {
  const expanded = {};
  for (const intent of INTENTS) {
    expanded[intent] = [...(BASE_EXAMPLES[intent] || [])];
  }

  for (const [intent, byLang] of Object.entries(INTENT_TEMPLATES)) {
    for (const [lang, templates] of Object.entries(byLang)) {
      for (const tpl of templates) {
        for (const slot of TEMPLATE_SLOTS[lang]) {
          expanded[intent].push(
            tpl
              .replace("{lot}", slot.lot)
              .replace("{commodity}", slot.commodity)
              .replace("{bags}", slot.bags)
          );
        }
      }
    }
  }

  return expanded;
}
