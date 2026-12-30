import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  ExternalLink,
  FileText,
  Info,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../data/seed';
import { useData } from '../../context/DataContext';
import { DashboardLayout, type DashTab } from '../../components/dashboard/DashboardLayout';
import {
  AnnouncementList,
  AttendancePanel,
  GradeTable,
  Notice,
  OverviewPanel,
  Panel,
} from '../../components/dashboard/ui';
import { faNumber, faPercent, faScore } from '../../lib/format';
import { ExamLibrary } from '../../components/ExamLibrary';
import { PasswordPanel } from '../../components/dashboard/PasswordPanel';
import { attendanceStats, overallAverage, scoreMeta } from '../../lib/metrics';

const baseTabs: DashTab[] = [
  { id: 'overview', label: 'نمای کلی', icon: LayoutDashboard },
  { id: 'grades', label: 'کارنامه', icon: BookOpen },
  { id: 'attendance', label: 'حضور و غیاب', icon: CalendarCheck },
  { id: 'exams', label: 'نمونه سوالات', icon: FileText },
  { id: 'news', label: 'اطلاعیه‌ها', icon: Megaphone },
  { id: 'password', label: 'تغییر رمز عبور', icon: KeyRound },
];

export function LearningPortal({ role }: { role: 'student' | 'parent' }) {
  const { user, logout } = useAuth();
  const { data, exams } = useData();
  const [tab, setTab] = useState('overview');
  const [childId, setChildId] = useState('');
  if (!user) return null;

  const children =
    role === 'parent'
      ? data.students.filter((student) => student.guardianId === user.profileId)
      : [];
  const student =
    role === 'student'
      ? data.students.find((item) => item.id === user.profileId)
      : children.find((item) => item.id === childId) ?? children[0];

  if (!student) {
    return (
      <div className="dash-shell">
        <header className="dash-topbar">
          <div className="dash-topbar-title">
            <span className="dash-role-chip">{ROLE_LABELS[user.role]}</span>
            <h1>پنل اختصاصی</h1>
          </div>
          <div className="dash-topbar-meta">
            <Link to="/" className="dash-site-link">
              <ExternalLink size={17} />
              مشاهدهٔ وب‌سایت مدرسه
            </Link>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { logout(); window.location.assign('/'); }}>
              خروج از حساب
            </button>
          </div>
        </header>
        <main className="dash-content">
          <div className="empty-state">
            <UsersRound size={32} />
            <strong>دانش‌آموزی به این حساب متصل نیست</strong>
            <p>برای مشاهدهٔ کارنامه، حساب اولیا باید به دانش‌آموز متصل باشد</p>
          </div>
        </main>
      </div>
    );
  }

  const schoolClass = data.classes.find((item) => item.id === student.classId);
  const average = overallAverage(data, student.id);
  const avgMeta = scoreMeta(average);
  const attendance = attendanceStats(
    data.attendance.filter((record) => record.studentId === student.id),
  );

  const tabs: DashTab[] =
    role === 'parent'
      ? baseTabs.map((item) =>
          item.id === 'grades' ? { ...item, label: 'کارنامهٔ فرزند' } : item,
        )
      : baseTabs;

  const active = tabs.some((item) => item.id === tab) ? tab : 'overview';

  return (
    <DashboardLayout tabs={tabs} active={active} onTab={setTab}>
      {role === 'parent' && (
        <div className="child-bar">
          <div className="child-bar-title">
            <span className="avatar avatar--sm">{student.name.charAt(0)}</span>
            <span>
              <small>دانش‌آموز انتخاب‌شده</small>
              <strong>
                {student.name} · {schoolClass?.name}
              </strong>
            </span>
          </div>
          {children.length > 1 && (
            <label className="child-switch">
              <span>تغییر فرزند</span>
              <select
                value={student.id}
                onChange={(event) => setChildId(event.target.value)}
              >
                {children.map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {active === 'overview' && (
        <OverviewPanel
          role={role}
          studentId={student.id}
          viewerName={user.name}
          onNavigate={setTab}
        />
      )}

      {active === 'grades' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                {role === 'parent' ? 'پیگیری تحصیلی' : 'مسیر یادگیری'}
              </span>
              <h2>
                {role === 'parent'
                  ? `کارنامهٔ ${student.name}`
                  : 'کارنامه و نمره‌های من'}
              </h2>
              <p>
                نمره‌ها از ۲۰ محاسبه می‌شوند هر نمره‌ای که دبیر ثبت کند، همان
                لحظه در این جدول به‌روز می‌شود
              </p>
            </div>
            <div className="page-head-chips">
              <span className="soft-chip">{schoolClass?.name}</span>
              <span className="soft-chip">
                میانگین کل: {faScore(average)}
              </span>
              <span className={`badge badge--${avgMeta.tone}`}>{avgMeta.label}</span>
            </div>
          </div>

          <Panel
            title="جدول نمرات"
            subtitle="نیمسال اول و دوم، به تفکیک درس"
            action={<span className="soft-chip">سال تحصیلی ۱۴۰۵–۱۴۰۶</span>}
          >
            <GradeTable studentId={student.id} />
          </Panel>

          <Notice tone="info">
            {role === 'parent'
              ? 'اگر دربارهٔ نمره‌ای پرسشی دارید، می‌توانید با دبیر درس یا دفتر آموزش مدرسه تماس بگیرید'
              : 'برای بهتر شدن نتیجه، فقط به نمره فکر نکن؛ از دبیرت بپرس کدام بخش را می‌توانی قوی‌تر کنی'}
          </Notice>
        </div>
      )}

      {active === 'attendance' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                گزارش روزانه
              </span>
              <h2>
                {role === 'parent'
                  ? `حضور و غیاب ${student.name.split(' ')[0]}`
                  : 'حضور و غیاب من'}
              </h2>
              <p>
                حضور، تأخیر و غیبت‌های ثبت‌شده توسط دبیر در این بخش نمایش داده
                می‌شود درصد حضور بر اساس روزهای حاضر و با تأخیر محاسبه می‌شود
              </p>
            </div>
            <div className="page-head-chips">
              <span className="soft-chip">{schoolClass?.name}</span>
              <span className="soft-chip">درصد حضور: {faPercent(attendance.rate)}</span>
              <span className="soft-chip">
                غیبت: {faScore(attendance.absent)} روز
              </span>
            </div>
          </div>

          <Panel
            title="گزارش حضور و غیاب"
            subtitle="فهرست روزهای اخیر مدرسه"
            action={<span className="soft-chip">به‌روزرسانی خودکار</span>}
          >
            <AttendancePanel studentId={student.id} />
          </Panel>

          <Notice tone="info">
            <Info size={16} /> غیبت «موجه» با هماهنگی خانواده ثبت شده و در درصد
            حضور به‌عنوان غیبت غیرموجه محاسبه نمی‌شود
          </Notice>
        </div>
      )}

      {active === 'exams' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                بانک نمونه سوال و آزمون
              </span>
              <h2>نمونه سوالات و آزمون‌ها</h2>
              <p>
                نمونه سوال‌ها و آزمون‌هایی که دبیران مدرسه منتشر کرده‌اند را ببین
                و فایل هر درس را دانلود کن
              </p>
            </div>
            <div className="page-head-chips">
              <span className="soft-chip">
                {faNumber(exams.length, 'integer')} فایل
              </span>
            </div>
          </div>
          <Panel
            title="فایل‌های آمادهٔ دانلود"
            subtitle="بر اساس درس، پایه و نوع فیلتر کن"
          >
            <ExamLibrary />
          </Panel>
        </div>
      )}

      {active === 'news' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                از مدرسه
              </span>
              <h2>اطلاعیه‌ها و برنامه‌ها</h2>
              <p>
                تازه‌ترین خبرها، برنامهٔ امتحانات و رویدادهای مدرسه به‌ترتیب
                اهمیت و تاریخ نمایش داده می‌شوند
              </p>
            </div>
            <div className="page-head-chips">
              <span className="soft-chip">
                {faScore(data.announcements.length)} اطلاعیه
              </span>
            </div>
          </div>
          <Panel title="همهٔ اطلاعیه‌ها" subtitle="سنجاق‌شده‌ها در بالای فهرست قرار دارند">
            <AnnouncementList />
          </Panel>
        </div>
      )}

      {active === 'password' && <PasswordPanel />}
    </DashboardLayout>
  );
}
