import { useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Save,
} from 'lucide-react';
import { useData } from '../../../context/DataContext';
import {
  ATTENDANCE_LABELS,
  faDate,
  faNumber,
  faWeekday,
  toIsoDate,
} from '../../../lib/format';
import type { AttendanceInput, AttendanceStatus } from '../../../types';
import { Notice, Panel } from '../../../components/dashboard/ui';

type DraftEntry = { status: AttendanceStatus; note: string };
type Draft = Record<string, DraftEntry>;

const statusOptions: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'حاضر' },
  { value: 'late', label: 'تأخیر' },
  { value: 'absent', label: 'غایب' },
  { value: 'excused', label: 'موجه' },
];

export function AttendanceManager() {
  const { data, saveAttendance } = useData();
  const [date, setDate] = useState(() => toIsoDate());
  const [classId, setClassId] = useState(data.classes[0]?.id ?? '');
  const [draft, setDraft] = useState<Draft>(() =>
    buildDraft(date, data.classes[0]?.id ?? ''),
  );
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const classList = data.students.filter((student) => student.classId === classId);
  const schoolClass = data.classes.find((item) => item.id === classId);
  const existingCount = classList.filter((student) =>
    data.attendance.some(
      (record) => record.studentId === student.id && record.date === date,
    ),
  ).length;

  function buildDraft(dateValue: string, classValue: string): Draft {
    const next: Draft = {};
    data.students
      .filter((student) => student.classId === classValue)
      .forEach((student) => {
        const existing = data.attendance.find(
          (record) => record.studentId === student.id && record.date === dateValue,
        );
        next[student.id] = {
          status: existing?.status ?? 'present',
          note: existing?.note ?? '',
        };
      });
    return next;
  }

  function changeDate(nextDate: string) {
    if (!nextDate) return;
    setDate(nextDate);
    setDraft(buildDraft(nextDate, classId));
    setMessage(null);
  }

  function changeClass(nextClassId: string) {
    setClassId(nextClassId);
    setDraft(buildDraft(date, nextClassId));
    setMessage(null);
  }

  function setStatus(studentId: string, status: AttendanceStatus) {
    setDraft((prev) => ({
      ...prev,
      [studentId]: {
        status,
        note: status === 'present' ? '' : (prev[studentId]?.note ?? ''),
      },
    }));
    setMessage(null);
  }

  function setNote(studentId: string, note: string) {
    setDraft((prev) => ({
      ...prev,
      [studentId]: {
        status: prev[studentId]?.status ?? 'present',
        note,
      },
    }));
  }

  function handleSave() {
    if (classList.length === 0) {
      setMessage({ tone: 'warning', text: 'دانش‌آموزی در این کلاس نیست.' });
      return;
    }
    const records: AttendanceInput[] = classList.map((student) => ({
      studentId: student.id,
      date,
      status: draft[student.id]?.status ?? 'present',
      note: draft[student.id]?.note ?? '',
    }));
    const result = saveAttendance(records);
    setMessage({
      tone: 'success',
      text:
        result.added > 0 && result.updated > 0
          ? `حضور و غیاب ${faDate(date)} ذخیره شد: ${faNumber(result.added, 'integer')} روز جدید و ${faNumber(result.updated, 'integer')} ثبت به‌روزرسانی‌شده.`
          : result.added > 0
            ? `حضور و غیاب ${faDate(date)} برای ${faNumber(result.added, 'integer')} دانش‌آموز ثبت شد.`
            : `حضور و غیاب ${faDate(date)} برای ${faNumber(result.updated, 'integer')} دانش‌آموز به‌روزرسانی شد.`,
    });
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            حضور و غیاب روزانه
          </span>
          <h2>ثبت حضور و غیاب کلاس</h2>
          <p>
            تاریخ و کلاس را انتخاب کنید، وضعیت هر دانش‌آموز را مشخص کنید و یک‌جا
            ذخیره کنید. نتیجه همان لحظه در پنل اولیا دیده می‌شود.
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            <CalendarDays size={15} />
            {faWeekday(date)}، {faDate(date)}
          </span>
          <span className="soft-chip">{schoolClass?.name}</span>
        </div>
      </div>

      <Panel
        title="فهرست کلاس"
        subtitle="حاضر، تأخیر، غایب یا موجه را برای هر دانش‌آموز انتخاب کنید"
        action={
          <span className="panel-icon panel-icon--mint">
            <CalendarCheck size={19} />
          </span>
        }
      >
        <div className="editor-controls">
          <label className="field">
            <span className="field-label">تاریخ</span>
            <input
              type="date"
              value={date}
              onChange={(event) => changeDate(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">کلاس</span>
            <select
              value={classId}
              onChange={(event) => changeClass(event.target.value)}
            >
              {data.classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn--ghost btn--sm editor-today"
            onClick={() => changeDate(toIsoDate())}
          >
            امروز
          </button>
        </div>

        <div className="att-editor-summary">
          {statusOptions.map((option) => {
            const count = classList.filter(
              (student) => (draft[student.id]?.status ?? 'present') === option.value,
            ).length;
            return (
              <span
                key={option.value}
                className={`att-count att-count--${option.value}`}
              >
                <i />
                {option.label}
                <strong>{faNumber(count, 'integer')}</strong>
              </span>
            );
          })}
          <span className="att-existing">
            {existingCount > 0
              ? 'برای این تاریخ قبلاً ثبت شده است؛ ذخیرهٔ دوباره آن را به‌روزرسانی می‌کند.'
              : 'برای این تاریخ هنوز چیزی ثبت نشده است.'}
          </span>
        </div>

        {classList.length === 0 ? (
          <div className="empty-state">
            <CalendarCheck size={30} />
            <strong>دانش‌آموزی در این کلاس نیست</strong>
          </div>
        ) : (
          <div className="att-editor-list">
            {classList.map((student, index) => {
              const entry = draft[student.id] ?? { status: 'present', note: '' };
              return (
                <div className="att-row" key={student.id}>
                  <div className="att-student">
                    <span className="att-index">
                      {faNumber(index + 1, 'integer')}
                    </span>
                    <span className="avatar avatar--sm">
                      {student.name.charAt(0)}
                    </span>
                    <strong>{student.name}</strong>
                  </div>

                  <div
                    className="status-options"
                    role="group"
                    aria-label={`وضعیت ${student.name}`}
                  >
                    {statusOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={`status-option status-option--${option.value}${
                          entry.status === option.value ? ' is-active' : ''
                        }`}
                        aria-pressed={entry.status === option.value}
                        onClick={() => setStatus(student.id, option.value)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    className="att-note"
                    value={entry.status === 'present' ? '' : entry.note}
                    onChange={(event) => setNote(student.id, event.target.value)}
                    placeholder={
                      entry.status === 'present'
                        ? 'بدون توضیح'
                        : `توضیح برای ${ATTENDANCE_LABELS[entry.status]} (اختیاری)`
                    }
                    disabled={entry.status === 'present'}
                    aria-label={`توضیح حضور ${student.name}`}
                  />
                </div>
              );
            })}
          </div>
        )}

        {message && <Notice tone={message.tone}>{message.text}</Notice>}

        <div className="form-actions editor-actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={handleSave}>
            <Save size={18} />
            ذخیرهٔ حضور و غیاب
          </button>
          <span className="form-footnote">
            <CheckCircle2 size={15} />
            {faNumber(classList.length, 'integer')} دانش‌آموز · برای همهٔ ردیف‌ها
          </span>
        </div>
      </Panel>
    </div>
  );
}
