import { useState } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  Megaphone,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { DashboardLayout, type DashTab } from '../../components/dashboard/DashboardLayout';
import { AnnouncementList, Panel } from '../../components/dashboard/ui';
import { AttendanceManager } from './teacher/AttendanceManager';
import { GradesManager } from './teacher/GradesManager';
import { TeacherStudents } from './teacher/TeacherStudents';

const tabs: DashTab[] = [
  { id: 'grades', label: 'ثبت نمرات', icon: ClipboardList },
  { id: 'attendance', label: 'حضور و غیاب', icon: CalendarCheck },
  { id: 'students', label: 'دانش‌آموزان', icon: UsersRound },
  { id: 'news', label: 'اطلاعیه‌ها', icon: Megaphone },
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
      {tab === 'grades' && <GradesManager teacher={teacher} />}
      {tab === 'attendance' && <AttendanceManager />}
      {tab === 'students' && <TeacherStudents teacher={teacher} />}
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
                رویدادهای پیش رو باخبر باشید.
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
    </DashboardLayout>
  );
}
