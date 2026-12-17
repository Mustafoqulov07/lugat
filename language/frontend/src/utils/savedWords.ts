const STORAGE_KEY = 'saved_words';

export function getSavedWordIds(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((id) => Number(id)).filter((id) => !Number.isNaN(id))
      : [];
  } catch {
    return [];
  }
}

export function toggleSavedWordId(wordId: number): number[] {
  const current = getSavedWordIds();
  const updated = current.includes(wordId)
    ? current.filter((id) => id !== wordId)
    : [...current, wordId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function removeSavedWordId(wordId: number): number[] {
  const updated = getSavedWordIds().filter((id) => id !== wordId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}