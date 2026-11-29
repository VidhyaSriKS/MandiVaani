import { useCallback, useEffect, useRef, useState } from "react";

const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition || null
    : null;

const speechSynth =
  typeof window !== "undefined" ? window.speechSynthesis || null : null;

/**
 * Custom React hook wrapping Web Speech API (SpeechRecognition & speechSynthesis)
 * Supports ta-IN, hi-IN, en-IN, slow speech toggle, 5-second silence timeout,
 * and exposes error codes for debugging & fallback UI.
 */
export function useSpeech(lang) {
  const [isListening, setIsListening] = useState(false);
  const [slowSpeech, setSlowSpeech] = useState(false);
  const [errorCode, setErrorCode] = useState(SpeechRecognitionAPI ? "" : "unsupported");
  const [missingVoice, setMissingVoice] = useState(false);
  const [lastSpoken, setLastSpoken] = useState(null);

  const recognitionRef = useRef(null);
  const timeoutRef = useRef(null);

  const recognitionSupported = Boolean(SpeechRecognitionAPI);
  const synthesisSupported = Boolean(speechSynth);

  const checkVoices = useCallback(() => {
    if (!speechSynth) return;
    const voices = speechSynth.getVoices();
    if (!voices || voices.length === 0) return;

    const prefix = lang.split("-")[0].toLowerCase();
    const hasLangVoice = voices.some(
      (v) => v.lang && v.lang.toLowerCase().startsWith(prefix)
    );
    setMissingVoice(!hasLangVoice);
  }, [lang]);

  useEffect(() => {
    checkVoices();
    if (speechSynth && typeof speechSynth.onvoiceschanged !== "undefined") {
      speechSynth.onvoiceschanged = checkVoices;
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup abort errors
        }
      }
    };
  }, [checkVoices]);

  const pickBestVoice = useCallback(() => {
    if (!speechSynth) return null;
    const voices = speechSynth.getVoices();
    if (!voices || voices.length === 0) return null;

    const prefix = lang.split("-")[0].toLowerCase();
    const exactOrPrefix = voices.find(
      (v) => v.lang && v.lang.toLowerCase().startsWith(prefix)
    );
    if (exactOrPrefix) return exactOrPrefix;

    const enIn = voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in");
    if (enIn) return enIn;

    const anyEn = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
    return anyEn || voices[0];
  }, [lang]);

  const speak = useCallback(
    (localizedText, fallbackEnglishText, onDone) => {
      const enText = fallbackEnglishText || localizedText;
      setLastSpoken({ localized: localizedText, english: enText });

      if (!speechSynth) {
        if (onDone) onDone();
        return;
      }

      speechSynth.cancel();
      const voice = pickBestVoice();
      const targetPrefix = lang.split("-")[0].toLowerCase();
      const voiceMatchesLang =
        voice && voice.lang && voice.lang.toLowerCase().startsWith(targetPrefix);

      // If no Tamil/Hindi voice is installed, speak the English text so TTS stays clear
      const textToSpeak = voiceMatchesLang ? localizedText : enText;

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = lang;
      }
      utterance.rate = slowSpeech ? 0.7 : 0.95;

      let finished = false;
      const finishOnce = () => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        if (onDone) onDone();
      };

      utterance.onend = finishOnce;
      utterance.onerror = (e) => {
        if (e && e.error && e.error !== "interrupted" && e.error !== "canceled") {
          setErrorCode(e.error);
        }
        finishOnce();
      };

      const estimatedMs = Math.max(2500, textToSpeak.length * (slowSpeech ? 110 : 80));
      const safetyTimer = setTimeout(finishOnce, estimatedMs);

      speechSynth.speak(utterance);
    },
    [lang, pickBestVoice, slowSpeech]
  );

  const replay = useCallback(() => {
    if (lastSpoken) {
      speak(lastSpoken.localized, lastSpoken.english);
    }
  }, [lastSpoken, speak]);

  const stopListening = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    ({ onTranscript, onFailure, continuous = false, timeoutMs = 5000, pauseAfterSpeechMs = 2500 }) => {
      if (!SpeechRecognitionAPI) {
        setErrorCode("unsupported");
        onFailure("unsupported");
        return;
      }

      if (speechSynth) speechSynth.cancel();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      const recognition = new SpeechRecognitionAPI();
      recognitionRef.current = recognition;
      recognition.lang = lang;
      recognition.continuous = continuous;
      recognition.interimResults = continuous;
      recognition.maxAlternatives = 1;

      let settled = false;
      let combinedTranscript = "";
      let lastConfidence = 1;
      setErrorCode("");
      setIsListening(true);

      const finishContinuous = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutRef.current);
        try {
          recognition.stop();
        } catch {
          // Ignore stop errors
        }
        setIsListening(false);
        const finalStr = combinedTranscript.trim();
        if (!finalStr) {
          setErrorCode("no-speech");
          onFailure("no-speech");
          return;
        }
        if (lastConfidence > 0 && lastConfidence < 0.45) {
          setErrorCode("low-confidence");
          onFailure("low-confidence");
          return;
        }
        setErrorCode("");
        onTranscript(finalStr);
      };

      // Initial silence timeout
      timeoutRef.current = setTimeout(() => {
        if (settled) return;
        if (continuous && combinedTranscript.trim()) {
          finishContinuous();
          return;
        }
        settled = true;
        try {
          recognition.abort();
        } catch {
          // Ignore abort errors
        }
        setIsListening(false);
        setErrorCode("no-speech");
        onFailure("no-speech");
      }, timeoutMs);

      recognition.onresult = (event) => {
        if (settled) return;

        if (continuous) {
          let built = "";
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (res && res[0]) {
              built += res[0].transcript + " ";
              if (res.isFinal && typeof res[0].confidence === "number") {
                lastConfidence = res[0].confidence;
              }
            }
          }
          combinedTranscript = built.trim();
          // Reset post-speech pause timer on every spoken word
          clearTimeout(timeoutRef.current);
          timeoutRef.current = setTimeout(finishContinuous, pauseAfterSpeechMs);
          return;
        }

        settled = true;
        clearTimeout(timeoutRef.current);
        setIsListening(false);

        const item = event.results[0] && event.results[0][0];
        const transcript = item ? item.transcript.trim() : "";
        const confidence = item && typeof item.confidence === "number" ? item.confidence : 1;

        if (!transcript) {
          setErrorCode("no-speech");
          onFailure("no-speech");
          return;
        }
        if (confidence > 0 && confidence < 0.45) {
          setErrorCode("low-confidence");
          onFailure("low-confidence");
          return;
        }

        setErrorCode("");
        onTranscript(transcript);
      };

      recognition.onerror = (event) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutRef.current);
        setIsListening(false);
        const code = event.error || "network";
        if (code === "aborted") {
          return;
        }
        setErrorCode(code);
        onFailure(code);
      };

      recognition.onend = () => {
        clearTimeout(timeoutRef.current);
        setIsListening(false);
        if (continuous && !settled && combinedTranscript.trim()) {
          finishContinuous();
        }
      };

      try {
        recognition.start();
      } catch {
        settled = true;
        clearTimeout(timeoutRef.current);
        setIsListening(false);
        setErrorCode("start-failed");
        onFailure("start-failed");
      }
    },
    [lang]
  );

  return {
    recognitionSupported,
    synthesisSupported,
    isListening,
    slowSpeech,
    setSlowSpeech,
    errorCode,
    missingVoice,
    lastSpoken,
    speak,
    replay,
    startListening,
    stopListening
  };
}
