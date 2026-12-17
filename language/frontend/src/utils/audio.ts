function pickVoiceForLang(langCode: string): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const normalized = langCode.toLowerCase();
  const baseCode = normalized.split('-')[0];

  return (
    voices.find((v) => v.lang.toLowerCase() === normalized) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(`${baseCode}-`)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(baseCode)) ??
    null
  );
}

function resolveLangCode(
  sourceLangCode?: string | null,
  accentHint?: string | null,
): string {
  const hint = (accentHint ?? '').trim().toLowerCase();
  const base = (sourceLangCode ?? '').trim().toLowerCase().split('-')[0];

  // Agar talaffuz kategoriyasida aniq aksent yozilgan bo'lsa (masalan: UK, US)
  if (hint === 'uk' || hint.includes('brit') || hint === 'gb') {
    return 'en-GB';
  }
  if (hint === 'us' || hint.includes('amer')) {
    return 'en-US';
  }

  // Agar tilning o'zidan shortCode kelgan bo'lsa (en, ru, uz, de, fr, tr...)
  if (base) {
    return sourceLangCode!.includes('-') ? sourceLangCode! : base;
  }

  // Oxirgi chora: brauzer tili
  return navigator.language || 'en-US';
}

export function speakText(
  text: string,
  sourceLangCode?: string | null,
  accentHint?: string | null,
): void {
  if (!('speechSynthesis' in window) || !text.trim()) {
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const langCode = resolveLangCode(sourceLangCode, accentHint);
  const matchedVoice = pickVoiceForLang(langCode);

  utterance.lang = matchedVoice?.lang ?? langCode;
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }
  utterance.rate = 0.92;

  window.speechSynthesis.speak(utterance);
}

export function playPronunciation(
  text: string,
  audioUrl?: string | null,
  sourceLangCode?: string | null,
  accentHint?: string | null,
): void {
  if (audioUrl && audioUrl.trim()) {
    const audio = new Audio(audioUrl);
    audio.play().catch(() => {
      speakText(text, sourceLangCode, accentHint);
    });
    return;
  }

  speakText(text, sourceLangCode, accentHint);
}
