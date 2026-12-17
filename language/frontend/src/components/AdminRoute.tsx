import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { getMe } from '../api/auth.api';
import { isAdminOrSuperAdmin } from '../utils/authRole';
import { getAuthToken } from '../utils/cookie';
import type { AuthUser } from '../types/models';

interface AdminRouteProps {
  children: ReactNode;
}

function getStoredUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem('auth_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function AdminRoute({ children }: AdminRouteProps) {
  const token = getAuthToken();
  const [user, setUser] = useState<AuthUser | null>(getStoredUser);
  const [checking, setChecking] = useState<boolean>(
    Boolean(token) && !getStoredUser()?.roles,
  );

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }

    let active = true;
    getMe()
      .then((me) => {
        if (active && me) {
          setUser(me);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f9fb] text-sm text-slate-500">
        Ruxsat tekshirilmoqda...
      </div>
    );
  }

  if (!isAdminOrSuperAdmin(user)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
