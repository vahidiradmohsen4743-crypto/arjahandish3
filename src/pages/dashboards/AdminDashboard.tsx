import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  FileText,
  Film,
  ImagePlus,
  Images,
  KeyRound,
  LayoutDashboard,
  LogIn,
  MapPin,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Presentation,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  UsersRound,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { DEFAULT_SITE_SETTINGS, ROLE_LABELS, SCHOOL } from '../../data/seed';
import {
  fetchAccountDirectory,
  setAccountPassword,
  type AccountDirectoryEntry,
} from '../../lib/library';
import {
  faDate,
  faNumber,
  faPercent,
  faScore,
  faTime,
  toIsoDate,
} from '../../lib/format';
import { makeAvatarPhoto } from '../../lib/photo';
import {
  attendanceStats,
  classAverage,
  overallAverage,
  schoolAttendanceRate,
  schoolAverage,
  scoreMeta,
} from '../../lib/metrics';
import { DashboardLayout, type DashTab } from '../../components/dashboard/DashboardLayout';
import { PasswordPanel } from '../../components/dashboard/PasswordPanel';
import {
  AnnouncementList,
  Badge,
  Notice,
  Panel,
  StatCard,
} from '../../components/dashboard/ui';
import type { MediaItem, Role } from '../../types';
import { AttendanceManager } from './teacher/AttendanceManager';
import { ExamManager } from './teacher/ExamManager';
import { GradesManager } from './teacher/GradesManager';

const tabs: DashTab[] = [
  { id: 'overview', label: 'نمای کلی', icon: LayoutDashboard },
  { id: 'grades', label: 'ثبت نمرات', icon: ClipboardList },
  { id: 'attendance', label: 'حضور و غیاب', icon: CalendarCheck },
  { id: 'teachers', label: 'دبیران', icon: Presentation },
  { id: 'students', label: 'دانش‌آموزان', icon: UsersRound },
  { id: 'announcements', label: 'مدیریت اطلاعیه‌ها', icon: Megaphone },
  { id: 'exams', label: 'نمونه سوالات', icon: FileText },
  { id: 'media', label: 'عکس و کلیپ', icon: Images },
  { id: 'logins', label: 'گزارش ورودها', icon: LogIn },
  { id: 'site', label: 'تنظیمات سایت', icon: MapPin },
  { id: 'accounts', label: 'حساب‌ها و تنظیمات', icon: Settings },
  { id: 'password', label: 'رمز عبور من', icon: KeyRound },
];

const categories = [
  'آموزشی',
  'خانواده',
  'باشگاه‌ها',
  'دستاوردها',
  'پژوهش',
  'سلامت',
  'عمومی',
];

const roleTone: Record<Role, 'coral' | 'gold' | 'mint' | 'teal'> = {
  student: 'coral',
  teacher: 'gold',
  parent: 'mint',
  admin: 'teal',
};

export function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  if (!user) return null;

  return (
    <DashboardLayout tabs={tabs} active={tab} onTab={setTab}>
      {tab === 'overview' && (
        <AdminOverview adminName={user.name} onNavigate={setTab} />
      )}
      {tab === 'grades' && <GradesManager admin />}
      {tab === 'attendance' && <AttendanceManager admin />}
      {tab === 'teachers' && <TeachersManager />}
      {tab === 'announcements' && <AnnouncementsManager />}
      {tab === 'exams' && <ExamManager admin />}
      {tab === 'media' && <MediaManager />}
      {tab === 'logins' && <LoginLogPanel />}
      {tab === 'students' && <StudentsRoster />}
      {tab === 'site' && <SiteSettingsManager />}
      {tab === 'accounts' && <AccountsSettings />}
      {tab === 'password' && <PasswordPanel />}
    </DashboardLayout>
  );
}

/* --------------------------------- Overview -------------------------------- */

