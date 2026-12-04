let unlocked = false;
let voicesReady = false;

function hasSpeech() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function initSpeechUnlock() {
  if (typeof window === 'undefined' || !hasSpeech()) return () => {};

  const loadVoices = () => {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      voicesReady = true;
    }
  };

  loadVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }

  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    try {
      window.speechSynthesis.cancel();
      const silent = new window.SpeechSynthesisUtterance('');
      silent.volume = 0;
      silent.rate = 1;
      window.speechSynthesis.speak(silent);
    } catch {
      // Ignore if blocked
    }
  };

  window.addEventListener('touchstart', unlock, { once: true, passive: true });
  window.addEventListener('click', unlock, { once: true, passive: true });

  return () => {
    window.removeEventListener('touchstart', unlock);
    window.removeEventListener('click', unlock);
    if (typeof window.speechSynthesis.removeEventListener === 'function') {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    }
  };
}

function pickVoice(langPrefix) {
  if (!hasSpeech()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length && !voicesReady) return null;

  const exact = voices.find(
    (v) => v.lang && v.lang.toLowerCase() === langPrefix.toLowerCase()
  );
  if (exact) return exact;

  const langShort = langPrefix.split('-')[0].toLowerCase();
  return (
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(langShort)) ||
    null
  );
}

export function speakWord(text, accent = 'US') {
  if (!text || !hasSpeech()) return false;
  try {
    // Always cancel first to prevent iOS Safari speechSynthesis queue deadlock
    window.speechSynthesis.cancel();

    const lang = accent === 'UK' ? 'en-GB' : 'en-US';
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.92;
    utterance.pitch = 1;

    const voice = pickVoice(lang);
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeech() {
  if (!hasSpeech()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
