import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { getMe } from '../api/auth.api';
import { extractRoleNames, isAdminOrSuperAdmin } from '../utils/authRole';
import { getAuthToken } from '../utils/cookie';
import type { AuthUser, DictionaryModel } from '../types/models';

interface NavbarProps {
  activeDictionary?: DictionaryModel;
  onResetDictionaries?: () => void;
  showLogoutInProfile?: boolean;
  onLogout?: () => void;
  currentUser?: AuthUser | null;
}

function getStoredUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem('auth_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function Navbar({
  activeDictionary,
  onResetDictionaries,
  showLogoutInProfile = false,
  onLogout,
  currentUser,
}: NavbarProps) {
  const isAuthenticated = Boolean(getAuthToken());
  const [fetchedUser, setFetchedUser] = useState<AuthUser | null>(getStoredUser);

  useEffect(() => {
    if (!isAuthenticated || currentUser) return;
    let active = true;
    getMe()
      .then((me) => {
        if (active && me) {
          setFetchedUser(me);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, currentUser]);

  const user = isAuthenticated ? (currentUser ?? fetchedUser) : null;
  const canAccessAdmin = isAuthenticated && isAdminOrSuperAdmin(user);
  const roleBadges = extractRoleNames(user);

  return (
    <header className="border-b border-slate-200/80 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-5">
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

          {onResetDictionaries ? (
            <button
              type="button"
              onClick={onResetDictionaries}
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Dictionaries
            </button>
          ) : (
            <NavLink
              to="/"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Dictionaries
            </NavLink>
          )}

          {canAccessAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`
              }
            >
              Admin Panel
            </NavLink>
          )}

          {activeDictionary && (
            <span className="hidden rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-block">
              {activeDictionary.title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          {isAuthenticated ? (
            <>
              <span className="hidden text-slate-600 sm:inline">
                {user?.username ?? 'User'}
                {roleBadges.length > 0 ? ` (${roleBadges.join(', ')})` : ''}
              </span>
              <NavLink
                to="/profile"
                className="rounded-lg bg-blue-600 px-4 py-1.5 font-semibold text-white transition hover:bg-blue-700"
              >
                Profile
              </NavLink>
              {showLogoutInProfile && onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Log out
                </button>
              )}
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="rounded-lg bg-blue-600 px-4 py-1.5 font-semibold text-white transition hover:bg-blue-700"
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}