function AdminOverview({
  adminName,
  onNavigate,
}: {
  adminName: string;
  onNavigate: (tab: string) => void;
}) {
  const { data } = useData();
  const average = schoolAverage(data);
  const attendanceRate = schoolAttendanceRate(data);
  const gradeTones = { excellent: 0, good: 0, acceptable: 0, needsWork: 0 };
  data.grades.forEach((grade) => {
    const tone = scoreMeta(grade.score).tone;
    if (tone !== 'muted') gradeTones[tone] += 1;
  });
  const totalGrades = data.grades.length;
  const gradeDistribution: { label: string; value: number; color: string }[] = [
    { label: 'عالی (۱۷ تا ۲۰)', value: gradeTones.excellent, color: '#2f8b84' },
    { label: 'خوب (۱۴ تا ۱۷)', value: gradeTones.good, color: '#e0a83f' },
    { label: 'قابل قبول (۱۰ تا ۱۴)', value: gradeTones.acceptable, color: '#e2603f' },
    { label: 'نیازمند تلاش (زیر ۱۰)', value: gradeTones.needsWork, color: '#8a4f7d' },
  ];

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            مدیریت سایت
          </span>
          <h2>تصویر کلی مدرسه</h2>
          <p>
            {adminName} عزیز، وضعیت کلی نمره‌ها، حضور و غیاب و اطلاعیه‌های مدرسه
            را از اینجا مدیریت کنید
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">سال تحصیلی {SCHOOL.year}</span>
          <span className="soft-chip">
            <ShieldCheck size={15} />
            دسترسی مدیر
          </span>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          icon={UsersRound}
          label="دانش‌آموزان"
          value={faNumber(data.students.length, 'integer')}
          hint={`در ${faNumber(data.classes.length, 'integer')} کلاس`}
          tone="teal"
        />
        <StatCard
          icon={Presentation}
          label="دبیران"
          value={faNumber(data.teachers.length, 'integer')}
          hint={`${faNumber(data.subjects.length, 'integer')} درس فعال`}
          tone="gold"
        />
        <StatCard
          icon={TrendingUp}
          label="میانگین کل مدرسه"
          value={faScore(average)}
          hint={`${faNumber(totalGrades, 'integer')} نمره ثبت‌شده`}
          tone="coral"
        />
        <StatCard
          icon={CalendarCheck}
          label="درصد حضور"
          value={faPercent(attendanceRate)}
          hint={`${faNumber(data.attendance.length, 'integer')} ثبت حضور`}
          tone="mint"
        />
      </div>

      <div className="quick-grid">
        <button type="button" className="quick-card" onClick={() => onNavigate('announcements')}>
          <span className="quick-icon quick-icon--coral">
            <Megaphone size={21} />
          </span>
          <span>
            <strong>انتشار اطلاعیه</strong>
            <small>خبر تازه برای صفحه اصلی و پنل‌ها</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('students')}>
          <span className="quick-icon quick-icon--teal">
            <UsersRound size={21} />
          </span>
          <span>
            <strong>فهرست دانش‌آموزان</strong>
            <small>معدل، حضور و اطلاعات ولی</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('grades')}>
          <span className="quick-icon quick-icon--coral">
            <ClipboardList size={21} />
          </span>
          <span>
            <strong>ثبت و ویرایش نمره‌ها</strong>
            <small>همهٔ درس‌ها و کلاس‌ها؛ ثبت، تغییر یا حذف نمره</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('attendance')}>
          <span className="quick-icon quick-icon--teal">
            <CalendarCheck size={21} />
          </span>
          <span>
            <strong>ثبت حضور و غیاب</strong>
            <small>ثبت روزانه، تغییر وضعیت یا حذف ثبت</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('teachers')}>
          <span className="quick-icon quick-icon--gold">
            <Presentation size={21} />
          </span>
          <span>
            <strong>مدیریت دبیران</strong>
            <small>افزودن دبیر تازه یا حذف دبیر</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('media')}>
          <span className="quick-icon quick-icon--teal">
            <Images size={21} />
          </span>
          <span>
            <strong>عکس و کلیپ‌های سایت</strong>
            <small>افزودن عکس یا کلیپ و حذف آن‌ها از گالری صفحه اصلی</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('exams')}>
          <span className="quick-icon quick-icon--coral">
            <FileText size={21} />
          </span>
          <span>
            <strong>نمونه سوالات و آزمون‌ها</strong>
            <small>مشاهده و حذف فایل‌های منتشرشدهٔ دبیران</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('logins')}>
          <span className="quick-icon quick-icon--gold">
            <LogIn size={21} />
          </span>
          <span>
            <strong>گزارش ورودها</strong>
            <small>نام، IP، تاریخ و ساعت ورود کاربران</small>
          </span>
          <ArrowLeft size={17} />
        </button>
        <button type="button" className="quick-card" onClick={() => onNavigate('accounts')}>
          <span className="quick-icon quick-icon--gold">
            <Settings size={21} />
          </span>
          <span>
            <strong>حساب‌ها و پشتیبان‌گیری</strong>
            <small>حساب‌های نمایشی و نسخهٔ پشتیبان</small>
          </span>
          <ArrowLeft size={17} />
        </button>
      </div>

      <div className="overview-grid">
        <Panel
          title="میانگین کلاس‌ها"
          subtitle="میانگین همهٔ نمره‌های ثبت‌شده از ۲۰"
        >
          <div className="class-bars">
            {data.classes.map((schoolClass) => {
              const avg = classAverage(data, schoolClass.id) ?? 0;
              const meta = scoreMeta(avg || null);
              return (
                <div className="class-bar-row" key={schoolClass.id}>
                  <div className="class-bar-head">
                    <span>
                      <strong>{schoolClass.name}</strong>
                      <small>
                        {faNumber(
                          data.students.filter((student) => student.classId === schoolClass.id)
                            .length,
                          'integer',
                        )}{' '}
                        دانش‌آموز
                      </small>
                    </span>
                    <span className="class-bar-value">
                      <strong>{faScore(avg)}</strong>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </span>
                  </div>
                  <div className="progress progress--thick">
                    <span style={{ width: `${(avg / 20) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="distribution">
            <h3>پخش نمره‌ها</h3>
            {gradeDistribution.map((item) => (
              <div className="distribution-row" key={item.label}>
                <span className="distribution-label">{item.label}</span>
                <span className="distribution-bar">
                  <i
                    style={{
                      width: `${totalGrades ? (item.value / totalGrades) * 100 : 0}%`,
                      background: item.color,
                    }}
                  />
                </span>
                <strong>{faNumber(item.value, 'integer')}</strong>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="آخرین اطلاعیه‌ها"
          subtitle="آخرین موارد منتشرشده در سایت"
          action={
            <button
              type="button"
              className="text-link"
              onClick={() => onNavigate('announcements')}
            >
              مدیریت
              <ArrowLeft size={15} />
            </button>
          }
        >
          <AnnouncementList limit={3} compact />
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------ Announcements ------------------------------ */

function AnnouncementsManager() {
  const { data, addAnnouncement, deleteAnnouncement, togglePinned } = useData();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const sorted = [...data.announcements].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date),
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (title.trim().length < 3) {
      setMessage({ tone: 'warning', text: 'عنوان اطلاعیه باید حداقل ۳ نویسه باشد' });
      return;
    }
    if (body.trim().length < 10) {
      setMessage({
        tone: 'warning',
        text: 'متن اطلاعیه باید حداقل ۱۰ نویسه باشد',
      });
      return;
    }
    addAnnouncement({
      title: title.trim(),
      body: body.trim(),
      category,
      date: toIsoDate(),
      pinned,
    });
    setMessage({
      tone: 'success',
      text: `اطلاعیهٔ «${title.trim()}» منتشر شد و در صفحه اصلی و پنل‌ها نمایش داده می‌شود`,
    });
    setTitle('');
    setBody('');
    setPinned(false);
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            مدیریت محتوا
          </span>
          <h2>اطلاعیه‌های مدرسه</h2>
          <p>
            اطلاعیهٔ تازه بنویسید یا اطلاعیه‌های موجود را سنجاق و حذف کنید
            تغییرها بلافاصله در صفحهٔ اصلی و پنل دانش‌آموزان، دبیران و اولیا
            دیده می‌شوند
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            {faNumber(data.announcements.length, 'integer')} اطلاعیه
          </span>
        </div>
      </div>

      <div className="admin-news-grid">
        <Panel
          title="انتشار اطلاعیهٔ تازه"
          subtitle="عنوان، دسته و متن را وارد کنید"
          action={
            <span className="panel-icon panel-icon--coral">
              <Plus size={19} />
            </span>
          }
        >
          <form className="admin-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field-label">عنوان</span>
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="مثلاً برنامهٔ اردوی علمی پایه یازدهم"
                maxLength={90}
              />
            </label>
            <label className="field">
              <span className="field-label">دسته‌بندی</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">متن اطلاعیه</span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={5}
                placeholder="جزئیات خبر، زمان و مکان رویداد را بنویسید..."
                maxLength={900}
              />
            </label>
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(event) => setPinned(event.target.checked)}
              />
              <span>
                <strong>سنجاق کردن اطلاعیه</strong>
                <small>اطلاعیه‌های سنجاق‌شده بالای فهرست نمایش داده می‌شوند</small>
              </span>
            </label>

            {message && <Notice tone={message.tone}>{message.text}</Notice>}

            <button type="submit" className="btn btn--primary">
              <Megaphone size={18} />
              انتشار اطلاعیه
            </button>
          </form>
        </Panel>

        <Panel
          title="اطلاعیه‌های منتشرشده"
          subtitle="سنجاق‌شده‌ها در بالای فهرست قرار دارند"
        >
          <div className="admin-news-list">
            {sorted.map((item) => (
              <article className="admin-news-item" key={item.id}>
                <div className="admin-news-head">
                  <div className="announcement-meta">
                    <span className="announcement-category">{item.category}</span>
                    <span>{faDate(item.date)}</span>
                    {item.pinned && <span className="announcement-pin">سنجاق‌شده</span>}
                  </div>
                  <div className="admin-news-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={
                        item.pinned
                          ? `برداشتن سنجاق از ${item.title}`
                          : `سنجاق کردن ${item.title}`
                      }
                      title={item.pinned ? 'برداشتن سنجاق' : 'سنجاق کردن'}
                      onClick={() => togglePinned(item.id)}
                    >
                      {item.pinned ? <PinOff size={17} /> : <Pin size={17} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      aria-label={`حذف ${item.title}`}
                      title="حذف اطلاعیه"
                      onClick={() => {
                        if (window.confirm(`اطلاعیهٔ «${item.title}» حذف شود؟`)) {
                          deleteAnnouncement(item.id);
                        }
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
            {sorted.length === 0 && (
              <div className="empty-state">
                <Megaphone size={30} />
                <strong>هنوز اطلاعیه‌ای منتشر نشده است</strong>
                <p>نخستین اطلاعیه را از فرم کنار منتشر کنید</p>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* --------------------------------- Students -------------------------------- */

function StudentsRoster() {
  const { data, addStudent, updateStudent, deleteStudent, setStudentPhoto } =
    useData();
  const [classFilter, setClassFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [classId, setClassId] = useState(data.classes[0]?.id ?? '');
  const [guardianChoice, setGuardianChoice] = useState('__new__');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('مادر');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const students = data.students.filter(
    (student) => classFilter === 'all' || student.classId === classFilter,
  );

  function resetForm() {
    setEditingId(null);
    setName('');
    setClassId(data.classes[0]?.id ?? '');
    setGuardianChoice('__new__');
    setGuardianName('');
    setGuardianRelation('مادر');
    setGuardianPhone('');
  }

  function startEdit(student: (typeof data.students)[number]) {
    setEditingId(student.id);
    setName(student.name);
    setClassId(student.classId);
    setGuardianChoice(
      data.guardians.some((item) => item.id === student.guardianId)
        ? student.guardianId
        : '__new__',
    );
    setGuardianName('');
    setGuardianRelation('مادر');
    setGuardianPhone('');
    setMessage(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      setMessage({
        tone: 'warning',
        text: 'نام و نام خانوادگی دانش‌آموز را کامل بنویسید',
      });
      return;
    }
    if (!data.classes.some((item) => item.id === classId)) {
      setMessage({ tone: 'warning', text: 'کلاس دانش‌آموز را انتخاب کنید' });
      return;
    }
    const usingNewGuardian = guardianChoice === '__new__';
    const cleanGuardian = guardianName.trim();
    if (usingNewGuardian && cleanGuardian.length < 3) {
      setMessage({
        tone: 'warning',
        text: 'نام ولی دانش‌آموز را کامل بنویسید یا یکی از ولی‌های موجود را انتخاب کنید',
      });
      return;
    }
    const input = usingNewGuardian
      ? {
          name: cleanName,
          classId,
          guardianName: cleanGuardian,
          guardianRelation,
          guardianPhone,
        }
      : { name: cleanName, classId, guardianId: guardianChoice };
    if (editingId) {
      updateStudent(editingId, input);
      setMessage({
        tone: 'success',
        text: `اطلاعات دانش‌آموز «${cleanName}» ذخیره شد`,
      });
    } else {
      addStudent(input);
      setMessage({
        tone: 'success',
        text: `دانش‌آموز «${cleanName}» به فهرست اضافه شد`,
      });
    }
    resetForm();
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            مدیریت دانش‌آموزان
          </span>
          <h2>فهرست دانش‌آموزان مدرسه</h2>
          <p>
            دانش‌آموز تازه اضافه کنید، نام، کلاس یا ولی او را ویرایش کنید یا از
            فهرست حذفش کنید برای تغییر نمره یا حضور و غیاب، از تب‌های «ثبت
            نمرات» و «حضور و غیاب» استفاده کنید
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            <UsersRound size={15} />
            {faNumber(students.length, 'integer')} دانش‌آموز
          </span>
        </div>
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <Panel
        title={editingId ? 'ویرایش دانش‌آموز' : 'افزودن دانش‌آموز'}
        subtitle={
          editingId
            ? 'تغییرات را ذخیره کنید یا از ویرایش منصرف شوید'
            : 'نام، کلاس و ولی دانش‌آموز را مشخص کنید'
        }
        action={
          <span className="panel-icon panel-icon--gold">
            {editingId ? <Pencil size={19} /> : <Plus size={19} />}
          </span>
        }
      >
        <form className="admin-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">نام و نام خانوادگی</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="مثلاً زهرا کریمی"
                maxLength={60}
              />
            </label>
            <label className="field">
              <span className="field-label">کلاس</span>
              <select
                value={classId}
                onChange={(event) => setClassId(event.target.value)}
              >
                {data.classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">ولی دانش‌آموز</span>
              <select
                value={guardianChoice}
                onChange={(event) => setGuardianChoice(event.target.value)}
              >
                <option value="__new__">ولی جدید</option>
                {data.guardians.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.relation})
                  </option>
                ))}
              </select>
            </label>
            {guardianChoice === '__new__' && (
              <>
                <label className="field">
                  <span className="field-label">نام ولی</span>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(event) => setGuardianName(event.target.value)}
                    placeholder="مثلاً زهرا کریمی"
                    maxLength={60}
                  />
                </label>
                <label className="field">
                  <span className="field-label">نسبت</span>
                  <input
                    type="text"
                    value={guardianRelation}
                    onChange={(event) =>
                      setGuardianRelation(event.target.value)
                    }
                    placeholder="مادر یا پدر"
                    maxLength={20}
                  />
                </label>
                <label className="field">
                  <span className="field-label">تلفن ولی (اختیاری)</span>
                  <input
                    type="text"
                    value={guardianPhone}
                    onChange={(event) => setGuardianPhone(event.target.value)}
                    placeholder="۰۹۱۲ ۱۲۳ ۴۵۶۷"
                    dir="ltr"
                    maxLength={20}
                  />
                </label>
              </>
            )}
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              {editingId ? <Pencil size={18} /> : <Plus size={18} />}
              {editingId ? 'ذخیرهٔ تغییرات' : 'افزودن دانش‌آموز'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  resetForm();
                  setMessage(null);
                }}
              >
                <X size={18} />
                انصراف از ویرایش
              </button>
            )}
          </div>
        </form>
      </Panel>

      <Panel
        title="فهرست کامل"
        subtitle="برای ویرایش یا حذف هر دانش‌آموز، از دکمه‌های ستون «عملیات» در انتهای همان ردیف استفاده کنید"
        action={
          <label className="inline-field">
            <span>کلاس</span>
            <select
              value={classFilter}
              onChange={(event) => setClassFilter(event.target.value)}
            >
              <option value="all">همهٔ کلاس‌ها</option>
              {data.classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <div className="table-wrap">
          <table className="data-table roster-table">
            <thead>
              <tr>
                <th>دانش‌آموز</th>
                <th>کلاس</th>
                <th>ولی</th>
                <th>معدل کل</th>
                <th>حضور</th>
                <th>وضعیت</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => {
                const schoolClass = data.classes.find(
                  (item) => item.id === student.classId,
                );
                const guardian = data.guardians.find(
                  (item) => item.id === student.guardianId,
                );
                const average = overallAverage(data, student.id);
                const meta = scoreMeta(average);
                const attendanceInfo = attendanceStats(
                  data.attendance.filter(
                    (record) => record.studentId === student.id,
                  ),
                );
                return (
                  <tr key={student.id}>
                    <td>
                      <PersonPhotoCell
                        name={student.name}
                        sub={`کد ${student.id}`}
                        photo={student.photo}
                        onSave={(photo) => setStudentPhoto(student.id, photo)}
                      />
                    </td>
                    <td>{schoolClass?.name}</td>
                    <td>
                      <span className="guardian-cell">
                        <span>{guardian?.name ?? '—'}</span>
                        <small>{guardian?.relation ?? ''}</small>
                      </span>
                    </td>
                    <td>
                      <span className={`score score--${meta.tone}`}>
                        {faScore(average)}
                      </span>
                    </td>
                    <td>{faPercent(attendanceInfo.rate)}</td>
                    <td>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`ویرایش ${student.name}`}
                          title="ویرایش دانش‌آموز"
                          onClick={() => startEdit(student)}
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          aria-label={`حذف ${student.name}`}
                          title="حذف دانش‌آموز"
                          onClick={() => {
                            if (
                              window.confirm(
                                `دانش‌آموز «${student.name}» از فهرست حذف شود؟ نمره‌ها و حضور و غیاب او هم پاک می‌شود`,
                              )
                            ) {
                              deleteStudent(student.id);
                              if (editingId === student.id) resetForm();
                              setMessage({
                                tone: 'success',
                                text: `دانش‌آموز «${student.name}» حذف شد`,
                              });
                            }
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/* --------------------------------- Teachers -------------------------------- */

function TeachersManager() {
  const { data, addTeacher, deleteTeacher, setTeacherPhoto } = useData();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const subjectName = (id: string) =>
    data.subjects.find((item) => item.id === id)?.name ?? id;

  function toggleSubject(id: string) {
    setSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      setMessage({
        tone: 'warning',
        text: 'نام و نام خانوادگی دبیر را کامل بنویسید',
      });
      return;
    }
    if (subjectIds.length === 0) {
      setMessage({ tone: 'warning', text: 'حداقل یک درس برای دبیر انتخاب کنید' });
      return;
    }
    const cleanTitle =
      title.trim() || `دبیر ${subjectIds.map(subjectName).join(' و ')}`;
    addTeacher({ name: cleanName, title: cleanTitle, subjectIds });
    setMessage({
      tone: 'success',
      text: `دبیر «${cleanName}» اضافه شد و از این پس در فهرست دبیران دیده می‌شود`,
    });
    setName('');
    setTitle('');
    setSubjectIds([]);
  }

  const gradeCount = (teacherId: string) =>
    data.grades.filter((grade) => grade.teacherId === teacherId).length;

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            مدیریت دبیران
          </span>
          <h2>دبیران مدرسه</h2>
          <p>
            دبیر تازه اضافه کنید یا دبیری را از فهرست حذف کنید هر دبیر یک یا چند
            درس را پوشش می‌دهد
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            <Presentation size={15} />
            {faNumber(data.teachers.length, 'integer')} دبیر
          </span>
        </div>
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <div className="work-grid">
        <Panel
          title="افزودن دبیر"
          subtitle="نام، عنوان و درس‌ها را مشخص کنید"
          action={
            <span className="panel-icon panel-icon--gold">
              <Plus size={19} />
            </span>
          }
        >
          <form className="admin-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field-label">نام و نام خانوادگی</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="مثلاً زهرا کریمی"
                maxLength={60}
              />
            </label>
            <label className="field">
              <span className="field-label">عنوان (اختیاری)</span>
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="مثلاً دبیر ریاضی"
                maxLength={70}
              />
            </label>
            <div className="field">
              <span className="field-label">درس‌ها</span>
              <div
                className="subject-checks"
                role="group"
                aria-label="درس‌های دبیر"
              >
                {data.subjects.map((subject) => {
                  const checked = subjectIds.includes(subject.id);
                  return (
                    <label
                      key={subject.id}
                      className={`subject-check${checked ? ' is-checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSubject(subject.id)}
                      />
                      <i
                        className="subject-dot"
                        style={{ background: subject.color }}
                      />
                      {subject.name}
                    </label>
                  );
                })}
              </div>
            </div>
            <button type="submit" className="btn btn--primary">
              <Plus size={18} />
              افزودن دبیر
            </button>
          </form>
        </Panel>

        <Panel
          title="فهرست دبیران"
          subtitle="حذف دبیر، نمره‌های ثبت‌شدهٔ او را پاک نمی‌کند"
        >
          {data.teachers.length === 0 ? (
            <div className="empty-state">
              <Presentation size={30} />
              <strong>هنوز دبیری ثبت نشده است</strong>
              <p>نخستین دبیر را از فرم کنار اضافه کنید</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table teacher-table">
                <thead>
                  <tr>
                    <th>دبیر</th>
                    <th>درس‌ها</th>
                    <th>نمره‌ها</th>
                    <th aria-label="عملیات" />
                  </tr>
                </thead>
                <tbody>
                  {data.teachers.map((teacher) => (
                    <tr key={teacher.id}>
                      <td>
                        <PersonPhotoCell
                          name={teacher.name}
                          sub={teacher.title}
                          photo={teacher.photo}
                          onSave={(photo) => setTeacherPhoto(teacher.id, photo)}
                        />
                      </td>
                      <td>
                        <span className="teacher-subjects">
                          {teacher.subjectIds.map((id) => (
                            <span key={id} className="soft-chip">
                              {subjectName(id)}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td className="muted">
                        {faNumber(gradeCount(teacher.id), 'integer')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          aria-label={`حذف ${teacher.name}`}
                          title="حذف دبیر"
                          onClick={() => {
                            if (
                              window.confirm(
                                `دبیر «${teacher.name}» از فهرست حذف شود؟`,
                              )
                            ) {
                              deleteTeacher(teacher.id);
                              setMessage({
                                tone: 'success',
                                text: `دبیر «${teacher.name}» حذف شد`,
                              });
                            }
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------- Media manager ------------------------------- */

function formatMediaSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${faNumber(Math.round((bytes / (1024 * 1024)) * 10) / 10, 'all')} مگابایت`;
  }
  return `${faNumber(Math.max(1, Math.round(bytes / 1024)), 'integer')} کیلوبایت`;
}

function MediaManager() {
  const { media, addMedia, deleteMedia } = useData();
  const [kind, setKind] = useState<'image' | 'video'>('image');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseKind(next: 'image' | 'video') {
    setKind(next);
    setFile(null);
    setMessage(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setMessage(null);
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = (selected.name.split('.').pop() ?? '').toLowerCase();
    const validType =
      kind === 'image'
        ? ['jpg', 'jpeg', 'png', 'webp'].includes(ext)
        : ['mp4', 'webm'].includes(ext);
    if (!validType) {
      setFile(null);
      event.target.value = '';
      setMessage({
        tone: 'warning',
        text:
          kind === 'image'
            ? 'فایل انتخاب‌شده عکس نیست یک فایل JPG، PNG یا WebP انتخاب کنید'
            : 'فایل انتخاب‌شده کلیپ نیست یک فایل MP4 یا WebM انتخاب کنید',
      });
      return;
    }
    const maxSize = kind === 'image' ? 8 * 1024 * 1024 : 30 * 1024 * 1024;
    if (selected.size > maxSize) {
      setFile(null);
      event.target.value = '';
      setMessage({
        tone: 'warning',
        text:
          kind === 'image'
            ? 'حجم عکس بیشتر از ۸ مگابایت است یک عکس سبک‌تر انتخاب کنید'
            : 'حجم کلیپ بیشتر از ۳۰ مگابایت است یک کلیپ کوتاه‌تر انتخاب کنید',
      });
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (!file) {
      setMessage({ tone: 'warning', text: 'اول یک عکس یا کلیپ انتخاب کنید' });
      return;
    }
    setBusy(true);
    try {
      await addMedia({ file, kind, caption: caption.trim() });
      setMessage({
        tone: 'success',
        text:
          kind === 'image'
            ? 'عکس به گالری صفحه اصلی اضافه شد'
            : 'کلیپ به گالری صفحه اصلی اضافه شد',
      });
      setCaption('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      setMessage({
        tone: 'warning',
        text: 'ذخیرهٔ فایل در فضای ابری ممکن نشد دوباره تلاش کنید',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: MediaItem) {
    if (
      !window.confirm(
        `${item.kind === 'image' ? 'عکس' : 'کلیپ'} «${item.caption || item.name}» از گالری حذف شود؟`,
      )
    ) {
      return;
    }
    try {
      await deleteMedia(item.id);
      setMessage({ tone: 'success', text: 'از گالری صفحه اصلی حذف شد' });
    } catch {
      setMessage({ tone: 'warning', text: 'حذف ممکن نشد دوباره تلاش کنید' });
    }
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            مدیریت محتوای سایت
          </span>
          <h2>عکس‌ها و کلیپ‌های مدرسه</h2>
          <p>
            عکس یا کلیپ تازه اضافه کنید تا در بخش «گالری مدرسه» صفحه اصلی
            نمایش داده شود برای هر مورد یک جملهٔ کوتاه هم می‌توانید بنویسید
            برای جمله‌ها و اطلاعیه‌ها از تب «مدیریت اطلاعیه‌ها» استفاده کنید
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            <Images size={15} />
            {faNumber(media.length, 'integer')} مورد در گالری
          </span>
          <a href="/#gallery" target="_blank" rel="noopener noreferrer" className="text-link">
            مشاهده در صفحه اصلی
            <ArrowLeft size={15} />
          </a>
        </div>
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <div className="work-grid">
        <Panel
          title="افزودن عکس یا کلیپ"
          subtitle="نوع محتوا و فایل را انتخاب کنید و یک جملهٔ کوتاه بنویسید"
          action={
            <span className="panel-icon panel-icon--coral">
              <ImagePlus size={19} />
            </span>
          }
        >
          <form className="admin-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <span className="field-label">نوع محتوا</span>
              <div className="media-kind-toggle" role="group" aria-label="نوع محتوا">
                <button
                  type="button"
                  className={kind === 'image' ? 'is-active' : ''}
                  aria-pressed={kind === 'image'}
                  onClick={() => chooseKind('image')}
                >
                  <ImagePlus size={17} />
                  عکس
                </button>
                <button
                  type="button"
                  className={kind === 'video' ? 'is-active' : ''}
                  aria-pressed={kind === 'video'}
                  onClick={() => chooseKind('video')}
                >
                  <Film size={17} />
                  کلیپ
                </button>
              </div>
            </div>

            <label className="field">
              <span className="field-label">
                {kind === 'image' ? 'فایل عکس' : 'فایل کلیپ'}
              </span>
              <div className="media-picker">
                <input
                  ref={fileRef}
                  type="file"
                  accept={
                    kind === 'image'
                      ? 'image/jpeg,image/png,image/webp'
                      : 'video/mp4,video/webm'
                  }
                  onChange={handleFile}
                />
                <small className="muted">
                  {kind === 'image'
                    ? 'JPG، PNG یا WebP تا ۸ مگابایت'
                    : 'MP4 یا WebM تا ۳۰ مگابایت؛ کلیپ کوتاه انتخاب کنید'}
                </small>
                {file && (
                  <small className="muted">
                    {file.name} · {formatMediaSize(file.size)}
                  </small>
                )}
                {preview && (
                  <div className="media-preview">
                    {kind === 'image' ? (
                      <img src={preview} alt="پیش‌نمایش عکس" />
                    ) : (
                      <video src={preview} controls preload="metadata" playsInline />
                    )}
                  </div>
                )}
              </div>
            </label>

            <label className="field">
              <span className="field-label">جمله یا توضیح (اختیاری)</span>
              <input
                type="text"
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="مثلاً جشن یلدا در حیاط مدرسه"
                maxLength={140}
              />
            </label>

            <button type="submit" className="btn btn--primary" disabled={busy}>
              <Upload size={18} />
              {busy ? 'در حال ذخیره...' : 'افزودن به گالری'}
            </button>
          </form>
        </Panel>

        <Panel
          title="گالری فعلی"
          subtitle="در بخش «گالری مدرسه» صفحه اصلی نمایش داده می‌شود"
        >
          {media.length === 0 ? (
            <div className="empty-state">
              <Images size={30} />
              <strong>هنوز عکس یا کلیپی اضافه نشده است</strong>
              <p>نخستین عکس یا کلیپ را از فرم کنار اضافه کنید</p>
            </div>
          ) : (
            <div className="media-list">
              {media.map((item) => (
                <article className="media-item" key={item.id}>
                  <div className="media-thumb">
                    {item.kind === 'image' ? (
                      <img src={item.src} alt={item.caption || 'عکس مدرسه'} />
                    ) : (
                      <video src={item.src} preload="metadata" muted playsInline />
                    )}
                  </div>
                  <div className="media-item-body">
                    <strong>
                      {item.caption ||
                        (item.kind === 'image' ? 'عکس بدون توضیح' : 'کلیپ بدون توضیح')}
                    </strong>
                    <small>
                      <span className="badge badge--muted">
                        {item.kind === 'image' ? 'عکس' : 'کلیپ'}
                      </span>
                      {faDate(item.date)} · {formatMediaSize(item.size)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    aria-label={`حذف ${item.caption || item.name} از گالری`}
                    title="حذف از گالری"
                    onClick={() => handleDelete(item)}
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
            </div>
          )}
          <div className="panel-footnote">
            <CheckCircle2 size={15} />
            عکس‌ها و کلیپ‌ها در فضای ابری ذخیره می‌شوند و برای همهٔ بازدیدکننده‌ها
            در صفحه اصلی نمایش داده می‌شوند
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------- Login log --------------------------------- */

function LoginLogPanel() {
  const { loginLog } = useAuth();
  const records = loginLog;

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            گزارش ورود به سامانه
          </span>
          <h2>ورودهای کاربران</h2>
          <p>
            هر بار که دانش‌آموز، دبیر، ولی یا مدیر وارد سامانه شود نام، نام
            کاربری، نقش، IP، تاریخ و ساعت ورود اینجا ثبت می‌شود
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            <LogIn size={15} />
            {faNumber(records.length, 'integer')} ورود ثبت‌شده
          </span>
        </div>
      </div>

      <Panel
        title="فهرست ورودها"
        subtitle="جدیدترین ورودها در بالای فهرست"
        action={
          <span className="panel-icon panel-icon--teal">
            <LogIn size={19} />
          </span>
        }
      >
        {records.length === 0 ? (
          <div className="empty-state">
            <LogIn size={30} />
            <strong>هنوز ورودی ثبت نشده است</strong>
            <p>بعد از ورود کاربران به سامانه، گزارش آن با IP و زمان اینجا نمایش داده می‌شود</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table login-log-table">
              <thead>
                <tr>
                  <th>نام</th>
                  <th>نقش</th>
                  <th>نام کاربری</th>
                  <th>IP</th>
                  <th>تاریخ</th>
                  <th>ساعت</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.name}</strong>
                    </td>
                    <td>
                      <Badge tone={roleTone[record.role]}>
                        {ROLE_LABELS[record.role]}
                      </Badge>
                    </td>
                    <td>
                      <code className="cred-chip" dir="ltr">
                        {record.username}
                      </code>
                    </td>
                    <td>
                      <code className="ip-chip" dir="ltr">
                        {record.ip}
                      </code>
                    </td>
                    <td>{faDate(record.at)}</td>
                    <td className="nowrap">{faTime(record.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="panel-footnote">
          <ShieldCheck size={15} />
          IP از طریق Cloudflare خوانده می‌شود گزارش ورودها در همین مرورگر ذخیره
          می‌شود
        </div>
      </Panel>
    </div>
  );
}

/* ----------------------------- Admin photo control ----------------------------- */

function PersonPhotoCell({
  name,
  sub,
  photo,
  onSave,
}: {
  name: string;
  sub?: string;
  photo?: string;
  onSave: (photo: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await makeAvatarPhoto(file);
      onSave(dataUrl);
    } catch {
      window.alert(
        'عکس انتخاب‌شده قابل استفاده نیست یک فایل JPG، PNG یا WebP تا ۸ مگابایت انتخاب کنید',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="person-cell person-cell--photo">
      <span className={`avatar avatar--xs${photo ? ' avatar--photo' : ''}`}>
        {photo ? <img src={photo} alt={name} /> : name.charAt(0)}
      </span>
      <span>
        <strong>{name}</strong>
        {sub && <small>{sub}</small>}
        <span className="photo-buttons">
          <button
            type="button"
            className="photo-btn"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={12} />
            {busy ? 'صبر کنید...' : photo ? 'تغییر عکس' : 'آپلود عکس'}
          </button>
          {photo && (
            <button
              type="button"
              className="photo-btn photo-btn--danger"
              onClick={() => {
                if (window.confirm(`عکس ${name} حذف شود؟`)) onSave(null);
              }}
            >
              <Trash2 size={12} />
              حذف عکس
            </button>
          )}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="visually-hidden"
          onChange={handleFile}
        />
      </span>
    </span>
  );
}

/* ----------------------------- Accounts & data ----------------------------- */

function AccountsSettings() {
  const { data, resetData } = useData();
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const counts = {
    grades: data.grades.length,
    attendance: data.attendance.length,
    announcements: data.announcements.length,
  };

  function downloadBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      school: SCHOOL.domain,
      data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'arja-andish-backup.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setMessage({ tone: 'success', text: 'نسخهٔ پشتیبان JSON دریافت شد' });
  }

  function handleReset() {
    if (
      window.confirm(
        'همهٔ تغییرهای نمایشی (نمره‌ها، حضور و غیاب و اطلاعیه‌ها) به داده‌های اولیه برگردد؟',
      )
    ) {
      resetData();
      setMessage({
        tone: 'success',
        text: 'داده‌های نمایشی به حالت اولیه برگشت',
      });
    }
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            حساب‌ها و تنظیمات
          </span>
          <h2>حساب‌های نمایشی و داده‌ها</h2>
          <p>
            این بخش برای آزمودن نقش‌های مختلف و مدیریت داده‌های نسخهٔ نمایشی است
            برای راه‌اندازی واقعی، به سرور، پایگاه داده و ورود امن نیاز دارید
          </p>
        </div>
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <AccountsDirectory />

      <div className="settings-grid">
        <Panel
          title="نسخهٔ پشتیبان داده‌ها"
          subtitle="دریافت فایل JSON از اطلاعات نمایشی فعلی"
        >
          <p className="settings-text">
            در این نسخه، تغییرها در حافظهٔ مرورگر همین دستگاه {' '}
            <span>ذخیره می‌شوند</span>. می‌توانید یک نسخهٔ پشتیبان بگیرید:
            {' '}
            <strong>{faNumber(counts.grades, 'integer')}</strong> نمره،{' '}
            <strong>{faNumber(counts.attendance, 'integer')}</strong> ثبت حضور و{' '}
            <strong>{faNumber(counts.announcements, 'integer')}</strong> اطلاعیه
          </p>
          <button type="button" className="btn btn--ink" onClick={downloadBackup}>
            <Download size={18} />
            دریافت نسخهٔ پشتیبان (JSON)
          </button>
        </Panel>

        <Panel
          title="بازنشانی داده‌های نمایشی"
          subtitle="بازگشت به نمره‌ها، حضور و غیاب و اطلاعیه‌های اولیه"
          className="panel--danger"
        >
          <div className="danger-box">
            <AlertTriangle size={22} />
            <p>
              با بازنشانی، همهٔ نمره‌ها و حضور و غیاب‌هایی که در این مرورگر ثبت
              کرده‌اید پاک می‌شوند و داده‌های نمونهٔ اولیه برمی‌گردند این کار
              برگشت‌پذیر نیست
            </p>
          </div>
          <button type="button" className="btn btn--danger" onClick={handleReset}>
            <RotateCcw size={18} />
            بازنشانی به داده‌های اولیه
          </button>
        </Panel>
      </div>

      <Notice tone="warning">
        این سامانه در حال حاضر یک نسخهٔ نمایشیِ سمت مرورگر است برای ثبت واقعی
        نمره و اطلاعات دانش‌آموزان، باید احراز هویت امن و پایگاه دادهٔ سروری
        (برای نمونه Cloudflare D1 یا Workers) راه‌اندازی شود
      </Notice>
    </div>
  );
}

/* ------------------------- Accounts directory (admin) ------------------------- */

function AccountsDirectory() {
  const [accounts, setAccounts] = useState<AccountDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPasswords, setShowPasswords] = useState(true);
  const [busyUser, setBusyUser] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    try {
      const list = await fetchAccountDirectory();
      setAccounts(list);
      setError('');
    } catch {
      setError('دریافت فهرست حساب‌ها ممکن نشد فقط مدیر به این بخش دسترسی دارد');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSetPassword(account: AccountDirectoryEntry) {
    const next = window.prompt(
      `رمز جدید برای ${account.name} با نام کاربری ${account.username} حداقل ۶ کاراکتر`,
    );
    if (next === null) return;
    if (next.length < 6) {
      setNotice('رمز جدید باید حداقل ۶ کاراکتر باشد');
      return;
    }
    setBusyUser(account.username);
    try {
      await setAccountPassword(account.username, next);
      await load();
      setNotice(`رمز عبور ${account.name} عوض شد`);
    } catch {
      setNotice('تغییر رمز ممکن نشد دوباره تلاش کنید');
    } finally {
      setBusyUser('');
    }
  }

  return (
    <Panel
      title="نام کاربری و رمز عبور همهٔ حساب‌ها"
      subtitle="این جدول فقط برای مدیر نمایش داده می‌شود و رمزها فقط در سرور رمزگشایی می‌شوند"
      action={
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => setShowPasswords((prev) => !prev)}
        >
          {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
          {showPasswords ? 'پنهان کردن رمزها' : 'نمایش رمزها'}
        </button>
      }
    >
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice tone="warning">{error}</Notice>}
      {loading ? (
        <p className="settings-text">در حال دریافت حساب‌ها…</p>
      ) : accounts.length === 0 ? (
        <p className="settings-text">حسابی یافت نشد</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>نقش</th>
                <th>نام</th>
                <th>نام کاربری</th>
                <th>رمز عبور</th>
                <th>تغییر رمز</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td>
                    <Badge tone={roleTone[account.role]}>
                      {ROLE_LABELS[account.role]}
                    </Badge>
                  </td>
                  <td>
                    <span className="person-cell">
                      <span className="avatar avatar--xs">
                        {account.name.charAt(0)}
                      </span>
                      <span>
                        <strong>{account.name}</strong>
                        <small>{account.title}</small>
                      </span>
                    </span>
                  </td>
                  <td>
                    <code className="cred-chip" dir="ltr">
                      {account.username}
                    </code>
                  </td>
                  <td>
                    <code className="cred-chip" dir={showPasswords ? 'ltr' : undefined}>
                      {showPasswords ? account.password ?? 'نامشخص' : '••••••••'}
                    </code>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busyUser === account.username}
                      onClick={() => void handleSetPassword(account)}
                    >
                      <KeyRound size={16} />
                      {busyUser === account.username ? 'در حال ذخیره…' : 'تغییر رمز'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="panel-footnote">
        <CheckCircle2 size={15} />
        هر کاربر با ورود به پنل خودش می‌تواند رمز عبورش را عوض کند
      </div>
    </Panel>
  );
}

/* ----------------------------- Site settings ----------------------------- */

function SiteSettingsManager() {
  const { data, updateSiteSettings } = useData();
  const settings = data.siteSettings ?? DEFAULT_SITE_SETTINGS;
  const [form, setForm] = useState({
    address: settings.address,
    phone: settings.phone,
    managerPhone: settings.managerPhone,
    instagram: settings.instagram,
    workingHours: settings.workingHours,
    locationUrl: settings.locationUrl,
    email: settings.email,
  });
  const [saved, setSaved] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    updateSiteSettings(form);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  return (
    <Panel
      title="تنظیمات سایت"
      subtitle="آدرس، تلفن، اینستاگرام، ساعت کاری و لوکیشن نشان/بلد را ویرایش کنید"
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <label className="field field--wide">
          <span className="field-label">آدرس</span>
          <input
            type="text"
            value={form.address}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, address: event.target.value }))
            }
          />
        </label>
        <label className="field">
          <span className="field-label">تلفن ثابت</span>
          <input
            type="text"
            value={form.phone}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, phone: event.target.value }))
            }
            dir="ltr"
          />
        </label>
        <label className="field">
          <span className="field-label">تلفن مدیریت</span>
          <input
            type="text"
            value={form.managerPhone}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, managerPhone: event.target.value }))
            }
            dir="ltr"
          />
        </label>
        <label className="field">
          <span className="field-label">ایمیل</span>
          <input
            type="text"
            value={form.email}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, email: event.target.value }))
            }
            dir="ltr"
          />
        </label>
        <label className="field">
          <span className="field-label">اینستاگرام (بدون @)</span>
          <input
            type="text"
            value={form.instagram}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, instagram: event.target.value }))
            }
            dir="ltr"
          />
        </label>
        <label className="field">
          <span className="field-label">ساعت کاری</span>
          <input
            type="text"
            value={form.workingHours}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, workingHours: event.target.value }))
            }
          />
        </label>
        <label className="field field--wide">
          <span className="field-label">لینک لوکیشن (نشان یا بلد)</span>
          <input
            type="url"
            value={form.locationUrl}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, locationUrl: event.target.value }))
            }
            dir="ltr"
            placeholder="https://nshn.ir/... یا https://balad.ir/..."
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            ذخیرهٔ تنظیمات
          </button>
          {saved && (
            <span className="form-footnote">تنظیمات ذخیره شد</span>
          )}
        </div>
      </form>
    </Panel>
  );
}
