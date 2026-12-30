import { useEffect } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, LogOut } from 'lucide-react';
import { Logo } from '../Logo';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { ROLE_LABELS } from '../../data/seed';
import { faDate, faWeekday } from '../../lib/format';

export interface DashTab {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
}

interface DashboardLayoutProps {
  tabs: DashTab[];
  active: string;
  onTab: (id: string) => void;
  children: ReactNode;
}

export function DashboardLayout({
  tabs,
  active,
  onTab,
  children,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const { data } = useData();
  if (!user) return null;

  const activeTab = tabs.find((tab) => tab.id === active) ?? tabs[0];

  useEffect(() => {
    const mobileActive = document.querySelector('.dash-mobile-tab.is-active');
    mobileActive?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    const sidebarActive = document.querySelector('.dash-nav-item.is-active');
    sidebarActive?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [active]);
  const today = new Date();
  const ownPhoto =
    user.role === 'student'
      ? data.students.find((student) => student.id === user.profileId)?.photo
      : user.role === 'teacher'
        ? data.teachers.find((teacher) => teacher.id === user.profileId)?.photo
        : undefined;

  function handleLogout() {
    logout();
    window.location.assign('/');
  }

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <Link to="/" className="dash-brand" aria-label="صفحه اصلی ارجح اندیش ۳">
          <Logo tone="light" />
        </Link>

        <div className="dash-role-card">
          <span className="dash-role-icon">
            <activeTab.icon size={22} />
          </span>
          <div>
            <small>پنل اختصاصی</small>
            <strong>{ROLE_LABELS[user.role]}</strong>
          </div>
        </div>

        <nav className="dash-nav" aria-label="منوی پنل">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`dash-nav-item${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onTab(tab.id)}
              >
                <Icon size={20} />
                <span>{tab.label}</span>
                <i aria-hidden="true" />
              </button>
            );
          })}
        </nav>

        <div className="dash-sidebar-bottom">
          <Link to="/" className="dash-site-link">
            <ExternalLink size={17} />
            مشاهدهٔ وب‌سایت مدرسه
          </Link>
          <div className="dash-user">
            <span className={`avatar${ownPhoto ? ' avatar--photo' : ''}`}>
              {ownPhoto ? (
                <img src={ownPhoto} alt={user.name} />
              ) : (
                user.name.charAt(0)
              )}
            </span>
            <div>
              <strong>{user.name}</strong>
              <small>{user.title}</small>
            </div>
          </div>
          <button type="button" className="dash-logout" onClick={handleLogout}>
            <LogOut size={18} />
            خروج از حساب
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-title">
            <span className="dash-role-chip">{ROLE_LABELS[user.role]}</span>
            <h1>{activeTab.label}</h1>
          </div>
          <div className="dash-topbar-meta">
            <span className="dash-today">
              {faWeekday(today)}، {faDate(today)}
            </span>
            <span className="dash-topbar-user">
              <span
                className={`avatar avatar--sm${ownPhoto ? ' avatar--photo' : ''}`}
              >
                {ownPhoto ? (
                  <img src={ownPhoto} alt={user.name} />
                ) : (
                  user.name.charAt(0)
                )}
              </span>
              <span>{user.name}</span>
            </span>
            <button
              type="button"
              className="icon-btn dash-mobile-logout"
              aria-label="خروج از حساب"
              onClick={handleLogout}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="dash-mobile-tabs" role="tablist" aria-label="بخش‌های پنل">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`dash-mobile-tab${isActive ? ' is-active' : ''}`}
                onClick={() => onTab(tab.id)}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <main className="dash-content">{children}</main>
      </div>
    </div>
  );
}
