import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_USERS } from '../data/seed';
import {
  appendLoginLog,
  fetchClientIp,
  readLoginLog,
  type LoginRecord,
} from '../lib/loginLog';
import type { Role, User } from '../types';

const SESSION_KEY = 'arja-andish-session-v1';

interface AuthContextValue {
  user: User | null;
  login: (username: string, password: string, role: Role) => string | null;
  quickLogin: (role: Role) => User | null;
  logout: () => void;
  loginLog: LoginRecord[];
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): User | null {
  try {
    const id = window.localStorage.getItem(SESSION_KEY);
    return DEMO_USERS.find((user) => user.id === id) ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readSession);
  const [loginLog, setLoginLog] = useState<LoginRecord[]>(readLoginLog);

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
    });
  }, []);

  const login = useCallback(
    (username: string, password: string, role: Role): string | null => {
      const normalized = username.trim().toLowerCase();
      const found = DEMO_USERS.find(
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

  const logout = useCallback(() => {
    setUser(null);
    persist(null);
  }, [persist]);

  const value = useMemo(
    () => ({ user, login, quickLogin, logout, loginLog }),
    [user, login, quickLogin, logout, loginLog],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
