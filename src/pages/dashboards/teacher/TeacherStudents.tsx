import { useRef, useState, type ChangeEvent } from 'react';
import {
  CalendarCheck,
  Phone,
  TrendingUp,
  Trash2,
  Upload,
  UsersRound,
} from 'lucide-react';
import { useData } from '../../../context/DataContext';
import { makeAvatarPhoto } from '../../../lib/photo';
import {
  faPercent,
  faScore,
} from '../../../lib/format';
import {
  attendanceStats,
  averageOfGrades,
  overallAverage,
  scoreMeta,
} from '../../../lib/metrics';
import { Badge, Panel, StatCard } from '../../../components/dashboard/ui';
import type { Teacher } from '../../../types';

export function TeacherStudents({ teacher }: { teacher: Teacher }) {
  const { data, setStudentPhoto } = useData();
  const [classFilter, setClassFilter] = useState('all');

  const students = data.students.filter(
    (student) => classFilter === 'all' || student.classId === classFilter,
  );
  const studentIds = new Set(students.map((student) => student.id));
  const filteredGrades = data.grades.filter((grade) =>
    studentIds.has(grade.studentId),
  );
  const myGrades = filteredGrades.filter((grade) =>
    teacher.subjectIds.includes(grade.subjectId),
  );
  const classAvg = averageOfGrades(filteredGrades);
  const myAvg = averageOfGrades(myGrades);
  const attendance = attendanceStats(
    data.attendance.filter((record) => studentIds.has(record.studentId)),
  );

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            فهرست دانش‌آموزان
          </span>
          <h2>دانش‌آموزان و روند پیشرفت</h2>
          <p>
            تصویری سریع از وضعیت درسی و حضور دانش‌آموزان برای ثبت نمره یا
            حضور و غیاب، از بخش‌های مربوط در منو استفاده کنید
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            <UsersRound size={15} />
            {faScore(students.length)} دانش‌آموز
          </span>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          icon={UsersRound}
          label="دانش‌آموزان"
          value={faScore(students.length)}
          hint={classFilter === 'all' ? 'همهٔ کلاس‌ها' : 'کلاس انتخاب‌شده'}
          tone="teal"
        />
        <StatCard
          icon={TrendingUp}
          label="میانگین همهٔ درس‌ها"
          value={faScore(classAvg)}
          hint="بر پایهٔ نمره‌های ثبت‌شده"
          tone="gold"
        />
        <StatCard
          icon={TrendingUp}
          label="میانگین درس‌های من"
          value={faScore(myAvg)}
          hint={teacher.subjectIds
            .map((id) => data.subjects.find((subject) => subject.id === id)?.name)
            .join(' و ')}
          tone="coral"
        />
        <StatCard
          icon={CalendarCheck}
          label="درصد حضور"
          value={faPercent(attendance.rate)}
          hint={`${faScore(attendance.absent)} روز غیبت`}
          tone="mint"
        />
      </div>

      <Panel
        title="فهرست کلاس‌ها"
        subtitle="معدل و درصد حضور هر دانش‌آموز"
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
          <table className="data-table">
            <thead>
              <tr>
                <th>دانش‌آموز</th>
                <th>کلاس</th>
                <th>ولی</th>
                <th>معدل کل</th>
                <th>حضور</th>
                <th>وضعیت</th>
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
                      <StudentPhotoCell
                        name={student.name}
                        photo={student.photo}
                        onSave={(photo) => setStudentPhoto(student.id, photo)}
                      />
                    </td>
                    <td>{schoolClass?.name}</td>
                    <td>
                      <span className="guardian-cell">
                        <span>{guardian?.name ?? '—'}</span>
                        {guardian?.phone && (
                          <small dir="ltr">
                            <Phone size={12} />
                            {guardian.phone}
                          </small>
                        )}
                      </span>
                    </td>
                    <td>
                      <span className={`score score--${meta.tone}`}>
                        {faScore(average)}
                      </span>
                    </td>
                    <td>
                      <span className="attendance-rate-cell">
                        <span className="mini-progress">
                          <i style={{ width: `${attendanceInfo.rate ?? 0}%` }} />
                        </span>
                        <strong>{faPercent(attendanceInfo.rate)}</strong>
                      </span>
                    </td>
                    <td>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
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

function StudentPhotoCell({
  name,
  photo,
  onSave,
}: {
  name: string;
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
