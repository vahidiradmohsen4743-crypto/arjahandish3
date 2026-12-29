import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Presentation,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { HeroArt } from '../components/Art';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME, ROLE_LABELS } from '../data/seed';
import type { Role } from '../types';

const roleOptions: {
  role: Role;
  icon: typeof GraduationCap;
  hint: string;
}[] = [
  { role: 'student', icon: GraduationCap, hint: 'کارنامه، حضور و اطلاعیه‌ها' },
  { role: 'teacher', icon: Presentation, hint: 'ثبت نمره و حضور و غیاب' },
  { role: 'admin', icon: ShieldCheck, hint: 'مدیریت اطلاعیه‌ها و اطلاعات' },
];

function isRole(value: string | null): value is Role {
  return value === 'student' || value === 'teacher' || value === 'admin';
}

export function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login, registerAdmin, registerTeacher } = useAuth();

  const roleParam = searchParams.get('role');
  const initialRole: Role = isRole(roleParam) ? roleParam : 'student';
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<Role>(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  function chooseRole(nextRole: Role) {
    setRole(nextRole);
    setError('');
    setPassword('');
  }

  function enterRegister(nextRole: Role = 'admin') {
    setMode('register');
    setRole(nextRole === 'student' ? 'teacher' : nextRole);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }

  function enterLogin() {
    setMode('login');
    setError('');
    setPassword('');
    setConfirmPassword('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('نام کاربری و رمز عبور را وارد کنید');
      return;
    }
    const message = await login(username, password, role);
    if (message) {
      setError(message);
      return;
    }
    navigate(ROLE_HOME[role], { replace: true });
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('رمز عبور باید حداقل ۶ نویسه باشد');
      return;
    }
    if (password !== confirmPassword) {
      setError('رمز عبور و تکرار آن یکسان نیستند');
      return;
    }
    if (role === 'teacher') {
      const cleanEmail = username.trim().toLowerCase();
      const message = await registerTeacher({
        email: cleanEmail,
        password,
      });
      if (message) {
        setError(message);
        return;
      }
      navigate('/teacher', { replace: true });
      return;
    }
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,24}$/.test(cleanUsername)) {
      setError(
        'نام کاربری باید ۳ تا ۲۴ نویسهٔ انگلیسی، عدد یا . _ - باشد',
      );
      return;
    }
    const message = await registerAdmin({ username: cleanUsername, password });
    if (message) {
      setError(message);
      return;
    }
    navigate('/admin', { replace: true });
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
            {mode === 'register'
              ? role === 'teacher'
                ? 'ساخت حساب دبیر'
                : 'ساخت حساب مدیر'
              : 'سامانهٔ یکپارچهٔ مدرسه'}
          </div>
          <h1>
            {mode === 'register'
              ? role === 'teacher'
                ? 'ثبت‌نام دبیر'
                : 'ثبت‌نام مدیر'
              : 'ورود به سامانه'}
          </h1>
          <p className="login-intro">
            {mode === 'register'
              ? role === 'teacher'
                ? 'با ایمیل و رمز عبور خود حساب دبیر بسازید و مستقیم وارد پنل شوید'
                : 'نام کاربری و رمز عبور خودتان را انتخاب کنید تا حساب مدیر ساخته شود و مستقیم وارد پنل شوید'
              : 'نقش خود را انتخاب کنید تا وارد فضای مخصوصتان شوید'}
          </p>

          {user && mode === 'login' && (
            <div className="login-session" role="status">
              <span>
                شما با حساب <strong>{user.name}</strong> ({ROLE_LABELS[user.role]})
                وارد شده‌اید
              </span>
              <Link to={ROLE_HOME[user.role]} className="text-link">
                رفتن به پنل
                <ArrowLeft size={15} />
              </Link>
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <>
              <div className="role-tabs" role="tablist" aria-label="انتخاب نقش">
                {(mode === 'register'
                  ? roleOptions.filter((item) => item.role !== 'student')
                  : roleOptions
                ).map((option) => {
                  const Icon = option.icon;
                  const active = option.role === role;
                  return (
                    <button
                      key={option.role}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`role-tab${active ? ' is-active' : ''}`}
                      onClick={() =>
                        mode === 'register'
                          ? setRole(option.role)
                          : chooseRole(option.role)
                      }
                    >
                      <span className="role-tab-icon">
                        <Icon size={21} />
                      </span>
                      <span className="role-tab-label">{ROLE_LABELS[option.role]}</span>
                    </button>
                  );
                })}
              </div>
              {mode === 'login' && (
                <p className="role-hint">
                  <Sparkles size={15} />
                  {roleOptions.find((option) => option.role === role)?.hint}
                </p>
              )}
            </>
          )}

          <form
            className="login-form"
            onSubmit={mode === 'register' ? handleRegister : handleSubmit}
            noValidate
          >
            <label className="field">
              <span className="field-label">
                {mode === 'register' && role === 'teacher' ? 'ایمیل' : 'نام کاربری'}
              </span>
              <span className="input-wrap">
                <UserRound size={18} aria-hidden="true" />
                <input
                  type={mode === 'register' && role === 'teacher' ? 'email' : 'text'}
                  dir="ltr"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={
                    mode === 'register' && role === 'teacher'
                      ? 'teacher@school.ir'
                      : mode === 'register'
                        ? 'مثلاً manager'
                        : 'نام کاربری'
                  }
                  autoComplete="username"
                  spellCheck={false}
                />
              </span>
            </label>

            <label className="field">
              <span className="field-label">
                {mode === 'register' ? 'رمز عبور (حداقل ۶ نویسه)' : 'رمز عبور'}
              </span>
              <span className="input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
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

            {mode === 'register' && (
              <label className="field">
                <span className="field-label">تکرار رمز عبور</span>
                <span className="input-wrap">
                  <LockKeyhole size={18} aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </span>
              </label>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--lg btn--block">
              {mode === 'register'
                ? role === 'teacher'
                  ? 'ثبت‌نام و ورود به پنل دبیر'
                  : 'ثبت‌نام و ورود به پنل مدیر'
                : `ورود به پنل ${ROLE_LABELS[role]}`}
              <ArrowLeft size={18} />
            </button>
          </form>

          {mode === 'login' ? (
            <p className="auth-alt">
              حساب ندارید؟
              <button type="button" className="text-link" onClick={() => enterRegister('teacher')}>
                ثبت‌نام دبیر
                <ArrowLeft size={15} />
              </button>
              {' · '}
              <button type="button" className="text-link" onClick={() => enterRegister('admin')}>
                ثبت‌نام مدیر
                <ArrowLeft size={15} />
              </button>
            </p>
          ) : (
            <p className="auth-alt">
              قبلاً حساب ساخته‌اید؟
              <button type="button" className="text-link" onClick={enterLogin}>
                ورود به سامانه
                <ArrowLeft size={15} />
              </button>
            </p>
          )}

          <p className="login-note">
            این نسخهٔ نمایشی است؛ اطلاعات فقط در مرورگر همین دستگاه ذخیره می‌شود
            و برای به‌کارگیری واقعی، سامانه به سرور و احراز هویت امن نیاز دارد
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
            از همین‌جا طراحی کن
          </h2>
          <p>
            یک فضای امن برای دیدن پیشرفت، ثبت نمره‌ها و همراهی روزانهٔ خانه و
            مدرسه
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
