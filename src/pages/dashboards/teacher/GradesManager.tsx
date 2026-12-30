import { useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Info,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useData } from '../../../context/DataContext';
import { makeAvatarPhoto } from '../../../lib/photo';
import {
  faDate,
  faNumber,
  faScore,
  normalizeDigits,
} from '../../../lib/format';
import { scoreMeta } from '../../../lib/metrics';
import type { GradeInput, Teacher, Term } from '../../../types';
import { Notice, Panel } from '../../../components/dashboard/ui';

interface GradesManagerProps {
  teacher?: Teacher;
  /** مدیر سایت همهٔ درس‌ها و کلاس‌ها را مدیریت می‌کند */
  admin?: boolean;
}

interface FormMessage {
  tone: 'success' | 'warning';
  text: string;
}

function parseScore(raw: string): number | null {
  const normalized = normalizeDigits(raw).replace(/[٫،]/g, '.').trim();
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0 || value > 20) return null;
  return Math.round(value * 100) / 100;
}

function parseTerm(raw: string): Term | null {
  const normalized = normalizeDigits(raw).toLowerCase().replace(/\s+/g, '');
  if (['term1', '1', 'نیمسالاول'].includes(normalized)) return 'term1';
  if (['term2', '2', 'نیمسالدوم'].includes(normalized)) return 'term2';
  return null;
}

