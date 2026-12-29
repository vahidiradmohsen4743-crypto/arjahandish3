import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SCHOOL } from '../data/seed';

const NAV_LINKS = [
  { href: '#about', label: 'درباره مدرسه' },
  { href: '#paths', label: 'مسیرهای یادگیری' },
  { href: '#campus', label: 'زندگی در مدرسه' },
  { href: '#families', label: 'همراهی خانواده' },
  { href: '#news', label: 'اطلاعیه‌ها' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header-wrap">
      <div className="top-strip">
        <div className="container top-strip-inner">
          <span className="top-strip-pill">پذیرش</span>
          <span>
            ثبت‌نام پایه دهم، سال تحصیلی {SCHOOL.year} آغاز شد.
          </span>
          <a href="#cta" className="top-strip-link">
            درخواست بازدید
          </a>
        </div>
      </div>

      <div className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" aria-label="صفحه اصلی ارجح اندیش ۳">
            <Logo />
          </Link>

          <nav className="desktop-nav" aria-label="ناوبری اصلی">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <LanguageSwitcher />
            <Link to="/login" className="btn btn--primary btn--sm header-login">
              ورود به سامانه
              <ArrowLeft size={16} />
            </Link>
            <button
              type="button"
              className="icon-btn menu-btn"
              aria-label={open ? 'بستن منو' : 'باز کردن منو'}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="mobile-nav">
            <nav className="container" aria-label="ناوبری موبایل">
              {NAV_LINKS.map((link) => (
                <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
                  {link.label}
                </a>
              ))}
              <Link to="/login" className="btn btn--primary" onClick={() => setOpen(false)}>
                ورود به سامانه
                <ArrowLeft size={16} />
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
