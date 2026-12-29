import { Link, useLocation } from 'react-router-dom';
import { ArrowUp, AtSign, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Logo';
import { DEFAULT_SITE_SETTINGS, SCHOOL } from '../data/seed';
import { useData } from '../context/DataContext';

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
  const { data } = useData();
  const settings = data?.siteSettings ?? DEFAULT_SITE_SETTINGS;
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
            <span>{settings.address}</span>
          </p>
          <p>
            <Phone size={17} />
            <span dir="ltr">{settings.phone}</span>
          </p>
          {settings.managerPhone && (
            <p>
              <Phone size={17} />
              <span>
                مدیریت <span dir="ltr">{settings.managerPhone}</span>
              </span>
            </p>
          )}
          <p>
            <Mail size={17} />
            <a href={`mailto:${settings.email}`} dir="ltr">
              {settings.email}
            </a>
          </p>
          <p>
            <Clock size={17} />
            <span>{settings.workingHours}</span>
          </p>
          {settings.instagram && (
            <p>
              <AtSign size={17} />
              <a
                href={`https://instagram.com/${settings.instagram.replace(/^@/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
              >
                @{settings.instagram.replace(/^@/, '')}
              </a>
            </p>
          )}
          {settings.locationUrl && (
            <p>
              <MapPin size={17} />
              <a
                href={settings.locationUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                مشاهدهٔ لوکیشن
              </a>
            </p>
          )}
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
