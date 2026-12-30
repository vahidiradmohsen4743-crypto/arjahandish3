import { useState } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  BookOpen,
  FileText,
  KeyRound,
  Megaphone,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { DashboardLayout, type DashTab } from '../../components/dashboard/DashboardLayout';
import { AnnouncementList, Panel } from '../../components/dashboard/ui';
import { PasswordPanel } from '../../components/dashboard/PasswordPanel';
import { AttendanceManager } from './teacher/AttendanceManager';
import { ExamManager } from './teacher/ExamManager';
import { BlogManager } from './teacher/BlogManager';
import { GradesManager } from './teacher/GradesManager';
import { TeacherStudents } from './teacher/TeacherStudents';

const tabs: DashTab[] = [
  { id: 'grades', label: 'ثبت نمرات', icon: ClipboardList },
  { id: 'attendance', label: 'حضور و غیاب', icon: CalendarCheck },
  { id: 'exams', label: 'نمونه سوالات', icon: FileText },
  { id: 'blog', label: 'وبلاگ', icon: BookOpen },
  { id: 'students', label: 'دانش‌آموزان', icon: UsersRound },
  { id: 'news', label: 'اطلاعیه‌ها', icon: Megaphone },
  { id: 'password', label: 'تغییر رمز عبور', icon: KeyRound },
];

export function TeacherDashboard() {
  const { user } = useAuth();
  const { data } = useData();
  const [tab, setTab] = useState('grades');
  if (!user) return null;

  const teacher =
    data.teachers.find((item) => item.id === user.profileId) ?? data.teachers[0];

  return (
    <DashboardLayout tabs={tabs} active={tab} onTab={setTab}>
      {tab === 'grades' &&
        (teacher ? <GradesManager teacher={teacher} /> : <NoTeacherPanel />)}
      {tab === 'attendance' && <AttendanceManager />}
      {tab === 'exams' &&
        (teacher ? <ExamManager teacher={teacher} /> : <NoTeacherPanel />)}
      {tab === 'blog' && <BlogManager />}
      {tab === 'students' &&
        (teacher ? (
          <TeacherStudents teacher={teacher} />
        ) : (
          <NoTeacherPanel />
        ))}
      {tab === 'news' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                از مدرسه
              </span>
              <h2>اطلاعیه‌های مدرسه</h2>
              <p>
                اطلاعیه‌های منتشرشده توسط مدیریت سایت را ببینید تا از برنامه‌ها و
                رویدادهای پیش رو باخبر باشید
              </p>
            </div>
            <div className="page-head-chips">
              <span className="soft-chip">
                {data.announcements.length.toLocaleString('fa-IR')} اطلاعیه
              </span>
            </div>
          </div>
          <Panel title="همهٔ اطلاعیه‌ها" subtitle="سنجاق‌شده‌ها در بالای فهرست قرار دارند">
            <AnnouncementList />
          </Panel>
        </div>
      )}
      {tab === 'password' && <PasswordPanel />}
    </DashboardLayout>
  );
}

function NoTeacherPanel() {
  return (
    <Panel
      title="دبیری تعریف نشده است"
      subtitle="مدیر سایت می‌تواند از بخش دبیران دبیر تازه اضافه کند"
    >
      <div className="empty-state">
        <UsersRound size={30} />
        <strong>هنوز دبیری در فهرست مدرسه نیست</strong>
        <p>پس از افزودن دبیر، نام او در این بخش نمایش داده می‌شود</p>
      </div>
    </Panel>
  );
}