export function GradesManager({ teacher, admin = false }: GradesManagerProps) {
  const { data, upsertGrade, upsertGrades, deleteGrade, setTeacherPhoto } = useData();
  const subjects = admin
    ? data.subjects
    : data.subjects.filter((subject) => teacher?.subjectIds.includes(subject.id));
  const actorName = admin ? 'مدیر' : teacher?.name ?? '';
  const actorId = admin ? 'admin' : teacher?.id ?? '';

  const firstClassId = data.classes[0]?.id ?? '';
  const [classId, setClassId] = useState(firstClassId);
  const [studentId, setStudentId] = useState(
    data.students.find((student) => student.classId === firstClassId)?.id ?? '',
  );
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [term, setTerm] = useState<Term>('term1');
  const [score, setScore] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<FormMessage | null>(null);

  const [csvMessage, setCsvMessage] = useState<string | null>(null);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filterClass, setFilterClass] = useState('all');
  const [filterSubject, setFilterSubject] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);
  const [editingOriginalKey, setEditingOriginalKey] = useState<string | null>(null);

  const classStudentsList = data.students.filter(
    (student) => student.classId === classId,
  );
  const selectedStudent = data.students.find((student) => student.id === studentId);
  const selectedSubject = data.subjects.find((subject) => subject.id === subjectId);
  const existing = data.grades.find(
    (grade) =>
      grade.studentId === studentId &&
      grade.subjectId === subjectId &&
      grade.term === term,
  );

  function handleClassChange(nextClassId: string) {
    setClassId(nextClassId);
    const first = data.students.find((student) => student.classId === nextClassId);
    setStudentId(first?.id ?? '');
    setMessage(null);
  }

  function startEdit(grade: (typeof data.grades)[number]) {
    const student = data.students.find((item) => item.id === grade.studentId);
    setEditingGradeId(grade.id);
    setEditingOriginalKey(grade.id);
    setClassId(student?.classId ?? classId);
    setStudentId(grade.studentId);
    setSubjectId(grade.subjectId);
    setTerm(grade.term);
    setScore(String(grade.score));
    setNote(grade.note ?? '');
    setMessage(null);
  }

  function cancelEdit() {
    setEditingGradeId(null);
    setEditingOriginalKey(null);
    setScore('');
    setNote('');
    setMessage(null);
  }

  function handleSubmit() {
    setMessage(null);
    if (!studentId || !subjectId) {
      setMessage({ tone: 'warning', text: 'کلاس، دانش‌آموز و درس را انتخاب کنید' });
      return;
    }
    const parsed = parseScore(score);
    if (parsed === null) {
      setMessage({
        tone: 'warning',
        text: 'نمره باید عددی بین ۰ تا ۲۰ باشد؛ مثلاً ۱۸٫۵',
      });
      return;
    }

    const newId = `g-${studentId}-${subjectId}-${term}`;
    if (editingGradeId && editingOriginalKey && editingGradeId !== newId) {
      deleteGrade(editingGradeId);
    }

    const result = upsertGrade({
      studentId,
      subjectId,
      term,
      score: parsed,
      teacherId: actorId,
      note: note.trim(),
    });
    setMessage({
      tone: 'success',
      text: `${editingGradeId ? 'نمره ویرایش شد' : result === 'updated' ? 'نمره به‌روزرسانی شد' : 'نمره ثبت شد'}: ${selectedSubject?.name} · ${selectedStudent?.name} · ${faScore(parsed)}`,
    });
    setScore('');
    setNote('');
    setEditingGradeId(null);
    setEditingOriginalKey(null);
  }

  function downloadTemplate() {
    const rows = [
      'studentId,subjectId,term,score,note',
      's1,math,term1,19,',
      's2,physics,term2,18.5,ارزشیابی مستمر',
      's3,math,term2,17.25,',
    ];
    const blob = new Blob([`\ufeff${rows.join('\n')}\n`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sample-grades.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function handleCsvUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      processCsv(String(reader.result ?? ''));
    };
    reader.onerror = () => {
      setCsvMessage(null);
      setCsvErrors(['خواندن فایل ممکن نشد دوباره تلاش کنید']);
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  }

  function processCsv(raw: string) {
    const lines = raw
      .replace(/^\ufeff/, '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const errors: string[] = [];
    const inputs: GradeInput[] = [];

    if (lines.length === 0) {
      setCsvMessage(null);
      setCsvErrors(['فایل خالی است یک فایل CSV با ستون‌های خواسته‌شده بسازید']);
      return;
    }

    const separator = lines[0].includes(';')
      ? ';'
      : lines[0].includes('\t')
        ? '\t'
        : ',';

    lines.forEach((line, index) => {
      const lineNumber = faNumber(index + 1, 'integer');
      const cells = line.split(separator).map((cell) => cell.trim());
      if (index === 0 && /student|کد|دانش/i.test(cells[0])) return;

      if (cells.length < 4) {
        errors.push(`خط ${lineNumber}: ستون‌های کافی وجود ندارد`);
        return;
      }

      const [studentKey, subjectKey, termKey, scoreKey, ...noteCells] = cells;
      const student = data.students.find(
        (item) =>
          item.id.toLowerCase() === normalizeDigits(studentKey).toLowerCase() ||
          item.name === studentKey,
      );
      if (!student) {
        errors.push(`خط ${lineNumber}: دانش‌آموز «${studentKey}» پیدا نشد`);
        return;
      }

      const subject = subjects.find(
        (item) =>
          item.id.toLowerCase() === subjectKey.toLowerCase() ||
          item.name === subjectKey,
      );
      if (!subject) {
        errors.push(
          `خط ${lineNumber}: درس «${subjectKey}» برای شما تعریف نشده است`,
        );
        return;
      }

      const parsedTerm = parseTerm(termKey);
      if (!parsedTerm) {
        errors.push(
          `خط ${lineNumber}: نیمسال «${termKey}» شناخته نشد از term1 یا term2 استفاده کنید`,
        );
        return;
      }

      const parsedScore = parseScore(scoreKey);
      if (parsedScore === null) {
        errors.push(`خط ${lineNumber}: نمره باید بین ۰ تا ۲۰ باشد`);
        return;
      }

      inputs.push({
        studentId: student.id,
        subjectId: subject.id,
        term: parsedTerm,
        score: parsedScore,
        teacherId: actorId,
        note: noteCells.join(separator).trim(),
      });
    });

    if (inputs.length === 0) {
      setCsvMessage(null);
      setCsvErrors(
        errors.length > 0 ? errors : ['هیچ ردیف معتبری در فایل پیدا نشد'],
      );
      return;
    }

    const unique = new Map<string, GradeInput>();
    inputs.forEach((input) => {
      unique.set(`${input.studentId}-${input.subjectId}-${input.term}`, input);
    });
    const result = upsertGrades([...unique.values()]);
    setCsvErrors(errors);
    setCsvMessage(
      `${faNumber(result.added, 'integer')} نمره ثبت شد و ${faNumber(result.updated, 'integer')} نمره به‌روزرسانی شد`,
    );
  }

  const myGrades = data.grades
    .filter(
      (grade) =>
        admin ||
        (teacher ? teacher.subjectIds.includes(grade.subjectId) : false),
    )
    .filter((grade) => {
      if (filterSubject !== 'all' && grade.subjectId !== filterSubject) return false;
      if (filterClass === 'all') return true;
      const student = data.students.find((item) => item.id === grade.studentId);
      return student?.classId === filterClass;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const visibleGrades = showAll ? myGrades : myGrades.slice(0, 8);

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            {admin ? 'دفتر نمرات مدرسه' : 'دفتر نمرات دبیر'}
          </span>
          <h2>ثبت و مدیریت نمره‌ها</h2>
          <p>
            نمره را دستی ثبت کن یا فایل CSV را یک‌جا الحاق کن نمرهٔ هر درس در
            هر نیمسال یکتا است؛ ثبت دوباره، همان نمره را به‌روزرسانی می‌کند
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">{actorName}</span>
          <span className="soft-chip">
            {subjects.map((subject) => subject.name).join(' · ')}
          </span>
        </div>
      </div>

      {teacher && (
        <Panel
          title="تصویر دبیر"
          subtitle="عکس خود را برای نمایش در پنل و فهرست‌ها آپلود کنید"
        >
          <TeacherPhotoCell
            name={teacher.name}
            photo={teacher.photo}
            onSave={(photo) => setTeacherPhoto(teacher.id, photo)}
          />
        </Panel>
      )}

      <div className="work-grid">
        <Panel
          title={editingGradeId ? 'ویرایش نمره' : 'ثبت نمره'}
          subtitle={
            editingGradeId
              ? 'تغییرات را ذخیره کنید یا از ویرایش منصرف شوید'
              : 'دانش‌آموز و درس را انتخاب کنید و نمره را بنویسید'
          }
          action={
            <span className="panel-icon panel-icon--coral">
              {editingGradeId ? <Pencil size={19} /> : <Plus size={19} />}
            </span>
          }
        >
          <div className="form-grid">
            <label className="field">
              <span className="field-label">کلاس</span>
              <select
                value={classId}
                onChange={(event) => handleClassChange(event.target.value)}
              >
                {data.classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field-label">دانش‌آموز</span>
              <select
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
              >
                {classStudentsList.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field-label">درس</span>
              <select
                value={subjectId}
                onChange={(event) => setSubjectId(event.target.value)}
              >
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field-label">نیمسال</span>
              <select
                value={term}
                onChange={(event) => setTerm(event.target.value as Term)}
              >
                <option value="term1">نیمسال اول</option>
                <option value="term2">نیمسال دوم</option>
              </select>
            </label>

            <label className="field">
              <span className="field-label">نمره (از ۲۰)</span>
              <input
                type="text"
                inputMode="decimal"
                value={score}
                onChange={(event) => setScore(event.target.value)}
                placeholder="مثلاً ۱۸٫۵"
                autoComplete="off"
              />
            </label>

            <label className="field">
              <span className="field-label">توضیح (اختیاری)</span>
              <input
                type="text"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="مثلاً ارزشیابی مستمر"
                autoComplete="off"
              />
            </label>
          </div>

          {existing && (
            <p className="form-hint">
              <Info size={15} />
              نمرهٔ فعلی {selectedSubject?.name} برای {selectedStudent?.name} در
              این نیمسال: <strong>{faScore(existing.score)}</strong>. ثبت دوباره
              آن را به‌روزرسانی می‌کند
            </p>
          )}

          {message && (
            <Notice tone={message.tone}>
              {message.text}
            </Notice>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn--primary" onClick={handleSubmit}>
              {editingGradeId ? <Pencil size={18} /> : <Plus size={18} />}
              {editingGradeId
                ? 'ذخیرهٔ تغییرات'
                : existing
                  ? 'به‌روزرسانی نمره'
                  : 'ثبت نمره'}
            </button>
            {editingGradeId && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={cancelEdit}
              >
                <X size={18} />
                انصراف از ویرایش
              </button>
            )}
            <span className="form-footnote">
              ثبت‌کننده: {actorName}
            </span>
          </div>
        </Panel>

        <Panel
          title="الحاق گروهی نمرات"
          subtitle="فایل CSV با ستون‌های studentId، subjectId، term، score و note"
          action={
            <span className="panel-icon panel-icon--gold">
              <Upload size={19} />
            </span>
          }
        >
          <div className="csv-drop">
            <span className="csv-drop-icon">
              <FileText size={28} />
            </span>
            <strong>فایل نمرات را اینجا انتخاب کنید</strong>
            <p>
              فایل با کدگذاری UTF-8 ساخته شود جداکنندهٔ کاما، نقطه‌ویرگول یا
              تب پذیرفته می‌شود
            </p>
            <div className="csv-actions">
              <button
                type="button"
                className="btn btn--ink btn--sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} />
                انتخاب فایل CSV
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={downloadTemplate}
              >
                <Download size={16} />
                دانلود فایل نمونه
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="visually-hidden"
                onChange={handleCsvUpload}
              />
            </div>
          </div>

          <div className="csv-guide">
            <div>
              <code>studentId</code>
              <span>کد یا نام کامل دانش‌آموز؛ مثلاً s1</span>
            </div>
            <div>
              <code>subjectId</code>
              <span>{admin ? 'کد یا نام درس مدرسه' : 'کد یا نام درس شما'}؛ مثلاً math</span>
            </div>
            <div>
              <code>term</code>
              <span>term1 یا term2</span>
            </div>
            <div>
              <code>score</code>
              <span>عدد بین ۰ تا ۲۰</span>
            </div>
          </div>

          {csvMessage && (
            <Notice tone="success">
              {csvMessage}
              {csvErrors.length > 0 &&
                ` ${faNumber(csvErrors.length, 'integer')} ردیف نامعتبر نادیده گرفته شد`}
            </Notice>
          )}
          {csvErrors.length > 0 && (
            <details className="csv-errors" open={!csvMessage}>
              <summary>
                {csvMessage ? 'جزئیات ردیف‌های نامعتبر' : 'خطاهای فایل'}
              </summary>
              <ul>
                {csvErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </details>
          )}
        </Panel>
      </div>

      <Panel
        title={admin ? 'دفتر همهٔ نمره‌ها' : 'دفتر نمرات من'}
        subtitle={
          admin
            ? 'همهٔ نمره‌های ثبت‌شدهٔ مدرسه؛ نمره‌ها را ویرایش یا حذف کنید'
            : 'نمره‌های درس‌هایی که تدریس می‌کنید'
        }
        action={
          <span className="panel-icon panel-icon--teal">
            <ClipboardList size={19} />
          </span>
        }
      >
        <div className="table-toolbar">
          <label className="inline-field">
            <span>کلاس</span>
            <select
              value={filterClass}
              onChange={(event) => {
                setFilterClass(event.target.value);
                setShowAll(false);
              }}
            >
              <option value="all">همهٔ کلاس‌ها</option>
              {data.classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="inline-field">
            <span>درس</span>
            <select
              value={filterSubject}
              onChange={(event) => {
                setFilterSubject(event.target.value);
                setShowAll(false);
              }}
            >
              <option value="all">همهٔ درس‌ها</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <span className="table-count">
            {faNumber(myGrades.length, 'integer')} نمره ثبت‌شده
          </span>
        </div>

        {visibleGrades.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={30} />
            <strong>نمره‌ای با این فیلترها پیدا نشد</strong>
            <p>فیلترها را تغییر دهید یا نخستین نمره را ثبت کنید</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>دانش‌آموز</th>
                  <th>درس</th>
                  <th>نیمسال</th>
                  <th>نمره</th>
                  <th>توضیح</th>
                  <th>آخرین ویرایش</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {visibleGrades.map((grade) => {
                  const student = data.students.find(
                    (item) => item.id === grade.studentId,
                  );
                  const studentClass = data.classes.find(
                    (item) => item.id === student?.classId,
                  );
                  const subject = data.subjects.find(
                    (item) => item.id === grade.subjectId,
                  );
                  const meta = scoreMeta(grade.score);
                  return (
                    <tr key={grade.id}>
                      <td>
                        <span className="person-cell">
                          <span className="avatar avatar--xs">
                            {student?.name.charAt(0) ?? '؟'}
                          </span>
                          <span>
                            <strong>{student?.name ?? 'دانش‌آموز'}</strong>
                            <small>{studentClass?.name}</small>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="subject-cell">
                          <i
                            className="subject-dot"
                            style={{ background: subject?.color }}
                          />
                          {subject?.name}
                        </span>
                      </td>
                      <td>{grade.term === 'term1' ? 'نیمسال اول' : 'نیمسال دوم'}</td>
                      <td>
                        <span className={`score score--${meta.tone}`}>
                          {faScore(grade.score)}
                        </span>
                      </td>
                      <td className="muted">{grade.note || '—'}</td>
                      <td className="muted nowrap">{faDate(grade.updatedAt)}</td>
                      <td>
                        <span style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`ویرایش نمرهٔ ${subject?.name} برای ${student?.name}`}
                            title="ویرایش نمره"
                            onClick={() => startEdit(grade)}
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            aria-label={`حذف نمرهٔ ${subject?.name} برای ${student?.name}`}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `نمرهٔ ${subject?.name} برای ${student?.name} حذف شود؟`,
                                )
                              ) {
                                deleteGrade(grade.id);
                                if (editingGradeId === grade.id) cancelEdit();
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
        )}

        {myGrades.length > 8 && (
          <div className="table-more">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setShowAll((value) => !value)}
            >
              {showAll
                ? 'نمایش کمتر'
                : `نمایش همهٔ ${faNumber(myGrades.length, 'integer')} نمره`}
            </button>
          </div>
        )}
        <div className="panel-footnote">
          <CheckCircle2 size={15} />
          نمره‌های ثبت‌شده بلافاصله در پنل دانش‌آموز و اولیا دیده می‌شوند
        </div>
      </Panel>
    </div>
  );
}

function TeacherPhotoCell({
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
