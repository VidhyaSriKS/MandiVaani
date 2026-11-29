/* ============================================================================
 * Central Translation Strings for MandiVaani
 * ---------------------------------------------------------------------------
 * Every user-visible string on the Farmer page lives here, keyed by language
 * code (ta, hi, en). The Clerk page stays English-only.
 *
 * Loanwords are written in the local script (never Latin letters) for ta/hi:
 *   Tamil: லாட், வெயிட்மென்ட், சிலிப், பேமெண்ட்
 *   Hindi: लॉट, वेटमेंट, स्लिप, पेमेंट
 * Only digits and the brand name "MandiVaani" use ASCII/Latin in ta and hi.
 *
 * Template placeholders use {name} syntax, interpolated by the t() function.
 * ============================================================================ */

const strings = {
  /* ---------- branding / header ---------- */
  headerSubtitle: {
    ta: "தமிழ்நாடு மண்டி குரல் உதவி",
    hi: "कृषि मंडी आवाज़ सहायक",
    en: "Agricultural Mandi Voice Assistant"
  },

  /* ---------- step labels ---------- */
  progressLabel: {
    ta: "நிலைகள்",
    hi: "प्रगति",
    en: "Progress"
  },
  stepSpeak: {
    ta: "1. பேசுங்கள்",
    hi: "1. बोलें",
    en: "1. Speak"
  },
  stepConfirm: {
    ta: "2. உறுதிசெய்",
    hi: "2. पुष्टि करें",
    en: "2. Confirm"
  },
  stepStatus: {
    ta: "3. நிலை",
    hi: "3. स्थिति",
    en: "3. Status"
  },

  /* ---------- mic button ---------- */
  micIdle: {
    ta: "பேசுங்கள்",
    hi: "बोलें",
    en: "TAP TO SPEAK"
  },
  micListening: {
    ta: "கேட்கிறது...",
    hi: "सुन रहा हूँ...",
    en: "LISTENING..."
  },
  micHint: {
    ta: "மைக்கைத் தட்டி பேசுங்கள்",
    hi: "माइक दबाकर बोलें",
    en: "Tap the microphone to speak"
  },
  micHintUnavailable: {
    ta: "கீபேடு அல்லது உரைப் பெட்டியைப் பயன்படுத்தவும்",
    hi: "कीपैड या टेक्स्ट बॉक्स इस्तेमाल करें",
    en: "Use keypad or text box below"
  },
  micListeningHint: {
    ta: "கேட்கிறது... இப்போது பேசுங்கள்",
    hi: "सुन रहा हूँ... अब बोलें",
    en: "Listening... speak now"
  },
  thinkingStatus: {
    ta: "சிந்திக்கிறது...",
    hi: "सोच रहा हूँ...",
    en: "Thinking..."
  },
  demoDataLabel: {
    ta: "மாதிரி தரவு",
    hi: "नमूना डेटा",
    en: "Demo data"
  },
  howToTryTitle: {
    ta: "பயன்படுத்தும் முறை",
    hi: "उपयोग करने का तरीका",
    en: "How to try"
  },
  howToTryStep1: {
    ta: "மைக்கைத் தட்டி (அல்லது மாதிரி வரியை) உங்கள் லாட் எண்ணைச் சொல்லுங்கள்.",
    hi: "माइक दबाएं (या उदाहरण चुनें) और अपना लॉट नंबर बोलें।",
    en: "Tap the mic (or a sample phrase) and say your lot number."
  },
  howToTryStep2: {
    ta: "விவரங்களை ஆம் அல்லது இல்லை என உறுதிசெய்யுங்கள்.",
    hi: "हाँ या नहीं से विवरण की पुष्टि करें।",
    en: "Confirm the details with Yes or No."
  },
  howToTryStep3: {
    ta: "வெயிட்மென்ட் மற்றும் பேமெண்ட் நிலையைக் கேளுங்கள், அல்லது புகார் பதிவு செய்யுங்கள்.",
    hi: "वेटमेंट और पेमेंट की स्थिति सुनें, या शिकायत दर्ज करें।",
    en: "Hear your weighment and payment status, or raise a complaint."
  },

  /* ---------- greeting ---------- */
  greeting: {
    ta: "வணக்கம். தயவுசெய்து உங்கள் லாட் எண்ணையும் கேள்வியையும் சொல்லுங்கள்.",
    hi: "नमस्ते। कृपया अपना लॉट नंबर और सवाल बताएं।",
    en: "Vanakkam. Please tell me your lot number and your question."
  },

  /* ---------- audio controls ---------- */
  replay: {
    ta: "மறுபடி கேள்",
    hi: "फिर से सुनें",
    en: "Replay"
  },
  slowSpeechOn: {
    ta: "மெதுவாக: இயக்கம்",
    hi: "धीमी आवाज़: चालू",
    en: "Slow Speech: ON"
  },
  slowSpeechOff: {
    ta: "மெதுவாக: நிறுத்தம்",
    hi: "धीमी आवाज़: बंद",
    en: "Slow Speech: OFF"
  },

  /* ---------- try-saying & manual ---------- */
  trySaying: {
    ta: "இவ்வாறு சொல்லுங்கள்",
    hi: "ऐसे बोलें",
    en: "Try saying"
  },
  typeOrKeypad: {
    ta: "டைப் / கீபேடு",
    hi: "टाइप / कीपैड",
    en: "Type or keypad"
  },
  hideKeypadType: {
    ta: "மறை",
    hi: "छुपाएं",
    en: "Hide keypad / type"
  },

  /* ---------- you-said & reply labels ---------- */
  youSaid: {
    ta: "நீங்கள் சொன்னது",
    hi: "आपने कहा",
    en: "You said"
  },
  mandivaaniLabel: {
    ta: "MandiVaani",
    hi: "MandiVaani",
    en: "MandiVaani"
  },

  /* ---------- confirmation ---------- */
  yes: {
    ta: "ஆம்",
    hi: "हाँ",
    en: "Yes"
  },
  no: {
    ta: "இல்லை",
    hi: "नहीं",
    en: "No"
  },
  confirmPrompt: {
    ta: "லாட் {lot}, {bags} மூட்டை, {commodity}, {issue}. இது சரியா?",
    hi: "लॉट {lot}, {bags} बोरी, {commodity}, {issue}. क्या यह सही है?",
    en: "Lot {lot}, {bags} bags, {commodity}, {issue}. Correct?"
  },
  confirmPromptNoBags: {
    ta: "லாட் {lot}, {commodity}, {issue}. இது சரியா?",
    hi: "लॉट {lot}, {commodity}, {issue}. क्या यह सही है?",
    en: "Lot {lot}, {commodity}, {issue}. Correct?"
  },
  mismatchPrompt: {
    ta: "பதிவில் லாட் {lot}: {bags} மூட்டை {commodity} என உள்ளது. இது சரியா?",
    hi: "रिकॉर्ड में लॉट {lot}: {bags} बोरी {commodity} दर्ज है। क्या यह सही है?",
    en: "Record shows Lot {lot}: {bags} bags {commodity}. Is that correct?"
  },
  offerMismatchTicket: {
    ta: "விவரம் பொருந்தவில்லை என புகார் பதிவு செய்யவா?",
    hi: "क्या आप विवरण मेल न खाने की शिकायत दर्ज करना चाहते हैं?",
    en: "Would you like to raise a details mismatch ticket?"
  },
  raiseMismatchTicket: {
    ta: "விவரம் பொருந்தவில்லை புகார் பதிவு செய்",
    hi: "विवरण अंतर शिकायत दर्ज करें",
    en: "Raise Details Mismatch Ticket"
  },
  mismatchTicketCreated: {
    ta: "விவரம் பொருந்தவில்லை புகார் எண் {id} பதிவு செய்யப்பட்டது. கிளார்க்கிற்கு தகவல் தெரிவிக்கப்பட்டுள்ளது.",
    hi: "विवरण अंतर शिकायत संख्या {id} दर्ज हो गई है। क्लर्क को सूचित कर दिया गया है।",
    en: "Details mismatch ticket {id} created. The clerk has been informed."
  },
  badgeMismatch: {
    ta: "விவரம் வேறுபாடு",
    hi: "विवरण अंतर",
    en: "DETAILS MISMATCH"
  },

  /* ---------- offline NLU dialogue policy & intents ---------- */
  didYouMean: {
    ta: "நீங்கள் கேட்டது: {intent} — இதுவா?",
    hi: "क्या आपका मतलब यह है: {intent}?",
    en: "Did you mean: {intent}?"
  },
  slotFillPrompt: {
    ta: "தயவுசெய்து உங்கள் லாட் எண், அல்லது பயிர் மற்றும் மூட்டை எண்ணிக்கையைச் சொல்லுங்கள்.",
    hi: "कृपया अपना लॉट नंबर, या अपनी फसल और बोरी की संख्या बताएं।",
    en: "Please tell me your lot number, or your crop and bags."
  },
  intentStatus: {
    ta: "லாட் நிலை சரிபார்ப்பு",
    hi: "लॉट स्थिति जांच",
    en: "check lot status"
  },
  intentFind: {
    ta: "லாட் தேடல்",
    hi: "लॉट खोजें",
    en: "find a lot"
  },
  intentCount: {
    ta: "எண்ணிக்கை",
    hi: "गिनती",
    en: "count lots or bags"
  },
  intentList: {
    ta: "லாட் பட்டியல்",
    hi: "लॉट सूची",
    en: "list lots"
  },
  intentDispute: {
    ta: "புகார் பதிவு",
    hi: "शिकायत दर्ज करें",
    en: "raise a dispute"
  },
  intentRepeat: {
    ta: "மறுபடி சொல்",
    hi: "दोबारा बोलें",
    en: "repeat last message"
  },
  intentSlower: {
    ta: "மெதுவாகப் பேசு",
    hi: "धीरे बोलें",
    en: "speak slower"
  },
  intentSwitchLanguage: {
    ta: "மொழி மாற்றம்",
    hi: "भाषा बदलें",
    en: "switch language"
  },
  slowSpeechEnabled: {
    ta: "மெதுவான குரல் இயக்கப்பட்டது.",
    hi: "धीमी आवाज़ चालू कर दी गई है।",
    en: "Slow speech is now on."
  },
  languageSwitched: {
    ta: "தமிழ் மொழிக்கு மாற்றப்பட்டது.",
    hi: "हिंदी भाषा में बदल दिया गया है।",
    en: "Switched to English."
  },
  countSummary: {
    ta: "மொத்தம் {total} லாட்கள் உள்ளன. {pending} லாட்கள் நிலுவையில் உள்ளன.",
    hi: "कुल {total} लॉट हैं। {pending} लॉट बाकी हैं।",
    en: "There are {total} lots in total, with {pending} pending."
  },
  listSummary: {
    ta: "தற்போது {total} லாட்கள் உள்ளன: {lots}.",
    hi: "अभी {total} लॉट हैं: {lots}।",
    en: "Current {total} lots: {lots}."
  },
  understoodPrefix: {
    ta: "நான் புரிந்துகொண்டது",
    hi: "मैंने समझा",
    en: "I understood"
  },
  searchSingleMatch: {
    ta: "லாட் {lot}, {commodity}, {bags} மூட்டை கிடைத்தது. இது உங்கள் லாட் தானா?",
    hi: "लॉट {lot}, {commodity}, {bags} बोरी मिला है। क्या यह आपका लॉट है?",
    en: "I found Lot {lot}, {commodity}, {bags} bags. Is this your lot?"
  },
  searchMatchItem: {
    ta: "லாட் {lot} ({commodity}, {bags} மூட்டை)",
    hi: "लॉट {lot} ({commodity}, {bags} बोरी)",
    en: "Lot {lot} ({commodity}, {bags} bags)"
  },
  searchMultiMatch: {
    ta: "{count} லாட்கள் பொருந்துகின்றன: {summaries} இதில் எது உங்கள் லாட்?",
    hi: "{count} लॉट मेल खाते हैं: {summaries} इनमें से कौन सा आपका लॉट है?",
    en: "{count} lots match: {summaries} Which one is yours?"
  },
  searchManyMatch: {
    ta: "{count} லாட்கள் பொருந்துகின்றன. எத்தனை மூட்டை, அல்லது உங்கள் லாட் எண் என்ன?",
    hi: "{count} लॉट मेल खाते हैं। कितनी बोरी हैं, या आपका लॉट नंबर क्या है?",
    en: "{count} lots match. How many bags, or what is your lot number?"
  },
  noLotNumberReply: {
    ta: "பரவாயில்லை. உங்கள் பயிரையும் எத்தனை மூட்டை என்பதையும் சொல்லுங்கள், உதாரணம் '18 மூட்டை மஞ்சள்'.",
    hi: "कोई बात नहीं। अपनी फसल और कितनी बोरी हैं यह बताएं, जैसे '18 बोरी हल्दी'।",
    en: "No problem. Tell me your crop and how many bags, for example '18 bags of turmeric'."
  },
  intentNoLotNumber: {
    ta: "லாட் எண் தெரியவில்லை",
    hi: "लॉट नंबर नहीं पता",
    en: "no lot number"
  },
  searchNoMatch: {
    ta: "பொருந்தும் லாட் எதுவும் கிடைக்கவில்லை. கீபேடில் லாட் எண் உள்ளிடுங்கள் அல்லது கிளார்க்கை அழையுங்கள்.",
    hi: "कोई मेल खाने वाला लॉट नहीं मिला। कीपैड पर लॉट नंबर दर्ज करें या क्लर्क को कॉल करें।",
    en: "No matching lot was found. Please enter your lot number on the keypad or call the clerk."
  },
  countFilteredSummary: {
    ta: "{count} பொருந்தும் லாட்கள் உள்ளன.",
    hi: "{count} मेल खाने वाले लॉट हैं।",
    en: "{count} matching lots found."
  },

  /* ---------- parsed pills ---------- */
  lotLabel: {
    ta: "லாட் {lot}",
    hi: "लॉट {lot}",
    en: "Lot {lot}"
  },
  bagsLabel: {
    ta: "{bags} மூட்டை",
    hi: "{bags} बोरी",
    en: "{bags} bags"
  },

  /* ---------- issue labels ---------- */
  issueDispute: {
    ta: "புகார்",
    hi: "शिकायत",
    en: "dispute"
  },
  issuePayment: {
    ta: "பேமெண்ட் நிலை",
    hi: "पेमेंट स्थिति",
    en: "payment status"
  },
  issueWeighment: {
    ta: "வெயிட்மென்ட் நிலை",
    hi: "वेटमेंट स्थिति",
    en: "weighment status"
  },
  issueStatusCheck: {
    ta: "நிலை சரிபார்ப்பு",
    hi: "स्थिति जांच",
    en: "status check"
  },

  /* ---------- lookup results & status badges ---------- */
  lotNotFound: {
    ta: "லாட் {lot} கிடைக்கவில்லை. கிளார்க்கை அழைக்கவும்.",
    hi: "लॉट {lot} नहीं मिला। कृपया क्लर्क को कॉल करें।",
    en: "I can't find Lot {lot}. Please call the clerk."
  },
  statusNotUpdated: {
    ta: "நிலை இன்னும் புதுப்பிக்கப்படவில்லை.",
    hi: "स्थिति अभी अपडेट नहीं हुई है।",
    en: "Status not updated yet."
  },
  wouldYouRaiseQuery: {
    ta: "நீங்கள் ஒரு கேள்வி எழுப்ப விரும்புகிறீர்களா?",
    hi: "क्या आप एक सवाल दर्ज करना चाहते हैं?",
    en: "Would you like to raise a query?"
  },
  badgeNotFound: {
    ta: "கிடைக்கவில்லை",
    hi: "नहीं मिला",
    en: "NOT FOUND"
  },
  badgeNotUpdated: {
    ta: "புதுப்பிக்கவில்லை",
    hi: "अपडेट नहीं",
    en: "NOT UPDATED"
  },
  badgeComplete: {
    ta: "முடிந்தது",
    hi: "पूरा हुआ",
    en: "COMPLETE"
  },
  badgePaymentPending: {
    ta: "பேமெண்ட் நிலுவை",
    hi: "पेमेंट बाकी",
    en: "PAYMENT PENDING"
  },
  badgeWeighmentPending: {
    ta: "வெயிட்மென்ட் நிலுவை",
    hi: "वेटमेंट बाकी",
    en: "WEIGHMENT PENDING"
  },
  badgeDisputeTicket: {
    ta: "புகார் பதிவு",
    hi: "शिकायत टिकट",
    en: "DISPUTE TICKET"
  },
  statusValueNotFound: {
    ta: "கிடைக்கவில்லை",
    hi: "नहीं मिला",
    en: "Not Found"
  },
  statusValueDonePaid: {
    ta: "முடிந்தது & வழங்கப்பட்டது",
    hi: "पूरा हुआ और भुगतान हो गया",
    en: "Done & Paid"
  },
  statusValueWeighedPayPending: {
    ta: "எடை முடிந்தது / பேமெண்ட் நிலுவை",
    hi: "तौल हो गई / पेमेंट बाकी",
    en: "Weighed / Pay Pending"
  },
  statusValueWeighmentPending: {
    ta: "வெயிட்மென்ட் நிலுவை",
    hi: "वेटमेंट बाकी",
    en: "Weighment Pending"
  },
  statusValueOpenTicket: {
    ta: "திறந்த நிலை ({id})",
    hi: "खुला ({id})",
    en: "Open ({id})"
  },
  disputeSummary: {
    ta: "லாட் {lot} மீது {category} புகார் எண் {id} பதிவு செய்யப்பட்டது.",
    hi: "लॉट {lot} के लिए {category} शिकायत संख्या {id} दर्ज की गई।",
    en: "Ticket {id} created for {category} dispute on Lot {lot}."
  },

  /* ---------- dispute ---------- */
  disputeQuestion: {
    ta: "இது எடை, விலை, அல்லது பேமெண்ட் பற்றியதா?",
    hi: "क्या यह वजन, भाव या पेमेंट के बारे में है?",
    en: "Is it about weight, rate or payment?"
  },
  disputeAskLot: {
    ta: "சரி. எந்த லாட் எண் பற்றிய புகார்?",
    hi: "ठीक है। यह किस लॉट नंबर के बारे में है?",
    en: "Sure. Which lot number is it about?"
  },
  disputeReadback: {
    ta: "லாட் {lot} மீது {category} புகார். இது சரியா?",
    hi: "लॉट {lot} के लिए {category} शिकायत। क्या यह सही है?",
    en: "Complaint about {category} for Lot {lot}. Correct?"
  },
  noLotFindPrompt: {
    ta: "பரவாயில்லை. உங்கள் பயிரையும் எத்தனை மூட்டை என்பதையும் சொல்லுங்கள், உதாரணம் '20 மூட்டை சோளம்'.",
    hi: "कोई बात नहीं। अपनी फसल और कितनी बोरी हैं यह बताएं, जैसे '20 बोरी मक्का'।",
    en: "No problem. Tell me your crop and how many bags, for example '20 bags of maize'."
  },
  cantFindCallClerk: {
    ta: "என்னால் கண்டுபிடிக்க முடியவில்லை. தயவுசெய்து கிளார்க்கை அழைக்கவும்.",
    hi: "मुझे नहीं मिल रहा है। कृपया क्लर्क को कॉल करें।",
    en: "I can't find it. Please call the clerk."
  },
  cancelledFlow: {
    ta: "சரி, ரத்து செய்யப்பட்டது. உங்களுக்கு என்ன உதவி வேண்டும்?",
    hi: "ठीक है, रद्द कर दिया गया। मैं आपकी क्या मदद कर सकता हूँ?",
    en: "Okay, cancelled. How can I help you?"
  },
  disputeWeight: {
    ta: "எடை",
    hi: "वजन",
    en: "Weight"
  },
  disputeRate: {
    ta: "விலை",
    hi: "भाव",
    en: "Rate"
  },
  disputePayment: {
    ta: "பேமெண்ட்",
    hi: "पेमेंट",
    en: "Payment"
  },

  /* ---------- ticket ---------- */
  ticketCreated: {
    ta: "உங்கள் புகார் எண் {id}. கிளார்க்கிற்கு தகவல் தெரிவிக்கப்பட்டுள்ளது.",
    hi: "आपकी शिकायत संख्या {id} है। क्लर्क को सूचित कर दिया गया है।",
    en: "Your complaint number is {id}. The clerk has been informed."
  },
  querySent: {
    ta: "கேள்வி {id} கிளார்க்கிற்கு அனுப்பப்பட்டது.",
    hi: "सवाल {id} क्लर्क को भेज दिया गया है।",
    en: "Query {id} has been sent to the clerk."
  },
  raiseQuery: {
    ta: "கிளார்க்கிடம் கேள்வி எழுப்பு",
    hi: "क्लर्क को सवाल भेजें",
    en: "Raise Query for Clerk"
  },
  noQueryRaised: {
    ta: "சரி, கேள்வி எதுவும் எழுப்பப்படவில்லை.",
    hi: "ठीक है, कोई सवाल नहीं भेजा गया।",
    en: "Okay, no query was raised."
  },

  /* ---------- call clerk ---------- */
  callClerk: {
    ta: "கிளார்க்கை அழை",
    hi: "क्लर्क को कॉल करें",
    en: "Call Clerk"
  },
  callingClerk: {
    ta: "மண்டி கிளார்க்கை இப்போது அழைக்கிறது. கவுண்டர் 1-க்கு வாருங்கள்.",
    hi: "मंडी क्लर्क को अभी कॉल कर रहे हैं। काउंटर 1 पर आइए।",
    en: "Calling the mandi clerk desk now. Please visit Counter 1."
  },

  /* ---------- field correction ---------- */
  whichFieldWrong: {
    ta: "எந்த தகவல் தவறானது: லாட், பயிர், அல்லது மூட்டை?",
    hi: "कौन सी जानकारी गलत थी: लॉट, फसल या बोरी?",
    en: "Which detail was wrong: lot, commodity, or bags?"
  },
  fixLot: {
    ta: "சரியான லாட் எண்ணைச் சொல்லுங்கள் அல்லது கீபேடில் உள்ளிடுங்கள்.",
    hi: "सही लॉट नंबर बोलें या कीपैड पर दर्ज करें।",
    en: "Please say the correct lot number or enter it on the keypad."
  },
  fixCommodity: {
    ta: "சரியான பயிரைச் சொல்லுங்கள்: மஞ்சள், நிலக்கடலை, அல்லது சோளம்.",
    hi: "सही फसल बोलें: हल्दी, मूंगफली या मक्का।",
    en: "Please say the correct commodity: turmeric, groundnut, or maize."
  },
  fixBags: {
    ta: "சரியான மூட்டை எண்ணிக்கையைச் சொல்லுங்கள்.",
    hi: "सही बोरी की संख्या बोलें।",
    en: "Please say the correct number of bags."
  },
  fieldLotNumber: {
    ta: "லாட் எண்",
    hi: "लॉट नंबर",
    en: "Lot Number"
  },
  fieldCommodity: {
    ta: "பயிர்",
    hi: "फसल",
    en: "Commodity"
  },
  fieldBagCount: {
    ta: "மூட்டை",
    hi: "बोरी",
    en: "Bag Count"
  },

  /* ---------- error / speech fail ---------- */
  sayYesOrNo: {
    ta: "தயவுசெய்து ஆம் அல்லது இல்லை சொல்லுங்கள், அல்லது பட்டனைத் தட்டுங்கள்.",
    hi: "कृपया हाँ या नहीं बोलें, या बटन दबाएं।",
    en: "Please say yes or no, or tap Yes or No."
  },
  sayWeightRatePayment: {
    ta: "தயவுசெய்து எடை, விலை, அல்லது பேமெண்ட் சொல்லுங்கள்.",
    hi: "कृपया वजन, भाव या पेमेंट बोलें।",
    en: "Please say weight, rate, or payment."
  },
  sayLotCommodityBags: {
    ta: "தயவுசெய்து லாட், பயிர் அல்லது மூட்டையைத் தேர்ந்தெடுங்கள்.",
    hi: "कृपया लॉट, फसल या बोरी चुनें।",
    en: "Please choose lot, commodity, or bags."
  },
  noLotHeard: {
    ta: "லாட் எண் கேட்கவில்லை. உதாரணம்: லாட் 42.",
    hi: "लॉट नंबर सुनाई नहीं दिया। उदाहरण: लॉट 42.",
    en: "I could not hear a lot number. Please say your lot number, for example Lot 42."
  },
  invalidLotNumber: {
    ta: "தயவுசெய்து சரியான லாட் எண்ணைச் சொல்லுங்கள்.",
    hi: "कृपया सही लॉट नंबर बोलें।",
    en: "Please say a valid lot number."
  },
  invalidCommodity: {
    ta: "தயவுசெய்து மஞ்சள், நிலக்கடலை, அல்லது சோளம் சொல்லுங்கள்.",
    hi: "कृपया हल्दी, मूंगफली या मक्का बोलें।",
    en: "Please say turmeric, groundnut, or maize."
  },
  invalidBagCount: {
    ta: "தயவுசெய்து சரியான மூட்டை எண்ணிக்கையைச் சொல்லுங்கள்.",
    hi: "कृपया सही बोरी की संख्या बोलें।",
    en: "Please say a valid bag count."
  },
  speechFailed: {
    ta: "மன்னிக்கவும், கேட்கவில்லை. மீண்டும் சொல்லுங்கள்.",
    hi: "माफ़ करें, समझ नहीं आया। कृपया फिर से बोलें।",
    en: "Sorry, I didn't catch that. Please say it again."
  },
  speechFailedKeypad: {
    ta: "மன்னிக்கவும். கீபேடில் லாட் எண் உள்ளிடுங்கள் அல்லது கிளார்க்கை அழையுங்கள்.",
    hi: "माफ़ करें। कीपैड पर लॉट नंबर दर्ज करें या क्लर्क को कॉल करें।",
    en: "Sorry, I didn't catch that. Please enter your lot number on the keypad or call the clerk."
  },

  /* ---------- notice / warning ---------- */
  dismissNotice: {
    ta: "அறிவிப்பை மூடு",
    hi: "सूचना बंद करें",
    en: "Dismiss notice"
  },
  speechUnavailable: {
    ta: "பேச்சு உள்ளீடு கிடைக்கவில்லை — கீபேடு, உரைப் பெட்டி அல்லது பட்டன்களைப் பயன்படுத்தவும்.",
    hi: "बोलकर इनपुट उपलब्ध नहीं है — कीपैड, टेक्स्ट बॉक्स या बटन इस्तेमाल करें।",
    en: "Speech input unavailable — use keypad, text box, or buttons."
  },
  voiceNotInstalled: {
    ta: "தமிழ் குரல் இல்லை — ஆங்கிலக் குரல் பயன்படுத்தப்படுகிறது.",
    hi: "हिंदी आवाज़ उपलब्ध नहीं है — अंग्रेज़ी आवाज़ इस्तेमाल हो रही है।",
    en: "Voice not installed — using English voice."
  },

  /* ---------- keypad ---------- */
  keypadLabel: {
    ta: "லாட் எண் (கீபேடு)",
    hi: "लॉट नंबर (कीपैड)",
    en: "Enter Lot Number (Keypad)"
  },
  keypadClear: {
    ta: "அழி",
    hi: "मिटाएं",
    en: "Clear"
  },
  keypadOk: {
    ta: "சரி",
    hi: "ओके",
    en: "OK"
  },

  /* ---------- text fallback ---------- */
  typePlaceholder: {
    ta: "உதா. லாட் 42, 18 மூட்டை மஞ்சள், வெயிட்மென்ட் சிலிப்",
    hi: "जैसे लॉट 42, 18 बोरी हल्दी, वेटमेंट स्लिप",
    en: "e.g. Lot 42, 18 bags turmeric, weighment slip"
  },
  typeLabel: {
    ta: "உங்கள் லாட்டும் கேள்வியும் டைப் செய்யுங்கள்",
    hi: "अपना लॉट और सवाल टाइप करें",
    en: "Type your lot and question"
  },
  sendButton: {
    ta: "அனுப்பு",
    hi: "भेजें",
    en: "Send"
  },
  staffShort: {
    ta: "பணியாளர்",
    hi: "स्टाफ",
    en: "Staff"
  },
  staffLogin: {
    ta: "பணியாளர் உள்நுழைவு",
    hi: "स्टाफ लॉगिन",
    en: "Staff login"
  },

  /* ---------- status card labels ---------- */
  statusLot: {
    ta: "லாட்",
    hi: "लॉट",
    en: "Lot"
  },
  statusCommodity: {
    ta: "பயிர்",
    hi: "फसल",
    en: "Commodity"
  },
  statusBags: {
    ta: "மூட்டை",
    hi: "बोरी",
    en: "Bags"
  },
  statusStatus: {
    ta: "நிலை",
    hi: "स्थिति",
    en: "Status"
  },

  /* ---------- status sentence templates ---------- */
  statusWeighmentDone: {
    ta: "முடிந்தது",
    hi: "हो गई है",
    en: "Done"
  },
  statusWeighmentPending: {
    ta: "நிலுவையில் உள்ளது",
    hi: "बाकी है",
    en: "Pending"
  },
  statusPaymentPaid: {
    ta: "வழங்கப்பட்டது",
    hi: "हो गया है",
    en: "Paid"
  },
  statusPaymentPending: {
    ta: "நிலுவையில் உள்ளது",
    hi: "बाकी है",
    en: "Pending"
  },
  statusSentence: {
    ta: "லாட் {lot} ({bags} மூட்டை {commodity}): வெயிட்மென்ட் {weighment}, பேமெண்ட் {payment}{date}.",
    hi: "लॉट {lot} ({bags} बोरी {commodity}): वेटमेंट {weighment}, पेमेंट {payment}{date}.",
    en: "Lot {lot} ({bags} bags {commodity}): weighment is {weighment} and payment is {payment}{date}."
  },
  clerkNoteLabel: {
    ta: "கிளார்க் குறிப்பு:",
    hi: "क्लर्क नोट:",
    en: "Clerk note:"
  },
  hearClerkNote: {
    ta: "கிளார்க் குறிப்பைக் கேள்",
    hi: "क्लर्क नोट सुनें",
    en: "Hear clerk note"
  },
  statusExpectedDate: {
    ta: ", எதிர்பார்க்கப்படும் தேதி {date}",
    hi: ", संभावित तारीख {date}",
    en: ", expected payment on {date}"
  },
  statusExpectedRelative: {
    ta: ", எதிர்பார்க்கப்படும் தேதி {when}",
    hi: ", संभावित तारीख {when}",
    en: ", expected payment {when}"
  },
  statusWasExpectedDate: {
    ta: ", {date} அன்று எதிர்பார்க்கப்பட்டது",
    hi: ", {date} को संभावित था",
    en: ", was expected on {date}"
  },
  dateToday: {
    ta: "இன்று",
    hi: "आज",
    en: "today"
  },
  dateTomorrow: {
    ta: "நாளை",
    hi: "कल",
    en: "tomorrow"
  },
  dateYesterday: {
    ta: "நேற்று",
    hi: "कल (बीता)",
    en: "yesterday"
  },
  months: {
    ta: [
      "ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்",
      "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"
    ],
    hi: [
      "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
      "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"
    ],
    en: [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ]
  },

  /* ---------- ticket update text ---------- */
  ticketResolvedWithReply: {
    ta: "புகார் {id} தீர்க்கப்பட்டது. கிளார்க் பதில்: {reply}.",
    hi: "टिकट {id} हल हो गया है। क्लर्क उत्तर: {reply}.",
    en: "Ticket {id} is Resolved. Clerk reply: {reply}."
  },
  ticketResolved: {
    ta: "புகார் {id} கிளார்க்கால் தீர்க்கப்பட்டது.",
    hi: "टिकट {id} क्लर्क द्वारा हल कर दिया गया है।",
    en: "Ticket {id} has been Resolved by the clerk."
  },
  ticketReply: {
    ta: "புகார் {id} பதில்: {reply}.",
    hi: "टिकट {id} पर क्लर्क उत्तर: {reply}.",
    en: "Clerk reply on ticket {id}: {reply}."
  },

  /* ---------- commodity labels (for status text & pills) ---------- */
  commodityTurmeric: {
    ta: "மஞ்சள்",
    hi: "हल्दी",
    en: "turmeric"
  },
  commodityGroundnut: {
    ta: "நிலக்கடலை",
    hi: "मूंगफली",
    en: "groundnut"
  },
  commodityMaize: {
    ta: "மக்காச்சோளம்",
    hi: "मक्का",
    en: "maize"
  },

  /* ---------- example chips (4 per language, single script per chip) ---------- */
  exampleChips: {
    ta: [
      "லாட் 42, 18 மூட்டை மஞ்சள், வெயிட்மென்ட் சிலிப் இல்லை",
      "லாட் 17 நிலக்கடலை பேமெண்ட் நிலை",
      "லாட் 5 சோளம், எடை தவறு",
      "லாட் 8, பணம் வரவில்லை"
    ],
    hi: [
      "लॉट 42, 18 बोरी हल्दी, पेमेंट नहीं मिला",
      "लॉट 17 मूंगफली वेटमेंट स्लिप",
      "लॉट 5 मक्का, वजन गलत है",
      "लॉट 8, पैसे कब मिलेंगे"
    ],
    en: [
      "Lot 42, 18 bags of turmeric, weighment slip not updated yet",
      "lot 17 groundnut payment status",
      "my maize lot 5, weight is wrong",
      "lot 8, money not received"
    ]
  }
};

export default strings;
