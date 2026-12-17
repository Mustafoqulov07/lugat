import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { Navbar } from '../components/Navbar';
import type {
  AuthUser,
  CefrLevel,
  DictionaryModel,
  PartOfSpeechModel,
  WordModel,
} from '../types/models';

type AdminTab = 'dictionaries' | 'words' | 'grammar' | 'users';

interface LanguageItem {
  id: number;
  title: string;
  nativeTitle?: string;
  shortCode?: string;
}

interface PropertyCategoryItem {
  id: number;
  languageId: number;
  title: string;
}

interface PropertyItem {
  id: number;
  categoryId: number;
  value: string;
}

interface PronunciationCategoryItem {
  id: number;
  languageId: number;
  title: string;
}

interface RoleItem {
  id: number;
  name?: string;
  title?: string;
}

function getArrayData<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
  }
  return [];
}

function getErrorMessage(err: unknown, fallback: string): string {
  const msg = (
    err as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

function getRoleName(role: unknown): string {
  if (typeof role === 'string') return role;
  if (role && typeof role === 'object') {
    const obj = role as Record<string, unknown>;
    const nested =
      obj.role && typeof obj.role === 'object'
        ? (obj.role as Record<string, unknown>)
        : null;
    return String(
      obj.name ?? obj.title ?? obj.role ?? nested?.name ?? nested?.title ?? '',
    );
  }
  return '';
}

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('dictionaries');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Core collections
  const [languages, setLanguages] = useState<LanguageItem[]>([]);
  const [dictionaries, setDictionaries] = useState<DictionaryModel[]>([]);
  const [partsOfSpeech, setPartsOfSpeech] = useState<PartOfSpeechModel[]>([]);
  const [propCategories, setPropCategories] = useState<PropertyCategoryItem[]>(
    [],
  );
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [pronCategories, setPronCategories] = useState<
    PronunciationCategoryItem[]
  >([]);
  const [words, setWords] = useState<WordModel[]>([]);
  const [selectedWordId, setSelectedWordId] = useState<number | ''>('');
  const [selectedWordDetail, setSelectedWordDetail] =
    useState<WordModel | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);

  // Language form (CreateLanguageDto: title, nativeTitle, shortCode)
  const [langTitle, setLangTitle] = useState('');
  const [nativeTitle, setNativeTitle] = useState('');
  const [shortCode, setShortCode] = useState('');

  // Dictionary form
  const [dictTitle, setDictTitle] = useState('');
  const [dictDescription, setDictDescription] = useState('');
  const [sourceLangId, setSourceLangId] = useState<number>(1);
  const [targetLangId, setTargetLangId] = useState<number>(2);
  const [editingDictId, setEditingDictId] = useState<number | null>(null);

  // Word form
  const [wordValue, setWordValue] = useState('');
  const [wordDictId, setWordDictId] = useState<number>(1);
  const [wordPosId, setWordPosId] = useState<number>(1);

  // Meaning form
  const [meaningShortValue, setMeaningShortValue] = useState('');
  const [meaningValue, setMeaningValue] = useState('');
  const [meaningNotes, setMeaningNotes] = useState('');
  const [meaningCefr, setMeaningCefr] = useState<CefrLevel | ''>('b1');
  const [meaningPosition, setMeaningPosition] = useState<number>(1);

  // Example form
  const [exampleMeaningId, setExampleMeaningId] = useState<number | ''>('');
  const [exampleValue, setExampleValue] = useState('');
  const [exampleUsage, setExampleUsage] = useState('general');

  // Pronunciation form
  const [pronCatId, setPronCatId] = useState<number>(1);
  const [pronValue, setPronValue] = useState('');
  const [pronAudio, setPronAudio] = useState('');

  // Grammar & Property forms
  const [posTitle, setPosTitle] = useState('');
  const [posShortTitle, setPosShortTitle] = useState('');
  const [posLangId, setPosLangId] = useState<number>(1);

  const [propCatTitle, setPropCatTitle] = useState('');
  const [propCatLangId, setPropCatLangId] = useState<number>(1);

  const [propValue, setPropValue] = useState('');
  const [propCatId, setPropCatId] = useState<number>(1);

  const [pronCatTitle, setPronCatTitle] = useState('');
  const [pronCatLangId, setPronCatLangId] = useState<number>(1);

  // Role assignment state
  const [selectedRoleByUser, setSelectedRoleByUser] = useState<
    Record<number, number>
  >({});

  async function loadAllData() {
    setLoading(true);
    try {
      const [
        langRes,
        dictRes,
        posRes,
        propCatRes,
        propRes,
        pronCatRes,
        wordsRes,
        usersRes,
        rolesRes,
      ] = await Promise.all([
        api.get('/languages').catch(() => ({ data: [] })),
        api.get('/dictionaries').catch(() => ({ data: [] })),
        api.get('/parts-of-speech').catch(() => ({ data: [] })),
        api.get('/property-categories').catch(() => ({ data: [] })),
        api.get('/properties').catch(() => ({ data: [] })),
        api.get('/pronunciation-categories').catch(() => ({ data: [] })),
        api.get('/words').catch(() => ({ data: [] })),
        api.get('/users').catch(() => ({ data: [] })),
        api.get('/roles').catch(() => ({ data: [] })),
      ]);

      const langs = getArrayData<LanguageItem>(langRes.data);
      const dicts = getArrayData<DictionaryModel>(dictRes.data);
      const poses = getArrayData<PartOfSpeechModel>(posRes.data);
      const pCats = getArrayData<PropertyCategoryItem>(propCatRes.data);
      const props = getArrayData<PropertyItem>(propRes.data);
      const prCats = getArrayData<PronunciationCategoryItem>(pronCatRes.data);
      const wordList = getArrayData<WordModel>(wordsRes.data);
      const userList = getArrayData<AuthUser>(usersRes.data);
      const roleList = getArrayData<RoleItem>(rolesRes.data);

      setLanguages(langs);
      setDictionaries(dicts);
      setPartsOfSpeech(poses);
      setPropCategories(pCats);
      setProperties(props);
      setPronCategories(prCats);
      setWords(wordList);
      setUsers(userList);
      setRoles(roleList);

      if (langs[0]) {
        setSourceLangId((prev) => prev || langs[0].id);
        setTargetLangId((prev) => prev || (langs[1]?.id ?? langs[0].id));
        setPosLangId((prev) => prev || langs[0].id);
        setPropCatLangId((prev) => prev || langs[0].id);
        setPronCatLangId((prev) => prev || langs[0].id);
      }
      if (dicts[0]) {
        setWordDictId((prev) => prev || dicts[0].id);
      }
      if (poses[0]) {
        setWordPosId((prev) => prev || poses[0].id);
      }
      if (pCats[0]) {
        setPropCatId((prev) => prev || pCats[0].id);
      }
      if (prCats[0]) {
        setPronCatId((prev) => prev || prCats[0].id);
      }
      if (wordList[0] && !selectedWordId) {
        setSelectedWordId(wordList[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadWordDetail(wordId: number) {
    try {
      const { data } = await api.get<WordModel>(`/words/${wordId}`);
      setSelectedWordDetail(data);
      const firstMeaningId = data?.meanings?.[0]?.id;
      if (firstMeaningId) {
        setExampleMeaningId(firstMeaningId);
      } else {
        setExampleMeaningId('');
      }
    } catch {
      setSelectedWordDetail(null);
    }
  }

  useEffect(() => {
    loadAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof selectedWordId === 'number') {
      loadWordDetail(selectedWordId);
    } else {
      setSelectedWordDetail(null);
    }
  }, [selectedWordId]);

  function showSuccess(text: string) {
    setNotice({ type: 'success', text });
  }

  function showError(err: unknown, fallback: string) {
    setNotice({ type: 'error', text: getErrorMessage(err, fallback) });
  }

  // Languages handlers
  async function handleCreateLanguage(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = langTitle.trim();
    const cleanNative = (nativeTitle.trim() || cleanTitle).slice(0, 64);
    const cleanShort = shortCode.trim().toLowerCase().slice(0, 8);

    if (!cleanTitle || !cleanNative || !cleanShort) {
      setNotice({
        type: 'error',
        text: "Title, nativeTitle va shortCode maydonlarini to'ldiring.",
      });
      return;
    }

    try {
      await api.post('/languages', {
        title: cleanTitle,
        nativeTitle: cleanNative,
        shortCode: cleanShort,
      });
      setLangTitle('');
      setNativeTitle('');
      setShortCode('');
      showSuccess("Til qo'shildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Tilni qo'shishda xatolik.");
    }
  }

  async function handleDeleteLanguage(id: number) {
    try {
      await api.delete(`/languages/${id}`);
      showSuccess("Til o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Tilni o'chirishda xatolik.");
    }
  }

  // Dictionaries handlers
  async function handleSaveDictionary(e: FormEvent) {
    e.preventDefault();
    const payload = {
      title: dictTitle.trim(),
      description: dictDescription.trim() || null,
      sourceLanguageId: Number(sourceLangId),
      targetLanguageId: Number(targetLangId),
    };

    try {
      if (editingDictId !== null) {
        await api.patch(`/dictionaries/${editingDictId}`, payload);
        showSuccess("Lug'at yangilandi.");
      } else {
        await api.post('/dictionaries', payload);
        showSuccess("Yangi lug'at yaratildi.");
      }
      setDictTitle('');
      setDictDescription('');
      setEditingDictId(null);
      await loadAllData();
    } catch (err) {
      showError(err, "Lug'atni saqlashda xatolik.");
    }
  }

  function startEditDictionary(dict: DictionaryModel) {
    setEditingDictId(dict.id);
    setDictTitle(dict.title);
    setDictDescription(dict.description ?? '');
    setSourceLangId(dict.sourceLanguageId);
    setTargetLangId(dict.targetLanguageId);
  }

  async function handleDeleteDictionary(id: number) {
    try {
      await api.delete(`/dictionaries/${id}`);
      if (editingDictId === id) {
        setEditingDictId(null);
        setDictTitle('');
        setDictDescription('');
      }
      showSuccess("Lug'at o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Lug'atni o'chirishda xatolik.");
    }
  }

  // Words handlers
  async function handleCreateWord(e: FormEvent) {
    e.preventDefault();
    try {
      const { data } = await api.post<WordModel>('/words', {
        value: wordValue.trim(),
        dictionaryId: Number(wordDictId),
        partOfSpeechId: Number(wordPosId),
      });
      setWordValue('');
      showSuccess("Yangi so'z qo'shildi.");
      await loadAllData();
      if (data?.id) {
        setSelectedWordId(data.id);
        setActiveTab('words');
      }
    } catch (err) {
      showError(err, "So'z qo'shishda xatolik.");
    }
  }

  async function handleDeleteWord(id: number) {
    try {
      await api.delete(`/words/${id}`);
      showSuccess("So'z o'chirildi.");
      if (selectedWordId === id) {
        setSelectedWordId('');
      }
      await loadAllData();
    } catch (err) {
      showError(err, "So'zni o'chirishda xatolik.");
    }
  }

  // Meaning handlers
  async function handleCreateMeaning(e: FormEvent) {
    e.preventDefault();
    if (typeof selectedWordId !== 'number') return;

    try {
      await api.post('/meanings', {
        wordId: selectedWordId,
        shortValue: meaningShortValue.trim() || null,
        value: meaningValue.trim(),
        notes: meaningNotes.trim() || null,
        cefrLevel: meaningCefr || null,
        position: Number(meaningPosition) || 1,
      });
      setMeaningShortValue('');
      setMeaningValue('');
      setMeaningNotes('');
      setMeaningPosition((prev) => prev + 1);
      showSuccess("Ma'no qo'shildi.");
      await loadWordDetail(selectedWordId);
    } catch (err) {
      showError(err, "Ma'no qo'shishda xatolik.");
    }
  }

  async function handleDeleteMeaning(meaningId: number) {
    if (typeof selectedWordId !== 'number') return;
    try {
      await api.delete(`/meanings/${meaningId}`);
      showSuccess("Ma'no o'chirildi.");
      await loadWordDetail(selectedWordId);
    } catch (err) {
      showError(err, "Ma'noni o'chirishda xatolik.");
    }
  }

  // Example handlers
  async function handleCreateExample(e: FormEvent) {
    e.preventDefault();
    if (typeof selectedWordId !== 'number' || !exampleMeaningId) return;

    try {
      await api.post('/examples', {
        meaningId: Number(exampleMeaningId),
        value: exampleValue.trim(),
        usage: exampleUsage.trim() || 'general',
      });
      setExampleValue('');
      showSuccess("Misol qo'shildi.");
      await loadWordDetail(selectedWordId);
    } catch (err) {
      showError(err, "Misol qo'shishda xatolik.");
    }
  }

  async function handleDeleteExample(exampleId: number) {
    if (typeof selectedWordId !== 'number') return;
    try {
      await api.delete(`/examples/${exampleId}`);
      showSuccess("Misol o'chirildi.");
      await loadWordDetail(selectedWordId);
    } catch (err) {
      showError(err, "Misolni o'chirishda xatolik.");
    }
  }

  // Pronunciation handlers
  async function handleCreatePronunciation(e: FormEvent) {
    e.preventDefault();
    if (typeof selectedWordId !== 'number') return;

    try {
      await api.post('/pronunciations', {
        wordId: selectedWordId,
        categoryId: Number(pronCatId),
        value: pronValue.trim(),
        audio: pronAudio.trim() || null,
      });
      setPronValue('');
      setPronAudio('');
      showSuccess("Talaffuz qo'shildi.");
      await loadWordDetail(selectedWordId);
    } catch (err) {
      showError(err, "Talaffuz qo'shishda xatolik.");
    }
  }

  async function handleDeletePronunciation(pronId: number) {
    if (typeof selectedWordId !== 'number') return;
    try {
      await api.delete(`/pronunciations/${pronId}`);
      showSuccess("Talaffuz o'chirildi.");
      await loadWordDetail(selectedWordId);
    } catch (err) {
      showError(err, "Talaffuzni o'chirishda xatolik.");
    }
  }

  // Grammar & Properties handlers
  async function handleCreatePos(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/parts-of-speech', {
        title: posTitle.trim(),
        shortTitle: posShortTitle.trim() || null,
        languageId: Number(posLangId),
      });
      setPosTitle('');
      setPosShortTitle('');
      showSuccess("So'z turkumi qo'shildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "So'z turkumini qo'shishda xatolik.");
    }
  }

  async function handleDeletePos(id: number) {
    try {
      await api.delete(`/parts-of-speech/${id}`);
      showSuccess("So'z turkumi o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "So'z turkumini o'chirishda xatolik.");
    }
  }

  async function handleCreatePropCat(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/property-categories', {
        title: propCatTitle.trim(),
        languageId: Number(propCatLangId),
      });
      setPropCatTitle('');
      showSuccess("Property kategoriyasi qo'shildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Property kategoriyasini qo'shishda xatolik.");
    }
  }

  async function handleDeletePropCat(id: number) {
    try {
      await api.delete(`/property-categories/${id}`);
      showSuccess("Property kategoriyasi o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Property kategoriyasini o'chirishda xatolik.");
    }
  }

  async function handleCreateProperty(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/properties', {
        value: propValue.trim(),
        categoryId: Number(propCatId),
      });
      setPropValue('');
      showSuccess("Property qo'shildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Property qo'shishda xatolik.");
    }
  }

  async function handleDeleteProperty(id: number) {
    try {
      await api.delete(`/properties/${id}`);
      showSuccess("Property o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Propertyni o'chirishda xatolik.");
    }
  }

  async function handleCreatePronCat(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/pronunciation-categories', {
        title: pronCatTitle.trim(),
        languageId: Number(pronCatLangId),
      });
      setPronCatTitle('');
      showSuccess("Talaffuz kategoriyasi qo'shildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Talaffuz kategoriyasini qo'shishda xatolik.");
    }
  }

  async function handleDeletePronCat(id: number) {
    try {
      await api.delete(`/pronunciation-categories/${id}`);
      showSuccess("Talaffuz kategoriyasi o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Talaffuz kategoriyasini o'chirishda xatolik.");
    }
  }

  // Users & Roles handlers
  async function handleAssignRole(userId: number) {
    const roleId = selectedRoleByUser[userId] ?? roles[0]?.id;
    if (!roleId) return;
    try {
      await api.post('/roles/assign', {
        userId,
        roleId: Number(roleId),
      });
      showSuccess("Rol biriktirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Rol biriktirishda xatolik.");
    }
  }

  async function handleDeleteUser(userId: number) {
    try {
      await api.delete(`/users/${userId}`);
      showSuccess("Foydalanuvchi o'chirildi.");
      await loadAllData();
    } catch (err) {
      showError(err, "Foydalanuvchini o'chirishda xatolik.");
    }
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'dictionaries', label: 'Dictionaries & Languages' },
    { id: 'words', label: 'Words, Meanings & Examples' },
    { id: 'grammar', label: 'Grammar & Properties' },
    { id: 'users', label: 'Users & Roles' },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Admin Control Panel
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Lug‘atlar, so‘zlar, ma’nolar, misollar, grammatika va
              foydalanuvchilarni boshqarish.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAllData}
            className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh data
          </button>
        </div>

        {notice && (
          <div
            className={`mt-5 flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="ml-4 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-slate-500">
            Yuklanmoqda...
          </p>
        ) : (
          <>
            {/* TAB 1: DICTIONARIES & LANGUAGES */}
            {activeTab === 'dictionaries' && (
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    {editingDictId !== null
                      ? `Edit Dictionary #${editingDictId}`
                      : 'Create Dictionary'}
                  </h2>

                  <form onSubmit={handleSaveDictionary} className="mt-4 space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Title
                      </label>
                      <input
                        type="text"
                        required
                        value={dictTitle}
                        onChange={(e) => setDictTitle(e.target.value)}
                        placeholder="English - Uzbek"
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Description
                      </label>
                      <input
                        type="text"
                        value={dictDescription}
                        onChange={(e) => setDictDescription(e.target.value)}
                        placeholder="Short description..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Source Language ID
                        </label>
                        {languages.length > 0 ? (
                          <select
                            value={sourceLangId}
                            onChange={(e) =>
                              setSourceLangId(Number(e.target.value))
                            }
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                          >
                            {languages.map((l) => (
                              <option key={l.id} value={l.id}>
                                #{l.id} - {l.title}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="number"
                            required
                            value={sourceLangId}
                            onChange={(e) =>
                              setSourceLangId(Number(e.target.value))
                            }
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Target Language ID
                        </label>
                        {languages.length > 0 ? (
                          <select
                            value={targetLangId}
                            onChange={(e) =>
                              setTargetLangId(Number(e.target.value))
                            }
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                          >
                            {languages.map((l) => (
                              <option key={l.id} value={l.id}>
                                #{l.id} - {l.title}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="number"
                            required
                            value={targetLangId}
                            onChange={(e) =>
                              setTargetLangId(Number(e.target.value))
                            }
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        {editingDictId !== null
                          ? 'Update dictionary'
                          : 'Create dictionary'}
                      </button>
                      {editingDictId !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDictId(null);
                            setDictTitle('');
                            setDictDescription('');
                          }}
                          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold uppercase text-slate-400">
                      Dictionaries ({dictionaries.length})
                    </h3>
                    {dictionaries.map((dict) => (
                      <div
                        key={dict.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {dict.title}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              (#{dict.id})
                            </span>
                          </p>
                          {dict.description && (
                            <p className="text-xs text-slate-500">
                              {dict.description}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEditDictionary(dict)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDictionary(dict.id)}
                            className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Languages ({languages.length})
                  </h2>

                  <form onSubmit={handleCreateLanguage} className="mt-4 space-y-2.5">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        maxLength={64}
                        value={langTitle}
                        onChange={(e) => setLangTitle(e.target.value)}
                        placeholder="Title (e.g. English)"
                        className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                      />
                      <input
                        type="text"
                        required
                        maxLength={64}
                        value={nativeTitle}
                        onChange={(e) => setNativeTitle(e.target.value)}
                        placeholder="Native title (e.g. English / O'zbekcha)"
                        className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        maxLength={8}
                        value={shortCode}
                        onChange={(e) => setShortCode(e.target.value)}
                        placeholder="Short code (e.g. en, uz)"
                        className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Add language
                      </button>
                    </div>
                  </form>

                  <div className="mt-5 space-y-2">
                    {languages.map((lang) => (
                      <div
                        key={lang.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-sm"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">
                            {lang.title}
                          </span>
                          {lang.nativeTitle ? ` (${lang.nativeTitle})` : ''}{' '}
                          <span className="text-xs text-slate-400">
                            (#{lang.id}
                            {lang.shortCode ? ` · ${lang.shortCode}` : ''})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteLanguage(lang.id)}
                          className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: WORDS, MEANINGS & EXAMPLES */}
            {activeTab === 'words' && (
              <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
                <section className="space-y-6">
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
                    <h2 className="text-base font-bold text-slate-900">
                      Create Word
                    </h2>

                    <form onSubmit={handleCreateWord} className="mt-4 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Word
                        </label>
                        <input
                          type="text"
                          required
                          value={wordValue}
                          onChange={(e) => setWordValue(e.target.value)}
                          placeholder="e.g. resilient"
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Dictionary
                        </label>
                        <select
                          value={wordDictId}
                          onChange={(e) => setWordDictId(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                          {dictionaries.map((d) => (
                            <option key={d.id} value={d.id}>
                              #{d.id} - {d.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Part of Speech
                        </label>
                        <select
                          value={wordPosId}
                          onChange={(e) => setWordPosId(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                          {partsOfSpeech.map((p) => (
                            <option key={p.id} value={p.id}>
                              #{p.id} - {p.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Create word
                      </button>
                    </form>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
                    <h3 className="text-xs font-bold uppercase text-slate-400">
                      Words ({words.length})
                    </h3>
                    <div className="mt-3 max-h-96 space-y-1.5 overflow-y-auto">
                      {words.map((w) => (
                        <div
                          key={w.id}
                          className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                            selectedWordId === w.id
                              ? 'bg-blue-50 font-semibold text-blue-700'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedWordId(w.id)}
                            className="flex-1 text-left"
                          >
                            {w.value}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              (#{w.id})
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWord(w.id)}
                            className="ml-2 text-xs text-red-500 hover:underline"
                          >
                            Del
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="space-y-6">
                  {!selectedWordDetail ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                      Ma’no, misol va talaffuz qo‘shish uchun chapdan so‘zni
                      tanlang.
                    </div>
                  ) : (
                    <>
                      <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-900">
                          Manage: {selectedWordDetail.value}{' '}
                          <span className="text-sm font-normal text-slate-400">
                            (#{selectedWordDetail.id})
                          </span>
                        </h2>

                        <form
                          onSubmit={handleCreateMeaning}
                          className="mt-5 space-y-3 border-t border-slate-100 pt-4"
                        >
                          <h3 className="text-xs font-bold uppercase text-blue-600">
                            + Add Meaning
                          </h3>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <input
                              type="text"
                              value={meaningShortValue}
                              onChange={(e) =>
                                setMeaningShortValue(e.target.value)
                              }
                              placeholder="Short value (e.g. chidamli)"
                              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            <select
                              value={meaningCefr}
                              onChange={(e) =>
                                setMeaningCefr(e.target.value as CefrLevel | '')
                              }
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                            >
                              <option value="">No CEFR</option>
                              <option value="a1">A1</option>
                              <option value="a2">A2</option>
                              <option value="b1">B1</option>
                              <option value="b2">B2</option>
                              <option value="c1">C1</option>
                              <option value="c2">C2</option>
                            </select>
                            <input
                              type="number"
                              min={1}
                              value={meaningPosition}
                              onChange={(e) =>
                                setMeaningPosition(Number(e.target.value))
                              }
                              placeholder="Position"
                              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>
                          <input
                            type="text"
                            required
                            value={meaningValue}
                            onChange={(e) => setMeaningValue(e.target.value)}
                            placeholder="Full definition / meaning..."
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                          />
                          <input
                            type="text"
                            value={meaningNotes}
                            onChange={(e) => setMeaningNotes(e.target.value)}
                            placeholder="Notes (optional)"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Add meaning
                          </button>
                        </form>

                        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                          {(selectedWordDetail.meanings ?? []).map((m) => (
                            <div
                              key={m.id}
                              className="flex items-start justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                            >
                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {m.shortValue ? `${m.shortValue} — ` : ''}
                                  {m.value}{' '}
                                  <span className="text-xs font-normal text-slate-400">
                                    (Meaning #{m.id}
                                    {m.cefrLevel
                                      ? ` · ${m.cefrLevel.toUpperCase()}`
                                      : ''}
                                    )
                                  </span>
                                </p>
                                {m.notes && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    Note: {m.notes}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteMeaning(m.id)}
                                className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600"
                              >
                                Delete
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
                        <h3 className="text-xs font-bold uppercase text-blue-600">
                          + Add Example
                        </h3>
                        <form
                          onSubmit={handleCreateExample}
                          className="mt-3 space-y-3"
                        >
                          <div className="grid gap-3 sm:grid-cols-2">
                            <select
                              required
                              value={exampleMeaningId}
                              onChange={(e) =>
                                setExampleMeaningId(Number(e.target.value))
                              }
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                            >
                              <option value="">Select meaning...</option>
                              {(selectedWordDetail.meanings ?? []).map((m) => (
                                <option key={m.id} value={m.id}>
                                  #{m.id} - {m.shortValue || m.value.slice(0, 35)}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={exampleUsage}
                              onChange={(e) => setExampleUsage(e.target.value)}
                              placeholder="Usage (e.g. spoken, formal)"
                              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>
                          <input
                            type="text"
                            required
                            value={exampleValue}
                            onChange={(e) => setExampleValue(e.target.value)}
                            placeholder="Example sentence..."
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Add example
                          </button>
                        </form>

                        <div className="mt-4 space-y-2">
                          {(selectedWordDetail.meanings ?? []).flatMap((m) =>
                            (m.examples ?? []).map((ex) => (
                              <div
                                key={ex.id}
                                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-xs"
                              >
                                <span>
                                  <strong className="text-slate-500">
                                    [Meaning #{m.id}]
                                  </strong>{' '}
                                  “{ex.value}”
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExample(ex.id)}
                                  className="text-red-600 hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            )),
                          )}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
                        <h3 className="text-xs font-bold uppercase text-blue-600">
                          + Add Pronunciation
                        </h3>
                        <form
                          onSubmit={handleCreatePronunciation}
                          className="mt-3 grid gap-3 sm:grid-cols-3"
                        >
                          <select
                            value={pronCatId}
                            onChange={(e) =>
                              setPronCatId(Number(e.target.value))
                            }
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            {pronCategories.map((pc) => (
                              <option key={pc.id} value={pc.id}>
                                #{pc.id} - {pc.title}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            required
                            value={pronValue}
                            onChange={(e) => setPronValue(e.target.value)}
                            placeholder="IPA / transcription"
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            type="text"
                            value={pronAudio}
                            onChange={(e) => setPronAudio(e.target.value)}
                            placeholder="Audio URL (optional)"
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                          <div className="sm:col-span-3">
                            <button
                              type="submit"
                              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Add pronunciation
                            </button>
                          </div>
                        </form>

                        <div className="mt-4 space-y-2">
                          {(selectedWordDetail.pronunciations ?? []).map(
                            (pr) => (
                              <div
                                key={pr.id}
                                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-xs"
                              >
                                <span className="font-mono">
                                  {pr.value}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePronunciation(pr.id)}
                                  className="text-red-600 hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </section>
              </div>
            )}

            {/* TAB 3: GRAMMAR & PROPERTIES */}
            {activeTab === 'grammar' && (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Parts of Speech ({partsOfSpeech.length})
                  </h2>
                  <form onSubmit={handleCreatePos} className="mt-4 space-y-2.5">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={posTitle}
                        onChange={(e) => setPosTitle(e.target.value)}
                        placeholder="Title (e.g. Noun)"
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={posShortTitle}
                        onChange={(e) => setPosShortTitle(e.target.value)}
                        placeholder="Short (e.g. n.)"
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        required
                        value={posLangId}
                        onChange={(e) => setPosLangId(Number(e.target.value))}
                        placeholder="Language ID"
                        className="w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                      >
                        Add POS
                      </button>
                    </div>
                  </form>
                  <div className="mt-4 space-y-1.5">
                    {partsOfSpeech.map((pos) => (
                      <div
                        key={pos.id}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                      >
                        <span>
                          <strong>{pos.title}</strong> (#{pos.id})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePos(pos.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Pronunciation Categories ({pronCategories.length})
                  </h2>
                  <form
                    onSubmit={handleCreatePronCat}
                    className="mt-4 flex gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={pronCatTitle}
                      onChange={(e) => setPronCatTitle(e.target.value)}
                      placeholder="Category (e.g. US, UK)"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      required
                      value={pronCatLangId}
                      onChange={(e) =>
                        setPronCatLangId(Number(e.target.value))
                      }
                      placeholder="Lang ID"
                      className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </form>
                  <div className="mt-4 space-y-1.5">
                    {pronCategories.map((pc) => (
                      <div
                        key={pc.id}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                      >
                        <span>
                          <strong>{pc.title}</strong> (#{pc.id})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePronCat(pc.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Property Categories ({propCategories.length})
                  </h2>
                  <form
                    onSubmit={handleCreatePropCat}
                    className="mt-4 flex gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={propCatTitle}
                      onChange={(e) => setPropCatTitle(e.target.value)}
                      placeholder="Category title"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      required
                      value={propCatLangId}
                      onChange={(e) =>
                        setPropCatLangId(Number(e.target.value))
                      }
                      placeholder="Lang ID"
                      className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </form>
                  <div className="mt-4 space-y-1.5">
                    {propCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                      >
                        <span>
                          <strong>{cat.title}</strong> (#{cat.id})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePropCat(cat.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Properties ({properties.length})
                  </h2>
                  <form
                    onSubmit={handleCreateProperty}
                    className="mt-4 flex gap-2"
                  >
                    <select
                      value={propCatId}
                      onChange={(e) => setPropCatId(Number(e.target.value))}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      {propCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          #{cat.id} - {cat.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={propValue}
                      onChange={(e) => setPropValue(e.target.value)}
                      placeholder="Property value"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </form>
                  <div className="mt-4 space-y-1.5">
                    {properties.map((prop) => (
                      <div
                        key={prop.id}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                      >
                        <span>
                          <strong>{prop.value}</strong> (#{prop.id} · Cat #
                          {prop.categoryId})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteProperty(prop.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 4: USERS & ROLES */}
            {activeTab === 'users' && (
              <section className="mt-6 rounded-2xl border border-slate-200/90 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">
                  Users ({users.length})
                </h2>

                <div className="mt-4 space-y-3">
                  {users.map((u) => {
                    const currentRoleNames = Array.isArray(u.roles)
                      ? u.roles.map(getRoleName).filter(Boolean)
                      : [];
                    const chosenRoleId =
                      selectedRoleByUser[u.id] ?? roles[0]?.id ?? '';

                    return (
                      <div
                        key={u.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {u.firstName} {u.lastName}{' '}
                            <span className="font-normal text-slate-500">
                              (@{u.username} · #{u.id})
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Roles:{' '}
                            {currentRoleNames.length > 0
                              ? currentRoleNames.join(', ')
                              : '—'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {roles.length > 0 && (
                            <>
                              <select
                                value={chosenRoleId}
                                onChange={(e) =>
                                  setSelectedRoleByUser((prev) => ({
                                    ...prev,
                                    [u.id]: Number(e.target.value),
                                  }))
                                }
                                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                              >
                                {roles.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.name || r.title || `Role #${r.id}`}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleAssignRole(u.id)}
                                className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Assign role
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}