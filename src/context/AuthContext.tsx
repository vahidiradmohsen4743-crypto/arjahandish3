import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchLoginLog } from '../lib/library';
import { apiUrl } from '../lib/api';
import {
  readLoginLog,
  type LoginRecord,
} from '../lib/loginLog';
import type { Role, User } from '../types';

const API_BASE = apiUrl('/api');

interface AuthContextValue {
  user: User | null;
  login: (username: string, password: string, role: Role) => Promise<string | null>;
  logout: () => Promise<void>;
  loginLog: LoginRecord[];
  registerAdmin: (input: {
    username: string;
    password: string;
    name?: string;
  }) => Promise<string | null>;
  registerTeacher: (input: {
    email: string;
    password: string;
    name?: string;
  }) => Promise<string | null>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Arja-Client': 'arja-andish-3',
      ...(init.headers as Record<string, string> | undefined),
    },
  });
}

function toUser(payload: unknown): User | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = payload as Record<string, unknown>;
  const user = (data.user ?? data) as Record<string, unknown>;
  if (typeof user.id !== 'string' || typeof user.username !== 'string') return null;
  return {
    id: user.id,
    username: user.username,
    role: (user.role as Role) ?? 'student',
    name: String(user.name ?? user.username),
    title: String(user.title ?? ''),
    profileId: typeof user.profileId === 'string' ? user.profileId : undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loginLog, setLoginLog] = useState<LoginRecord[]>(readLoginLog);

  useEffect(() => {
    let active = true;
    apiFetch('/auth/me', { method: 'GET' })
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json().catch(() => null);
        const found = toUser(data);
        if (found) setUser(found);
      })
      .catch(() => {
        // Keep signed-out state when the server is unavailable.
      });
    fetchLoginLog()
      .then((entries: unknown[]) => {
        if (!active) return;
        const valid = entries.filter(
          (item): item is LoginRecord =>
            !!item &&
            typeof item === 'object' &&
            typeof (item as LoginRecord).id === 'string' &&
            typeof (item as LoginRecord).at === 'string',
        );
        if (valid.length) {
          try {
            window.localStorage.setItem('arja-andish-logins-v1', JSON.stringify(valid.slice(0, 200)));
          } catch {
            // Ignore storage errors.
          }
          setLoginLog(valid.slice(0, 200));
        }
      })
      .catch(() => {
        // Keep local log when the cloud is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshLoginLog = useCallback(async () => {
    try {
      const entries = await fetchLoginLog();
      const valid: LoginRecord[] = (entries as unknown[]).filter(
        (item): item is LoginRecord =>
          !!item &&
          typeof item === 'object' &&
          typeof (item as LoginRecord).id === 'string' &&
          typeof (item as LoginRecord).at === 'string',
      );
      if (valid.length) {
        try {
          window.localStorage.setItem('arja-andish-logins-v1', JSON.stringify(valid.slice(0, 200)));
        } catch {
          // Ignore storage errors.
        }
        setLoginLog(valid.slice(0, 200));
      }
    } catch {
      // Keep current log.
    }
  }, []);

  const login = useCallback(
    async (username: string, password: string, role: Role): Promise<string | null> => {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password, role }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const code = (data as { error?: string } | null)?.error;
        if (code === 'wrong-role') {
          return 'این حساب کاربری به نقش انتخاب‌شده تعلق ندارد نقش درست را انتخاب کنید';
        }
        return 'نام کاربری یا رمز عبور درست نیست';
      }
      const data = await res.json().catch(() => null);
      const found = toUser(data);
      if (!found) return 'پاسخ سرور نامعتبر است';
      setUser(found);
      void refreshLoginLog();
      return null;
    },
    [refreshLoginLog],
  );

  const registerAdmin = useCallback(
    async ({
      username,
      password,
      name,
    }: {
      username: string;
      password: string;
      name?: string;
    }): Promise<string | null> => {
      const res = await apiFetch('/auth/register-admin', {
        method: 'POST',
        body: JSON.stringify({ username, password, name }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const code = (data as { error?: string } | null)?.error;
        if (code === 'username-taken') {
          return 'این نام کاربری قبلاً ثبت شده است نام کاربری دیگری انتخاب کنید';
        }
        if (code === 'bad-password') {
          return 'رمز عبور باید حداقل ۶ کاراکتر باشد';
        }
        return 'ثبت حساب مدیر ممکن نشد دوباره تلاش کنید';
      }
      const data = await res.json().catch(() => null);
      const found = toUser(data);
      if (!found) return 'پاسخ سرور نامعتبر است';
      setUser(found);
      void refreshLoginLog();
      return null;
    },
    [refreshLoginLog],
  );

  const registerTeacher = useCallback(
    async ({
      email,
      password,
      name,
    }: {
      email: string;
      password: string;
      name?: string;
    }): Promise<string | null> => {
      const res = await apiFetch('/auth/register-teacher', {
        method: 'POST',
        body: JSON.stringify({ email, password, name }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const code = (data as { error?: string } | null)?.error;
        if (code === 'email-taken') {
          return 'این ایمیل قبلاً ثبت شده است ایمیل دیگری انتخاب کنید';
        }
        if (code === 'bad-email') {
          return 'ایمیل معتبر نیست';
        }
        if (code === 'bad-password') {
          return 'رمز عبور باید حداقل ۶ کاراکتر باشد';
        }
        return 'ثبت حساب دبیر ممکن نشد دوباره تلاش کنید';
      }
      const data = await res.json().catch(() => null);
      const found = toUser(data);
      if (!found) return 'پاسخ سرور نامعتبر است';
      setUser(found);
      void refreshLoginLog();
      return null;
    },
    [refreshLoginLog],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<string | null> => {
      const res = await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const code = (data as { error?: string } | null)?.error;
        if (code === 'wrong-password') return 'رمز فعلی درست نیست';
        if (code === 'bad-password') return 'رمز جدید باید حداقل ۶ کاراکتر باشد';
        if (code === 'unauthorized') return 'نشست شما منقضی شده دوباره وارد شوید';
        return 'تغییر رمز ممکن نشد دوباره تلاش کنید';
      }
      return null;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout.
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, login, logout, loginLog, registerAdmin, registerTeacher, changePassword }),
    [user, login, logout, loginLog, registerAdmin, registerTeacher, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
