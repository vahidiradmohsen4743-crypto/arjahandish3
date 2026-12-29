import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_USERS } from '../data/seed';
import {
  appendCloudLoginLog,
  fetchAccounts,
  fetchLoginLog as fetchCloudLoginLog,
  saveAccounts,
} from '../lib/library';
import {
  appendLoginLog,
  fetchClientIp,
  readLoginLog,
  type LoginRecord,
} from '../lib/loginLog';
import type { Role, User } from '../types';

const SESSION_KEY = 'arja-andish-session-v1';
const ACCOUNTS_KEY = 'arja-andish-admin-accounts-v1';
const TEACHER_ACCOUNTS_KEY = 'arja-andish-teacher-accounts-v1';

interface AuthContextValue {
  user: User | null;
  login: (username: string, password: string, role: Role) => string | null;
  quickLogin: (role: Role) => User | null;
  logout: () => void;
  loginLog: LoginRecord[];
  registerAdmin: (input: {
    username: string;
    password: string;
    name?: string;
  }) => string | null;
  registerTeacher: (input: {
    email: string;
    password: string;
    name?: string;
  }) => string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readAdminAccounts(): User[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is User =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as User).id === 'string' &&
        typeof (item as User).username === 'string' &&
        typeof (item as User).password === 'string' &&
        (item as User).role === 'admin',
    );
  } catch {
    return [];
  }
}

function readTeacherAccounts(): User[] {
  try {
    const raw = window.localStorage.getItem(TEACHER_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is User =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as User).id === 'string' &&
        typeof (item as User).username === 'string' &&
        typeof (item as User).password === 'string' &&
        (item as User).role === 'teacher',
    );
  } catch {
    return [];
  }
}

function saveTeacherAccounts(accounts: User[]) {
  try {
    window.localStorage.setItem(TEACHER_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Storage full or blocked: the account still works for this tab.
  }
}

function readAllUsers(): User[] {
  return [...DEMO_USERS, ...readAdminAccounts(), ...readTeacherAccounts()];
}

function saveAdminAccounts(accounts: User[]) {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Storage full or blocked: the account still works for this tab.
  }
}

function readSession(): User | null {
  try {
    const id = window.localStorage.getItem(SESSION_KEY);
    return readAllUsers().find((user) => user.id === id) ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readSession);

  useEffect(() => {
    fetchAccounts()
      .then((accounts) => {
        const adminAccounts = accounts.filter(
          (item): item is User =>
            !!item &&
            typeof item === 'object' &&
            (item as User).role === 'admin' &&
            typeof (item as User).username === 'string',
        );
        const teacherAccounts = accounts.filter(
          (item): item is User =>
            !!item &&
            typeof item === 'object' &&
            (item as User).role === 'teacher' &&
            typeof (item as User).username === 'string',
        );
        saveAdminAccounts(adminAccounts);
        saveTeacherAccounts(teacherAccounts);
      })
      .catch(() => {
        // Keep local accounts when the cloud is unavailable.
      });
    fetchCloudLoginLog()
      .then((entries) => {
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
  }, []);  const [loginLog, setLoginLog] = useState<LoginRecord[]>(readLoginLog);

  const persist = useCallback((next: User | null) => {
    try {
      if (next) window.localStorage.setItem(SESSION_KEY, next.id);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // The session still works for this tab when storage is blocked.
    }
  }, []);

  const recordLogin = useCallback((account: User) => {
    const at = new Date().toISOString();
    void fetchClientIp().then((ip) => {
      const entry: LoginRecord = {
        id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: account.name,
        username: account.username,
        role: account.role,
        ip,
        at,
      };
      setLoginLog(appendLoginLog(entry));
      appendCloudLoginLog(entry).catch(() => {
        // Keep the local log when the cloud is unavailable.
      });
    });
  }, []);

  const login = useCallback(
    (username: string, password: string, role: Role): string | null => {
      const normalized = username.trim().toLowerCase();
      const found = readAllUsers().find(
        (item) => item.username.toLowerCase() === normalized,
      );
      if (!found || found.password !== password) {
        return 'نام کاربری یا رمز عبور درست نیست';
      }
      if (found.role !== role) {
        return 'این حساب کاربری به نقش انتخاب‌شده تعلق ندارد نقش درست را انتخاب کنید';
      }
      setUser(found);
      persist(found);
      recordLogin(found);
      return null;
    },
    [persist, recordLogin],
  );

  const quickLogin = useCallback(
    (role: Role): User | null => {
      const found = DEMO_USERS.find((item) => item.role === role) ?? null;
      if (!found) return null;
      setUser(found);
      persist(found);
      recordLogin(found);
      return found;
    },
    [persist, recordLogin],
  );

  const registerAdmin = useCallback(
    ({
      username,
      password,
      name,
    }: {
      username: string;
      password: string;
      name?: string;
    }): string | null => {
      const normalized = username.trim().toLowerCase();
      if (
        readAllUsers().some((item) => item.username.toLowerCase() === normalized)
      ) {
        return 'این نام کاربری قبلاً ثبت شده است نام کاربری دیگری انتخاب کنید';
      }
      const account: User = {
        id: `u-${Date.now()}`,
        username: normalized,
        password,
        role: 'admin',
        name: name?.trim() || 'مدیر',
        title: 'مدیر',
      };
      saveAdminAccounts([...readAdminAccounts(), account]);
      saveAccounts([...readAdminAccounts(), ...readTeacherAccounts()]).catch(() => {
        // Keep local accounts when the cloud is unavailable.
      });
      setUser(account);
      persist(account);
      recordLogin(account);
      return null;
    },
    [persist, recordLogin],
  );

  const registerTeacher = useCallback(
    ({
      email,
      password,
      name,
    }: {
      email: string;
      password: string;
      name?: string;
    }): string | null => {
      const normalized = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        return 'ایمیل معتبر نیست';
      }
      if (
        readAllUsers().some((item) => item.username.toLowerCase() === normalized)
      ) {
        return 'این ایمیل قبلاً ثبت شده است ایمیل دیگری انتخاب کنید';
      }
      const account: User = {
        id: `u-${Date.now()}`,
        username: normalized,
        password,
        role: 'teacher',
        name: name?.trim() || normalized.split('@')[0],
        title: 'دبیر',
        profileId: `t-${Date.now()}`,
      };
      saveTeacherAccounts([...readTeacherAccounts(), account]);
      saveAccounts([...readAdminAccounts(), ...readTeacherAccounts()]).catch(() => {
        // Keep local accounts when the cloud is unavailable.
      });
      setUser(account);
      persist(account);
      recordLogin(account);
      return null;
    },
    [persist, recordLogin],
  );

  const logout = useCallback(() => {
    setUser(null);
    persist(null);
  }, [persist]);

  const value = useMemo(
    () => ({ user, login, quickLogin, logout, loginLog, registerAdmin, registerTeacher }),
    [user, login, quickLogin, logout, loginLog, registerAdmin, registerTeacher],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
