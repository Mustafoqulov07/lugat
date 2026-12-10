import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { getWordById } from '../api/words.api';
import { logout } from '../api/auth.api';
import type { AuthUser, WordModel } from '../types/models';

const SAVED_WORDS_KEY = 'lexisearch_saved_words';

function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function getSavedWordIds(): number[] {
  try {
    const raw = localStorage.getItem(SAVED_WORDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as number[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [word, setWord] = useState<WordModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>(() => getSavedWordIds());

  const user = getStoredUser();
  const isAuthenticated = Boolean(localStorage.getItem('access_token'));

  useEffect(() => {
    const wordId = Number(id);
    if (!id || Number.isNaN(wordId)) {
      setError("Noto'g'ri so'z identifikatori.");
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
        if (active)
          setError("So'z ma'lumotlarini yuklashda xatolik yuz berdi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [id]);

  function handlePlayPronunciation(pronId: number, audioUrl?: string | null) {
    if (!audioUrl) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
    } else if (audioRef.current.src !== audioUrl) {
      audioRef.current.src = audioUrl;
    }

    if (playingId === pronId) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setPlayingId(null);
      return;
    }

    audioRef.current.onended = () => setPlayingId(null);
    audioRef.current.onerror = () => setPlayingId(null);
    audioRef.current
      .play()
      .then(() => setPlayingId(pronId))
      .catch(() => setPlayingId(null));
  }

  function handleToggleSave(wordId: number) {
    setSavedIds((prev) => {
      const next = prev.includes(wordId)
        ? prev.filter((item) => item !== wordId)
        : [...prev, wordId];
      localStorage.setItem(SAVED_WORDS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const posLabel =
    word?.partOfSpeech?.shortTitle ??
    word?.partOfSpeech?.title ??
    (word ? `POS #${word.partOfSpeechId}` : '');
  const primaryCefr = word?.meanings?.[0]?.cefrLevel?.toUpperCase();
  const isSaved = word ? savedIds.includes(word.id) : false;

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-slate-900">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <NavLink to="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </span>
              <span className="text-lg font-bold tracking-tight text-blue-600">
                LexiSearch
              </span>
            </NavLink>

            <NavLink
              to="/"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Dictionaries
            </NavLink>

            {word?.dictionary && (
              <span className="hidden rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-block">
                {word.dictionary.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-sm">
            {isAuthenticated ? (
              <>
                <span className="hidden text-slate-600 sm:inline">
                  {user?.username ?? 'Admin'}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-blue-600 px-4 py-1.5 font-semibold text-white transition hover:bg-blue-700"
                >
                  Profile
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className="rounded-lg bg-blue-600 px-4 py-1.5 font-semibold text-white transition hover:bg-blue-700"
              >
                Sign in
              </NavLink>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <NavLink
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <span>←</span>
          <span>Back to results</span>
        </NavLink>

        {loading && (
          <p className="py-12 text-center text-sm text-slate-500">
            Yuklanmoqda...
          </p>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && word && (
          <div className="mt-4 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  {word.value}
                </h1>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {posLabel}
                </span>
                {primaryCefr && (
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600">
                    {primaryCefr}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {word.pronunciations?.map((pron) => {
                  const tag = pron.category?.title ?? '';
                  const isPlaying = playingId === pron.id;
                  return (
                    <button
                      key={pron.id}
                      type="button"
                      disabled={!pron.audio}
                      onClick={() =>
                        handlePlayPronunciation(pron.id, pron.audio)
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 disabled:cursor-default disabled:opacity-80"
                    >
                      {tag && (
                        <span className="font-bold text-slate-900">{tag}</span>
                      )}
                      <span className="text-slate-500">{pron.value}</span>
                      {pron.audio && (
                        <span className="text-blue-600">
                          {isPlaying ? '❚❚' : '🔊'}
                        </span>
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => handleToggleSave(word.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    isSaved
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {isSaved ? 'Saved' : 'Save word'}
                </button>
              </div>
            </div>

            {word.meanings?.map((meaning, index) => {
              const meaningNumber = String(
                meaning.position || index + 1,
              ).padStart(2, '0');

              return (
                <section
                  key={meaning.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6"
                >
                  <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    MEANING {meaningNumber}
                  </div>

                  <p className="mt-2.5 text-base text-slate-700">
                    {meaning.value}
                  </p>

                  {meaning.shortValue && (
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {meaning.shortValue}
                    </p>
                  )}

                  {meaning.notes && (
                    <p className="mt-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-600">
                        Note:{' '}
                      </span>
                      {meaning.notes}
                    </p>
                  )}

                  {meaning.properties && meaning.properties.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {meaning.properties.map((mp) => {
                        const propValue = mp.property?.value;
                        if (!propValue) return null;
                        return (
                          <span
                            key={`${meaning.id}-${mp.propertyId}`}
                            className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                          >
                            {propValue}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {meaning.examples && meaning.examples.length > 0 && (
                    <div className="mt-4 space-y-2.5">
                      {meaning.examples.map((example) => (
                        <div
                          key={example.id}
                          className="rounded-xl border border-slate-200/70 bg-[#f8f9fb] px-4 py-3"
                        >
                          {example.usage && (
                            <div className="text-[11px] font-semibold text-blue-600">
                              {example.usage}
                            </div>
                          )}
                          <p className="mt-0.5 text-sm text-slate-700">
                            {example.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
