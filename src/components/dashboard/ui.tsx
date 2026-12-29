import { useState, type ComponentType, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  CalendarX2,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import {
  ATTENDANCE_LABELS,
  TERM_LABELS,
  faDate,
  faPercent,
  faScore,
  faWeekday,
} from '../../lib/format';
import {
  attendanceStats,
  attendanceTone,
  gradeRows,
  overallAverage,
  scoreMeta,
  studentAttendance,
  termAverage,
  type Tone,
} from '../../lib/metrics';
import type { AttendanceStatus } from '../../types';

/* ---------------------------------- Shared --------------------------------- */

export type BadgeTone =
  | Tone
  | 'coral'
  | 'gold'
  | 'mint'
  | 'teal';

export function Badge({
  tone = 'muted',
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'teal',
}: {
  icon: ComponentType<{ size?: number | string }>;
  label: string;
  value: string;
  hint?: string;
  tone?: 'teal' | 'coral' | 'gold' | 'mint' | 'plum' | 'ink';
}) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <span className="stat-icon">
        <Icon size={22} />
      </span>
      <div className="stat-body">
        <small>{label}</small>
        <strong>{value}</strong>
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`.trim()}>
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action && <div className="panel-action">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'warning';
  children: ReactNode;
}) {
  const Icon =
    tone === 'success' ? CheckCircle2 : tone === 'warning' ? AlertCircle : Info;
  return (
    <div className={`notice notice--${tone}`} role={tone === 'warning' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}

/* -------------------------------- Grade table ------------------------------- */

export function GradeTable({ studentId }: { studentId: string }) {
  const { data } = useData();
  const rows = gradeRows(data, studentId);
  const hasAny = rows.some((row) => row.term1 || row.term2);
  const term1Avg = termAverage(data, studentId, 'term1');
  const term2Avg = termAverage(data, studentId, 'term2');
  const totalAvg = overallAverage(data, studentId);
  const totalMeta = scoreMeta(totalAvg);

  if (!hasAny) {
    return (
      <div className="empty-state">
        <BookOpen size={30} />
        <strong>هنوز نمره‌ای ثبت نشده است</strong>
        <p>نمره‌های ثبت‌شده توسط دبیران در این بخش نمایش داده می‌شود.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table grade-table">
        <thead>
          <tr>
            <th>درس</th>
            <th>نیمسال اول</th>
            <th>نیمسال دوم</th>
            <th>وضعیت</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const meta = scoreMeta(row.latest?.score);
            return (
              <tr key={row.subject.id}>
                <td>
                  <span className="subject-cell">
                    <i
                      className="subject-dot"
                      style={{ background: row.subject.color }}
                    />
                    <span>
                      <strong>{row.subject.name}</strong>
                      {row.latest?.note && <small>{row.latest.note}</small>}
                    </span>
                  </span>
                </td>
                <td>
                  {row.term1 ? (
                    <span className={`score score--${scoreMeta(row.term1.score).tone}`}>
                      {faScore(row.term1.score)}
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  {row.term2 ? (
                    <span className={`score score--${scoreMeta(row.term2.score).tone}`}>
                      {faScore(row.term2.score)}
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>معدل</td>
            <td>{faScore(term1Avg)}</td>
            <td>{faScore(term2Avg)}</td>
            <td>
              <span className="grade-total">
                <strong>{faScore(totalAvg)}</strong>
                <Badge tone={totalMeta.tone}>{totalMeta.label}</Badge>
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/* ------------------------------ Attendance panel ---------------------------- */

const filterOptions: { value: 'all' | AttendanceStatus; label: string }[] = [
  { value: 'all', label: 'همه' },
  { value: 'absent', label: 'غایب' },
  { value: 'late', label: 'تأخیر' },
  { value: 'excused', label: 'موجه' },
];

export function AttendancePanel({ studentId }: { studentId: string }) {
  const { data } = useData();
  const records = studentAttendance(data, studentId);
  const stats = attendanceStats(records);
  const [filter, setFilter] = useState<'all' | AttendanceStatus>('all');
  const visible =
    filter === 'all' ? records : records.filter((record) => record.status === filter);

  return (
    <div className="attendance-panel">
      <div className="attendance-summary">
        <div className="attendance-rate-card">
          <div className="attendance-rate-head">
            <span>
              <small>درصد حضور</small>
              <strong>{faPercent(stats.rate)}</strong>
            </span>
            <span className="attendance-rate-note">
              {stats.total > 0
                ? `${stats.present + stats.late} روز حضور از ${stats.total} روز`
                : 'بدون سابقه'}
            </span>
          </div>
          <div className="progress">
            <span style={{ width: `${stats.rate ?? 0}%` }} />
          </div>
        </div>

        <div className="attendance-mini attendance-mini--present">
          <CheckCircle2 size={20} />
          <span>
            <small>حاضر</small>
            <strong>{faScore(stats.present)} روز</strong>
          </span>
        </div>
        <div className="attendance-mini attendance-mini--absent">
          <CalendarX2 size={20} />
          <span>
            <small>غایب</small>
            <strong>{faScore(stats.absent)} روز</strong>
          </span>
        </div>
        <div className="attendance-mini attendance-mini--late">
          <Clock size={20} />
          <span>
            <small>تأخیر</small>
            <strong>{faScore(stats.late)} روز</strong>
          </span>
        </div>
        <div className="attendance-mini attendance-mini--excused">
          <ShieldCheck size={20} />
          <span>
            <small>موجه</small>
            <strong>{faScore(stats.excused)} روز</strong>
          </span>
        </div>
      </div>

      <div className="filter-row" role="group" aria-label="فیلتر وضعیت حضور">
        {filterOptions.map((option) => {
          const count =
            option.value === 'all'
              ? records.length
              : records.filter((record) => record.status === option.value).length;
          return (
            <button
              key={option.value}
              type="button"
              className={`filter-pill${filter === option.value ? ' is-active' : ''}`}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
              <span>{faScore(count)}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          <CalendarCheck size={30} />
          <strong>موردی در این دسته نیست</strong>
          <p>برای دیدن همهٔ روزها، فیلتر «همه» را انتخاب کنید.</p>
        </div>
      ) : (
        <div className="table-wrap attendance-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>روز</th>
                <th>وضعیت</th>
                <th>توضیح</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((record) => (
                <tr key={record.id}>
                  <td>{faDate(record.date)}</td>
                  <td className="muted">{faWeekday(record.date)}</td>
                  <td>
                    <Badge tone={attendanceTone(record.status)}>
                      {ATTENDANCE_LABELS[record.status]}
                    </Badge>
                  </td>
                  <td className="muted">{record.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Announcements ------------------------------ */

export function AnnouncementList({
  limit,
  compact = false,
}: {
  limit?: number;
  compact?: boolean;
}) {
  const { data } = useData();
  const sorted = [...data.announcements].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date),
  );
  const items = limit ? sorted.slice(0, limit) : sorted;

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <Info size={30} />
        <strong>اطلاعیه‌ای منتشر نشده است</strong>
        <p>اطلاعیه‌های جدید مدرسه در این بخش نمایش داده می‌شود.</p>
      </div>
    );
  }

  return (
    <div className={`announcement-list${compact ? ' announcement-list--compact' : ''}`}>
      {items.map((item) => (
        <article className="announcement" key={item.id}>
          <div className="announcement-meta">
            <span className="announcement-category">{item.category}</span>
            <span>{faDate(item.date)}</span>
            {item.pinned && <span className="announcement-pin">سنجاق‌شده</span>}
          </div>
          <h3>{item.title}</h3>
          <p>{item.body}</p>
        </article>
      ))}
    </div>
  );
}

/* --------------------------------- Overview -------------------------------- */

export function OverviewPanel({
  role,
  studentId,
  viewerName,
  onNavigate,
}: {
  role: 'student' | 'parent';
  studentId: string;
  viewerName: string;
  onNavigate: (tab: string) => void;
}) {
  const { data } = useData();
  const student = data.students.find((item) => item.id === studentId);
  if (!student) {
    return (
      <div className="empty-state">
        <Info size={30} />
        <strong>دانش‌آموز پیدا نشد</strong>
      </div>
    );
  }

  const schoolClass = data.classes.find((item) => item.id === student.classId);
  const average = overallAverage(data, studentId);
  const averageMeta = scoreMeta(average);
  const rows = gradeRows(data, studentId);
  const attendance = studentAttendanceStatsSafe(data, studentId);
  const totalGrades = data.grades.filter((grade) => grade.studentId === studentId).length;
  const firstName = student.name.split(' ')[0];
  const viewerFirstName = viewerName.split(' ')[0];

  const recentGrades = rows
    .filter((row) => row.latest)
    .sort((a, b) => (b.latest?.updatedAt ?? '').localeCompare(a.latest?.updatedAt ?? ''))
    .slice(0, 4);

  const heading =
    role === 'student' ? `سلام، ${firstName}!` : `سلام، ${viewerFirstName} عزیز`;
  const intro =
    role === 'student'
      ? 'امروز یک قدم دیگر به آینده‌ای که طراحی می‌کنی نزدیک‌تر شدی. خلاصهٔ مسیرت را اینجا ببین.'
      : `گزارش تحصیلی ${student.name} را یک‌جا ببینید و از پیشرفت او باخبر باشید.`;

  return (
    <div className="overview">
      <section className="welcome-banner">
        <div className="welcome-pattern" aria-hidden="true" />
        <div className="welcome-copy">
          <span className="welcome-tag">
            {schoolClass?.name} · سال تحصیلی ۱۴۰۵–۱۴۰۶
          </span>
          <h2>{heading}</h2>
          <p>{intro}</p>
          <div className="welcome-actions">
            <button
              type="button"
              className="btn btn--coral"
              onClick={() => onNavigate('grades')}
            >
              {role === 'student' ? 'دیدن کارنامه' : 'کارنامهٔ فرزند'}
              <ArrowLeft size={17} />
            </button>
            <button
              type="button"
              className="btn btn--ghost-light"
              onClick={() => onNavigate('attendance')}
            >
              حضور و غیاب
            </button>
          </div>
        </div>
        <div className="welcome-mark" aria-hidden="true">
          <svg viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="86" fill="none" stroke="#f7f2e8" strokeOpacity="0.25" strokeWidth="1.5" />
            <circle cx="90" cy="90" r="66" fill="none" stroke="#e0a83f" strokeWidth="2" strokeDasharray="4 8" />
            <circle cx="90" cy="90" r="48" fill="#ef6a4b" />
            <path
              d="M74 62 c16 -10 38 -7 42 9 c3 13 -9 20 -20 18 13 1 25 11 21 23 c-6 18 -34 20 -50 8"
              fill="none"
              stroke="#f7f2e8"
              strokeWidth="9"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      <div className="stats-grid">
        <StatCard
          icon={TrendingUp}
          label="معدل کل"
          value={faScore(average)}
          hint={`از ۲۰ · ${averageMeta.label}`}
          tone="teal"
        />
        <StatCard
          icon={BookOpen}
          label="نمره‌های ثبت‌شده"
          value={faScore(totalGrades)}
          hint="در همهٔ درس‌ها"
          tone="gold"
        />
        <StatCard
          icon={CalendarCheck}
          label="درصد حضور"
          value={faPercent(attendance.rate)}
          hint={`${faScore(attendance.present + attendance.late)} روز حضور`}
          tone="mint"
        />
        <StatCard
          icon={CalendarX2}
          label="غیبت‌ها"
          value={faScore(attendance.absent)}
          hint={`${faScore(attendance.excused)} روز موجه`}
          tone="coral"
        />
      </div>

      <div className="overview-grid">
        <Panel
          title="آخرین نمره‌ها"
          subtitle="تازه‌ترین نمره‌های ثبت‌شده توسط دبیران"
          action={
            <button
              type="button"
              className="text-link"
              onClick={() => onNavigate('grades')}
            >
              همهٔ نمره‌ها
              <ArrowLeft size={15} />
            </button>
          }
        >
          {recentGrades.length === 0 ? (
            <div className="empty-state">
              <BookOpen size={28} />
              <strong>هنوز نمره‌ای ثبت نشده است</strong>
            </div>
          ) : (
            <ul className="recent-grades">
              {recentGrades.map((row) => {
                const grade = row.latest!;
                const meta = scoreMeta(grade.score);
                return (
                  <li key={row.subject.id}>
                    <span
                      className="subject-dot"
                      style={{ background: row.subject.color }}
                    />
                    <span className="recent-grade-name">
                      <strong>{row.subject.name}</strong>
                      <small>{TERM_LABELS[grade.term]}</small>
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <span className={`score score--${meta.tone}`}>
                      {faScore(grade.score)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <div className="overview-side">
          <Panel
            title="حضور و غیاب"
            subtitle="خلاصهٔ روزهای مدرسه"
            action={
              <button
                type="button"
                className="text-link"
                onClick={() => onNavigate('attendance')}
              >
                جزئیات
                <ArrowLeft size={15} />
              </button>
            }
          >
            <div className="attendance-snapshot">
              <div
                className="rate-ring"
                style={{
                  background: `conic-gradient(var(--teal-2) ${attendance.rate ?? 0}%, #e8dfd0 0)`,
                }}
              >
                <span>
                  <strong>{faPercent(attendance.rate)}</strong>
                  <small>حضور</small>
                </span>
              </div>
              <ul className="attendance-legend">
                <li>
                  <i style={{ background: '#2f8b84' }} />
                  حاضر
                  <strong>{faScore(attendance.present)}</strong>
                </li>
                <li>
                  <i style={{ background: '#e2603f' }} />
                  غایب
                  <strong>{faScore(attendance.absent)}</strong>
                </li>
                <li>
                  <i style={{ background: '#e0a83f' }} />
                  تأخیر
                  <strong>{faScore(attendance.late)}</strong>
                </li>
                <li>
                  <i style={{ background: '#6f8fb0' }} />
                  موجه
                  <strong>{faScore(attendance.excused)}</strong>
                </li>
              </ul>
            </div>
          </Panel>

          <Panel title="اطلاعیه‌های تازه" subtitle="از مدرسه"
            action={
              <button
                type="button"
                className="text-link"
                onClick={() => onNavigate('news')}
              >
                همه
                <ArrowLeft size={15} />
              </button>
            }
          >
            <AnnouncementList limit={2} compact />
          </Panel>
        </div>
      </div>
    </div>
  );
}

function studentAttendanceStatsSafe(
  data: ReturnType<typeof useData>['data'],
  studentId: string,
) {
  return attendanceStats(studentAttendance(data, studentId));
}
