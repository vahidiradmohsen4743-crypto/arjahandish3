import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SCHOOL } from '../data/seed';

const NAV_LINKS: Array<{ label: string; href?: string; to?: string }> = [
  { href: '#about', label: 'دربارهٔ مدرسه' },
  { href: '#paths', label: 'مسیرهای یادگیری' },
  { href: '#campus', label: 'زندگی در مدرسه' },
  { to: '/exams', label: 'نمونه سوالات' },
  { to: '/gallery', label: 'گالری تصاویر' },
  { to: '/blog', label: 'وبلاگ' },
  { href: '#guides', label: 'راهنمای سامانه' },
  { href: '#news', label: 'اطلاعیه‌ها' },
  { href: '#links', label: 'پیوندهای مفید' },
];

const QUICK_ROLES = [
  { to: '/login?role=student', label: 'دانش‌آموزان' },
  { to: '/login?role=teacher', label: 'دبیران' },
  { to: '/login?role=admin', label: 'مدیر سایت' },
];

const MEGA_COLUMNS: Array<{
  title: string;
  links: Array<{ label: string; href?: string; to?: string }>;
}> = [
  {
    title: 'مدرسه',
    links: [
      { label: 'معرفی و بیانیهٔ تربیتی', href: '#about' },
      { label: 'مسیرهای یادگیری', href: '#paths' },
      { label: 'امکانات و زندگی در مدرسه', href: '#campus' },
      { label: 'نمونه سوالات و آزمون‌ها', to: '/exams' },
      { label: 'نمونهٔ کارنامه', href: '#families' },
    ],
  },
  {
    title: 'سامانه',
    links: [
      { label: 'پنل دانش‌آموز', to: '/login?role=student' },
      { label: 'پنل دبیر', to: '/login?role=teacher' },
      { label: 'پنل مدیر سایت', to: '/login?role=admin' },
      { label: 'راهنمای استفاده', href: '#guides' },
    ],
  },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const anchor = (href: string) => (onHome ? href : `/${href}`);

  return (
    <header className="site-header-wrap">
      <div className="top-strip">
        <div className="container top-strip-inner">
          <nav className="top-strip-quick" aria-label="دسترسی سریع نقش‌ها">
            {QUICK_ROLES.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="top-strip-main">
            <span className="top-strip-pill">پذیرش</span>
            <span>ثبت‌نام پایه دهم، سال تحصیلی {SCHOOL.year} آغاز شد</span>
            <a href={anchor('#cta')} className="top-strip-link">
              درخواست بازدید
            </a>
          </div>

          <span className="top-strip-date">سال تحصیلی {SCHOOL.year}</span>
        </div>
      </div>

      <div className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" aria-label="صفحه اصلی ارجح اندیش ۳">
            <Logo />
          </Link>

          <nav className="desktop-nav" aria-label="ناوبری اصلی">
            <div className="nav-item nav-item--mega">
              <a href={anchor('#about')} className="nav-trigger" aria-haspopup="true">
                دربارهٔ مدرسه
                <ChevronDown size={15} aria-hidden="true" />
              </a>

              <div className="mega-menu" role="group" aria-label="دربارهٔ مدرسه">
                {MEGA_COLUMNS.map((column) => (
                  <div className="mega-col" key={column.title}>
                    <span className="mega-title">{column.title}</span>
                    {column.links.map((link) =>
                      link.to ? (
                        <Link key={link.label} to={link.to}>
                          {link.label}
                        </Link>
                      )                       : (
                        <a key={link.label} href={anchor(link.href ?? '#')}>
                          {link.label}
                        </a>
                      ),
                    )}
                  </div>
                ))}

                <div className="mega-cta">
                  <span className="mega-cta-kicker">میز خدمت</span>
                  <strong>درخواست بازدید حضوری</strong>
                  <span>برای آشنایی با فضای مدرسه، با ما هماهنگ کنید</span>
                  <a href={anchor('#cta')} className="btn btn--primary btn--sm">
                    درخواست بازدید
                    <ArrowLeft size={15} />
                  </a>
                </div>
              </div>
            </div>

            {NAV_LINKS.slice(1).map((link) =>
              link.to ? (
                <Link key={link.label} to={link.to}>
                  {link.label}
                </Link>
              ) : (
                <a key={link.label} href={anchor(link.href ?? '#')}>
                  {link.label}
                </a>
              ),
            )}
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
              {NAV_LINKS.map((link) =>
                link.to ? (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                ) : (
                  <a
                    key={link.label}
                    href={anchor(link.href ?? '#')}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </a>
                ),
              )}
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
