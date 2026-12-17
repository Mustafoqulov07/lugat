import { useEffect, useState, type FormEvent } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { logout } from '../api/auth.api';
import { getWords } from '../api/words.api';
import { Navbar } from '../components/Navbar';
import { WordCard } from '../components/WordCard';
import { clearAuthToken, getAuthToken } from '../utils/cookie';
import { getSavedWordIds, removeSavedWordId } from '../utils/savedWords';
import type { AuthUser, Gender, WordModel } from '../types/models';

function getStoredUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem('auth_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function formatRoleItem(
  item: unknown,
  index: number,
): { key: string; label: string } {
  if (typeof item === 'string') {
    return { key: `${item}-${index}`, label: item };
  }
  if (item && typeof item === 'object') {
    const obj = item as Record<string, unknown>;
    const nested =
      obj.role && typeof obj.role === 'object'
        ? (obj.role as Record<string, unknown>)
        : null;
    const rawLabel =
      (typeof obj.role === 'string' && obj.role) ||
      (typeof obj.name === 'string' && obj.name) ||
      (typeof obj.title === 'string' && obj.title) ||
      (nested && typeof nested.name === 'string' && nested.name) ||
      (nested && typeof nested.title === 'string' && nested.title) ||
      (nested && typeof nested.code === 'string' && nested.code) ||
      'ROLE';
    return { key: `role-${rawLabel}-${index}`, label: String(rawLabel) };
  }
  return { key: `role-${index}`, label: 'ROLE' };
}

export function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(getStoredUser);
  const [savedWords, setSavedWords] = useState<WordModel[]>([]);
  const [loading, setLoading] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState<string>('');
  const [birthDate, setBirthDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function syncFormFromUser(u: AuthUser) {
    setFirstName(u.firstName ?? '');
    setLastName(u.lastName ?? '');
    setUsername(u.username ?? '');
    setPhoneNumber(u.phoneNumber ?? '');
    setGender(u.gender ?? '');
    setBirthDate(u.birthDate ? u.birthDate.slice(0, 10) : '');
  }

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    let active = true;
    const savedIds = getSavedWordIds();

    Promise.all([
      api.get<AuthUser>('/auth/me').catch(() => null),
      savedIds.length > 0 ? getWords().catch(() => []) : Promise.resolve([]),
    ])
      .then(([meRes, allWords]) => {
        if (!active) return;
        if (meRes?.data) {
          setUser(meRes.data);
          syncFormFromUser(meRes.data);
          sessionStorage.setItem('auth_user', JSON.stringify(meRes.data));
        }
        const currentIdSet = new Set(getSavedWordIds());
        setSavedWords(allWords.filter((w) => currentIdSet.has(w.id)));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user?.id) return;

    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const payload: Record<string, unknown> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        phoneNumber: phoneNumber.trim() || null,
        gender: (gender || null) as Gender | null,
        birthDate: birthDate ? new Date(birthDate).toISOString() : null,
      };

      const res = await api.patch<AuthUser>(`/users/${user.id}`, payload);
      const updatedUser: AuthUser = res.data?.id
        ? res.data
        : {
            ...user,
            firstName: payload.firstName as string,
            lastName: payload.lastName as string,
            username: payload.username as string,
            phoneNumber: payload.phoneNumber as string | null,
            gender: payload.gender as Gender | null,
            birthDate: payload.birthDate as string | null,
          };

      setUser(updatedUser);
      syncFormFromUser(updatedUser);
      sessionStorage.setItem('auth_user', JSON.stringify(updatedUser));
      setIsEditing(false);
      setStatusMessage("Profil ma'lumotlari saqlandi.");
    } catch (err: unknown) {
      const msg = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setErrorMessage(
        Array.isArray(msg)
          ? msg.join(', ')
          : msg || "Ma'lumotlarni yangilashda xatolik yuz berdi.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    try {
      logout();
    } catch {
      // ignore
    }
    clearAuthToken();
    sessionStorage.removeItem('auth_user');
    navigate('/login', { replace: true });
  }

  function handleRemoveSaved(wordId: number) {
    removeSavedWordId(wordId);
    setSavedWords((prev) => prev.filter((w) => w.id !== wordId));
  }

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.username ||
    'User';

  const initials =
    (user?.firstName?.[0] ?? user?.username?.[0] ?? 'U').toUpperCase() +
    (user?.lastName?.[0] ?? '').toUpperCase();

  const roleItems = Array.isArray(user?.roles)
    ? user.roles.map((r, idx) => formatRoleItem(r, idx))
    : [];

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-slate-900">
      <Navbar currentUser={user} showLogoutInProfile onLogout={handleLogout} />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white">
                {initials}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {fullName}
                </h1>
                <p className="text-sm text-slate-500">@{user?.username}</p>
                {roleItems.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {roleItems.map((item) => (
                      <span
                        key={item.key}
                        className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-600"
                      >
                        {item.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (user) syncFormFromUser(user);
                  setStatusMessage(null);
                  setErrorMessage(null);
                  setIsEditing((prev) => !prev);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {isEditing ? 'Cancel' : 'Edit profile'}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
              >
                Log out
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          {isEditing ? (
            <form
              onSubmit={handleSaveProfile}
              className="mt-6 space-y-4 border-t border-slate-100 pt-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    First name
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Last name
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone number
                  </label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+998901234567"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Not specified</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Birth date
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-6 text-sm sm:grid-cols-3">
              <div>
                <span className="text-xs text-slate-400">Phone number</span>
                <p className="mt-1 font-medium text-slate-800">
                  {user?.phoneNumber || '—'}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Gender</span>
                <p className="mt-1 font-medium capitalize text-slate-800">
                  {user?.gender || '—'}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Birth date</span>
                <p className="mt-1 font-medium text-slate-800">
                  {user?.birthDate
                    ? new Date(user.birthDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
            </div>
          )}
        </div>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">
            Saved vocabulary ({savedWords.length})
          </h2>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Yuklanmoqda...
            </p>
          ) : savedWords.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm text-slate-500">
                Hali saqlangan so'zlar yo'q.
              </p>
              <NavLink
                to="/"
                className="mt-4 inline-block rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                So'zlarni ko'rish
              </NavLink>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {savedWords.map((word) => (
                <div key={word.id} className="relative">
                  <WordCard word={word} />
                  <button
                    type="button"
                    onClick={() => handleRemoveSaved(word.id)}
                    className="mt-1.5 text-xs font-medium text-red-500 hover:underline"
                  >
                    Remove from saved
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
