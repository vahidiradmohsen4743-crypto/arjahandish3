import { useState } from 'react';
import {
  CalendarCheck,
  Phone,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import { useData } from '../../../context/DataContext';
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
  const { data } = useData();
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
                      <span className="person-cell">
                        <span
                          className={`avatar avatar--xs${student.photo ? ' avatar--photo' : ''}`}
                        >
                          {student.photo ? (
                            <img src={student.photo} alt={student.name} />
                          ) : (
                            student.name.charAt(0)
                          )}
                        </span>
                        <strong>{student.name}</strong>
                      </span>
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
