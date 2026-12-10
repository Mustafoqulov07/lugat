import { useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import { getWords } from '../api/words.api';
import { logout } from '../api/auth.api';
import { WordCard } from '../components/WordCard';
import type {
  AuthUser,
  CefrLevel,
  DictionaryModel,
  PartOfSpeechModel,
  WordModel,
} from '../types/models';

const CEFR_GROUPS: { label: string; levels: CefrLevel[] }[] = [
  { label: 'A1-A2', levels: ['a1', 'a2'] },
  { label: 'B1-B2', levels: ['b1', 'b2'] },
  { label: 'C1-C2', levels: ['c1', 'c2'] },
];

function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function WordsListPage() {
  const navigate = useNavigate();
  const [words, setWords] = useState<WordModel[]>([]);
  const [dictionaries, setDictionaries] = useState<DictionaryModel[]>([]);
  const [partsOfSpeech, setPartsOfSpeech] = useState<PartOfSpeechModel[]>([]);
  const [search, setSearch] = useState('');
  const [selectedPosIds, setSelectedPosIds] = useState<number[]>([]);
  const [selectedCefrGroups, setSelectedCefrGroups] = useState<string[]>([]);
  const [selectedDictIds, setSelectedDictIds] = useState<number[]>([]);
  const [activeLevelPill, setActiveLevelPill] = useState<string>('All levels');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const user = getStoredUser();
  const isAuthenticated = Boolean(localStorage.getItem('access_token'));

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get<DictionaryModel[]>('/dictionaries').catch(() => ({ data: [] })),
      api
        .get<PartOfSpeechModel[]>('/parts-of-speech')
        .catch(() => ({ data: [] })),
    ]).then(([dictRes, posRes]) => {
      if (!active) return;
      setDictionaries(Array.isArray(dictRes.data) ? dictRes.data : []);
      setPartsOfSpeech(Array.isArray(posRes.data) ? posRes.data : []);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getWords({
      search: search.trim() || undefined,
      dictionaryId:
        selectedDictIds.length === 1 ? selectedDictIds[0] : undefined,
      partOfSpeechId:
        selectedPosIds.length === 1 ? selectedPosIds[0] : undefined,
    })
      .then((data) => {
        if (active) setWords(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("So'zlarni yuklashda xatolik yuz berdi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, selectedDictIds, selectedPosIds]);

  const filteredWords = useMemo(() => {
    const allowedLevels = new Set<CefrLevel>();
    CEFR_GROUPS.forEach((group) => {
      if (selectedCefrGroups.includes(group.label)) {
        group.levels.forEach((lvl) => allowedLevels.add(lvl));
      }
    });

    return words.filter((word) => {
      if (
        selectedPosIds.length > 0 &&
        !selectedPosIds.includes(word.partOfSpeechId)
      ) {
        return false;
      }
      if (
        selectedDictIds.length > 0 &&
        !selectedDictIds.includes(word.dictionaryId)
      ) {
        return false;
      }
      if (allowedLevels.size > 0) {
        const hasLevel = word.meanings?.some(
          (m) => m.cefrLevel && allowedLevels.has(m.cefrLevel),
        );
        if (!hasLevel) return false;
      }
      return true;
    });
  }, [words, selectedPosIds, selectedDictIds, selectedCefrGroups]);

  const isFiltering =
    search.trim().length > 0 ||
    selectedPosIds.length > 0 ||
    selectedCefrGroups.length > 0 ||
    selectedDictIds.length > 0;

  const activeDictionary =
    dictionaries.find((d) => d.id === selectedDictIds[0]) ?? dictionaries[0];

  function toggleNumber(list: number[], id: number): number[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function toggleCefrGroup(label: string) {
    setSelectedCefrGroups((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    );
  }

  function handleLevelPillClick(label: string) {
    setActiveLevelPill(label);
    if (label === 'All levels') {
      setSelectedCefrGroups([]);
    } else {
      setSelectedCefrGroups([label]);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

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

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedPosIds([]);
                setSelectedCefrGroups([]);
                setSelectedDictIds([]);
                setActiveLevelPill('All levels');
              }}
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Dictionaries
            </button>

            {activeDictionary && (
              <span className="hidden rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-block">
                {activeDictionary.title}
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

      {!isFiltering ? (
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Look up any word
            </h1>

            <div className="relative mt-6">
              <svg
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search a word or phrase..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pr-4 pl-11 text-sm text-slate-900 shadow-2xs outline-none transition focus:border-blue-500"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {['All levels', 'A1-A2', 'B1-B2', 'C1-C2'].map((pill) => (
                <button
                  key={pill}
                  type="button"
                  onClick={() => handleLevelPillClick(pill)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                    activeLevelPill === pill
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {pill}
                </button>
              ))}
            </div>
          </div>

          <section className="mt-12">
            <h2 className="text-lg font-bold text-slate-900">
              Active dictionaries
            </h2>

            {dictionaries.length > 0 ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {dictionaries.map((dict) => (
                  <button
                    key={dict.id}
                    type="button"
                    onClick={() => setSelectedDictIds([dict.id])}
                    className="rounded-2xl border border-slate-200/90 bg-white p-5 text-left transition hover:border-blue-400 hover:shadow-xs"
                  >
                    <h3 className="text-base font-bold text-slate-900">
                      {dict.title}
                    </h3>
                    {dict.description && (
                      <p className="mt-1 text-xs text-slate-500">
                        {dict.description}
                      </p>
                    )}
                    <div className="mt-4">
                      <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-600">
                        {dict.wordCount} words
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid gap-3">
                {words.slice(0, 6).map((item) => (
                  <WordCard key={item.id} word={item} />
                ))}
              </div>
            )}
          </section>
        </main>
      ) : (
        <main className="mx-auto grid max-w-6xl gap-6 px-4 py-7 sm:px-6 lg:grid-cols-[240px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-200/90 bg-white p-5">
            <div>
              <h2 className="text-xs font-bold tracking-wide text-slate-900">
                Part of speech
              </h2>
              <div className="mt-3 space-y-2.5">
                {partsOfSpeech.map((pos) => (
                  <label
                    key={pos.id}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPosIds.includes(pos.id)}
                      onChange={() =>
                        setSelectedPosIds((prev) => toggleNumber(prev, pos.id))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{pos.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-bold tracking-wide text-slate-900">
                CEFR level
              </h2>
              <div className="mt-3 space-y-2.5">
                {CEFR_GROUPS.map((group) => (
                  <label
                    key={group.label}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCefrGroups.includes(group.label)}
                      onChange={() => toggleCefrGroup(group.label)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{group.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {dictionaries.length > 0 && (
              <div className="mt-6">
                <h2 className="text-xs font-bold tracking-wide text-slate-900">
                  Dictionary
                </h2>
                <div className="mt-3 space-y-2.5">
                  {dictionaries.map((dict) => (
                    <label
                      key={dict.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDictIds.includes(dict.id)}
                        onChange={() =>
                          setSelectedDictIds((prev) =>
                            toggleNumber(prev, dict.id),
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>{dict.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <section>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a word or phrase..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500"
            />

            <p className="mt-4 text-xs text-slate-500">
              {search.trim()
                ? `Results for "${search.trim()}"`
                : `Showing ${filteredWords.length} words`}
            </p>

            {loading && (
              <p className="py-10 text-center text-sm text-slate-500">
                Yuklanmoqda...
              </p>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {!loading && !error && filteredWords.length === 0 && (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                So'zlar topilmadi.
              </div>
            )}

            {!loading && !error && filteredWords.length > 0 && (
              <div className="mt-3 space-y-3">
                {filteredWords.map((item) => (
                  <WordCard key={item.id} word={item} />
                ))}
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}
