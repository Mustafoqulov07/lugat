import type { AuthUser } from '../types/models';

export function extractRoleNames(user: AuthUser | null | undefined): string[] {
  if (!user || !Array.isArray(user.roles)) {
    return [];
  }

  const names: string[] = [];

  for (const item of user.roles) {
    if (typeof item === 'string') {
      names.push(item);
      continue;
    }

    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const nested =
        obj.role && typeof obj.role === 'object'
          ? (obj.role as Record<string, unknown>)
          : null;

      const candidate =
        (typeof obj.role === 'string' && obj.role) ||
        (typeof obj.name === 'string' && obj.name) ||
        (typeof obj.title === 'string' && obj.title) ||
        (typeof obj.code === 'string' && obj.code) ||
        (nested && typeof nested.name === 'string' && nested.name) ||
        (nested && typeof nested.title === 'string' && nested.title) ||
        (nested && typeof nested.code === 'string' && nested.code) ||
        '';

      if (candidate) {
        names.push(String(candidate));
      }
    }
  }

  return names;
}

export function isAdminOrSuperAdmin(
  user: AuthUser | null | undefined,
): boolean {
  const roles = extractRoleNames(user).map((r) => r.toLowerCase());
  return roles.some(
    (r) =>
      r === 'admin' ||
      r === 'super_admin' ||
      r === 'superadmin' ||
      r.includes('admin'),
  );
}
