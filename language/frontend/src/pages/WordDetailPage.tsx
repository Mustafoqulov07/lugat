import { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { getWordById } from '../api/words.api';
import { Navbar } from '../components/Navbar';
import { playPronunciation } from '../utils/audio';
import { getSavedWordIds, toggleSavedWordId } from '../utils/savedWords';
import type { WordModel } from '../types/models';

interface LanguageShortItem {
  id: number;
  shortCode?: string;
}

export function WordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [word, setWord] = useState<WordModel | null>(null);
  const [languages, setLanguages] = useState<LanguageShortItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>(getSavedWordIds);

  useEffect(() => {
    let active = true;
    api
      .get<LanguageShortItem[] | { data?: LanguageShortItem[] }>('/languages')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : [];
        setLanguages(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const wordId = Number(id);
    if (!id || Number.isNaN(wordId)) {
      setError("So'z ID noto'g'ri.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    getWordById(wordId)
      .then((data) => {
        if (active) setWord(data);
      })
      .catch(() => {
        if (active) setError("So'z ma'lumotlarini yuklashda xatolik yuz berdi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  function toggleSaveWord(wordId: number) {
    const updated = toggleSavedWordId(wordId);
    setSavedIds(updated);
  }

  const isSaved = word ? savedIds.includes(word.id) : false;

  const langId =
    word?.dictionary?.sourceLanguageId ?? word?.partOfSpeech?.languageId;
  const sourceLangCode =
    languages.find((lang) => lang.id === langId)?.shortCode ?? null;

  const sortedMeanings = [...(word?.meanings ?? [])].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0),
  );

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-slate-900">
      <Navbar activeDictionary={word?.dictionary} />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <NavLink
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <span>←</span>
          <span>Back to words</span>
        </NavLink>

        {loading && (
          <p className="py-16 text-center text-sm text-slate-500">
            Yuklanmoqda...
          </p>
        )}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && word && (
          <>
            <div className="mt-5 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                      {word.value}
                    </h1>

                    <button
                      type="button"
                      onClick={() =>
                        playPronunciation(
                          word.value,
                          word.pronunciations?.[0]?.audio,
                          sourceLangCode,
                          word.pronunciations?.[0]?.category?.title,
                        )
                      }
                      title="Listen pronunciation"
                      className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      <span>🔊</span>
                      <span>Listen</span>
                    </button>

                    {word.partOfSpeech && (
                      <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {word.partOfSpeech.title}
                        {word.partOfSpeech.shortTitle
                          ? ` (${word.partOfSpeech.shortTitle})`
                          : ''}
                      </span>
                    )}

                    {word.dictionary && (
                      <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {word.dictionary.title}
                      </span>
                    )}
                  </div>

                  {word.pronunciations && word.pronunciations.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      {word.pronunciations.map((pron) => (
                        <div
                          key={pron.id}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm"
                        >
                          {pron.category && (
                            <span className="text-xs font-bold uppercase text-slate-500">
                              {pron.category.title}
                            </span>
                          )}
                          <span className="font-mono text-slate-800">
                            {pron.value}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              playPronunciation(
                                word.value,
                                pron.audio,
                                sourceLangCode,
                                pron.category?.title,
                              )
                            }
                            title={`Play ${pron.category?.title ?? ''} pronunciation`}
                            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs text-white transition hover:bg-blue-700"
                          >
                            🔊
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleSaveWord(word.id)}
                  className={`w-fit rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    isSaved
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isSaved ? 'Saved ✓' : 'Save word'}
                </button>
              </div>
            </div>

            <section className="mt-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Meanings ({sortedMeanings.length})
              </h2>

              {sortedMeanings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Ushbu so'z uchun hali ma'nolar kiritilmagan.
                </div>
              ) : (
                sortedMeanings.map((meaning, index) => (
                  <div
                    key={meaning.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wider text-blue-600">
                        MEANING {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {meaning.cefrLevel && (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold uppercase text-amber-700">
                            {meaning.cefrLevel}
                          </span>
                        )}

                        {meaning.properties?.map((mp) => (
                          <span
                            key={`${mp.meaningId}-${mp.propertyId}`}
                            className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-700"
                          >
                            {mp.property?.category?.title
                              ? `${mp.property.category.title}: `
                              : ''}
                            {mp.property?.value}
                          </span>
                        ))}
                      </div>
                    </div>

                    {meaning.shortValue && (
                      <p className="mt-3 text-lg font-bold text-slate-900">
                        {meaning.shortValue}
                      </p>
                    )}

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {meaning.value}
                    </p>

                    {meaning.notes && (
                      <div className="mt-3 rounded-xl bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Note:{' '}
                        </span>
                        {meaning.notes}
                      </div>
                    )}

                    {meaning.examples && meaning.examples.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Examples
                        </h3>
                        <div className="mt-2.5 space-y-2.5">
                          {meaning.examples.map((ex) => (
                            <div
                              key={ex.id}
                              className="flex items-start justify-between gap-3 rounded-xl border-l-2 border-blue-500 bg-blue-50/40 py-2 pr-3 pl-3.5"
                            >
                              <div>
                                <p className="text-sm italic text-slate-800">
                                  “{ex.value}”
                                </p>
                                {ex.usage && (
                                  <span className="mt-1 inline-block text-[11px] font-medium text-slate-500">
                                    Usage: {ex.usage}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  playPronunciation(
                                    ex.value,
                                    null,
                                    sourceLangCode,
                                  )
                                }
                                title="Listen example"
                                className="shrink-0 rounded-full bg-white px-2 py-1 text-xs text-blue-600 shadow-xs transition hover:bg-blue-50"
                              >
                                🔊
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}