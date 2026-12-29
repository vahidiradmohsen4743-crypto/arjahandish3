import { Link, useLocation } from 'react-router-dom';
import { ArrowUp, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Logo';
import { SCHOOL } from '../data/seed';

const quickLinks: Array<{ label: string; href?: string; to?: string }> = [
  { href: '#about', label: 'دربارهٔ مدرسه' },
  { href: '#paths', label: 'مسیرهای یادگیری' },
  { href: '#campus', label: 'زندگی در مدرسه' },
  { to: '/exams', label: 'نمونه سوالات و آزمون‌ها' },
  { href: '#guides', label: 'راهنمای سامانه' },
  { href: '#news', label: 'اطلاعیه‌ها' },
  { href: '#links', label: 'پیوندهای مفید' },
];

const portalLinks = [
  { to: '/login?role=student', label: 'ورود دانش‌آموز' },
  { to: '/login?role=teacher', label: 'ورود دبیر' },
  { to: '/login?role=admin', label: 'مدیریت سایت' },
];

export function SiteFooter() {
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const anchor = (href: string) => (onHome ? href : `/${href}`);

  return (
    <footer className="site-footer" id="contact">
      <div className="container footer-top">
        <div className="footer-about">
          <Logo tone="light" />
          <p>
            جایی برای اندیشیدن، آزمودن و رشد؛ دبیرستان دخترانه ارجح اندیش ۳ با
            همراهی خانواده‌ها مسیر یادگیری هر دانش‌آموز را شخصی می‌کند
          </p>
        </div>

        <div className="footer-col">
          <h3>دسترسی سریع</h3>
          {quickLinks.map((link) =>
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
        </div>

        <div className="footer-col">
          <h3>سامانهٔ مدرسه</h3>
          {portalLinks.map((link) => (
            <Link key={link.to} to={link.to}>
              {link.label}
            </Link>
          ))}
        </div>

        <div className="footer-col footer-contact">
          <h3>ارتباط با ما</h3>
          <p>
            <MapPin size={17} />
            <span>{SCHOOL.address}</span>
          </p>
          <p>
            <Phone size={17} />
            <span dir="ltr">{SCHOOL.phone}</span>
          </p>
          <p>
            <Mail size={17} />
            <a href={`mailto:${SCHOOL.email}`} dir="ltr">
              {SCHOOL.email}
            </a>
          </p>
          <p>
            <Clock size={17} />
            <span>شنبه تا چهارشنبه، ۷:۳۰ تا ۱۴:۳۰</span>
          </p>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>
          © {SCHOOL.year} {SCHOOL.fullName}
        </span>
        <span className="footer-domain" dir="ltr">
          {SCHOOL.domain}
        </span>
        <a href={anchor('#top')} className="back-top" aria-label="بازگشت به بالای صفحه">
          <ArrowUp size={17} />
          بالا
        </a>
      </div>

      <div className="footer-watermark" aria-hidden="true">
        ارجح اندیش ۳
      </div>
    </footer>
  );
}
