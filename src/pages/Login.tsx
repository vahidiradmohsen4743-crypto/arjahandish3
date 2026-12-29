import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  LockKeyhole,
  Presentation,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { HeroArt } from '../components/Art';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS, ROLE_HOME, ROLE_LABELS } from '../data/seed';
import type { Role } from '../types';

const roleOptions: {
  role: Role;
  icon: typeof GraduationCap;
  hint: string;
}[] = [
  { role: 'student', icon: GraduationCap, hint: 'کارنامه، حضور و اطلاعیه‌ها' },
  { role: 'teacher', icon: Presentation, hint: 'ثبت نمره و حضور و غیاب' },
  { role: 'parent', icon: HeartHandshake, hint: 'پیگیری کارنامه و حضور فرزند' },
  { role: 'admin', icon: ShieldCheck, hint: 'مدیریت اطلاعیه‌ها و اطلاعات' },
];

function isRole(value: string | null): value is Role {
  return value === 'student' || value === 'teacher' || value === 'parent' || value === 'admin';
}

export function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login, quickLogin } = useAuth();

  const roleParam = searchParams.get('role');
  const initialRole: Role = isRole(roleParam) ? roleParam : 'student';
  const [role, setRole] = useState<Role>(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const demo = DEMO_USERS.find((item) => item.role === role)!;

  function chooseRole(nextRole: Role) {
    setRole(nextRole);
    setError('');
    setPassword('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('نام کاربری و رمز عبور را وارد کنید.');
      return;
    }
    const message = login(username, password, role);
    if (message) {
      setError(message);
      return;
    }
    navigate(ROLE_HOME[role], { replace: true });
  }

  function handleQuickLogin() {
    const loggedIn = quickLogin(role);
    if (loggedIn) navigate(ROLE_HOME[loggedIn.role], { replace: true });
  }

  return (
    <div className="login-page">
      <div className="login-main">
        <div className="login-top">
          <Link to="/" className="brand-link" aria-label="صفحه اصلی ارجح اندیش ۳">
            <Logo />
          </Link>
          <Link to="/" className="back-home">
            بازگشت به سایت
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="login-card">
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            سامانهٔ یکپارچهٔ مدرسه
          </div>
          <h1>ورود به سامانه</h1>
          <p className="login-intro">
            نقش خود را انتخاب کنید تا وارد فضای مخصوصتان شوید.
          </p>

          {user && (
            <div className="login-session" role="status">
              <span>
                شما با حساب <strong>{user.name}</strong> ({ROLE_LABELS[user.role]})
                وارد شده‌اید.
              </span>
              <Link to={ROLE_HOME[user.role]} className="text-link">
                رفتن به پنل
                <ArrowLeft size={15} />
              </Link>
            </div>
          )}

          <div className="role-tabs" role="tablist" aria-label="انتخاب نقش">
            {roleOptions.map((option) => {
              const Icon = option.icon;
              const active = option.role === role;
              return (
                <button
                  key={option.role}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`role-tab${active ? ' is-active' : ''}`}
                  onClick={() => chooseRole(option.role)}
                >
                  <span className="role-tab-icon">
                    <Icon size={21} />
                  </span>
                  <span className="role-tab-label">{ROLE_LABELS[option.role]}</span>
                </button>
              );
            })}
          </div>
          <p className="role-hint">
            <Sparkles size={15} />
            {roleOptions.find((option) => option.role === role)?.hint}
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field-label">نام کاربری</span>
              <span className="input-wrap">
                <UserRound size={18} aria-hidden="true" />
                <input
                  type="text"
                  dir="ltr"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={demo.username}
                  autoComplete="username"
                  spellCheck={false}
                />
              </span>
            </label>

            <label className="field">
              <span className="field-label">رمز عبور</span>
              <span className="input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--lg btn--block">
              ورود به پنل {ROLE_LABELS[role]}
              <ArrowLeft size={18} />
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-box-head">
              <span className="demo-badge">حساب نمایشی</span>
              <small>برای دیدن پنل، بدون تایپ کردن وارد شوید</small>
            </div>
            <div className="demo-account">
              <span className="demo-avatar">{demo.name.charAt(0)}</span>
              <span className="demo-identity">
                <strong>{demo.name}</strong>
                <small>{demo.title}</small>
                <span className="demo-creds" dir="ltr">
                  <code>{demo.username}</code>
                  <code>{demo.password}</code>
                </span>
              </span>
              <button type="button" className="btn btn--ink btn--sm" onClick={handleQuickLogin}>
                ورود سریع
                <ArrowLeft size={15} />
              </button>
            </div>
          </div>

          <p className="login-note">
            این نسخهٔ نمایشی است؛ اطلاعات فقط در مرورگر همین دستگاه ذخیره می‌شود
            و برای به‌کارگیری واقعی، سامانه به سرور و احراز هویت امن نیاز دارد.
          </p>
        </div>
      </div>

      <aside className="login-visual" aria-label="معرفی مدرسه">
        <div className="login-visual-pattern" aria-hidden="true" />
        <Link to="/" className="login-visual-brand" aria-label="صفحه اصلی ارجح اندیش ۳">
          <Logo tone="light" />
        </Link>

        <div className="login-visual-copy">
          <div className="eyebrow eyebrow--light">
            <span className="eyebrow-dot" />
            دبیرستان دخترانه ارجح اندیش ۳
          </div>
          <h2>
            آینده را
            <br />
            از همین‌جا طراحی کن.
          </h2>
          <p>
            یک فضای امن برای دیدن پیشرفت، ثبت نمره‌ها و همراهی روزانهٔ خانه و
            مدرسه.
          </p>
        </div>

        <HeroArt className="login-art" />

        <div className="login-visual-chip">
          <span className="login-chip-dot" />
          کارنامه و حضور و غیاب، همیشه به‌روز
        </div>
      </aside>
    </div>
  );
}
