import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import { useData } from '../../../context/DataContext';
import { TERM_LABELS, faDate, faFileSize } from '../../../lib/format';
import type { ExamKind, Teacher, Term } from '../../../types';
import { Badge, Notice, Panel } from '../../../components/dashboard/ui';

const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp'];
const MAX_FILE_SIZE = 25 * 1024 * 1024;

function fileExtension(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? (parts.pop() as string).toLowerCase() : '';
}

/** مدیریت نمونه سوال‌ها برای دبیر و مدیر سایت */
export function ExamManager({
  teacher,
  admin = false,
}: {
  teacher?: Teacher;
  admin?: boolean;
}) {
  const { data, exams, addExam, deleteExam } = useData();
  const subjects = admin
    ? data.subjects
    : data.subjects.filter((subject) => teacher?.subjectIds.includes(subject.id));
  const uploaderId = admin ? 'admin' : teacher?.id ?? 'admin';
  const uploaderName = admin ? 'مدیر' : teacher?.name ?? 'دبیر';

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ExamKind>('sample');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [classId, setClassId] = useState('all');
  const [term, setTerm] = useState<Term>('term1');
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const visibleExams = admin
    ? exams
    : exams.filter((exam) => exam.uploaderId === uploaderId);
  const subjectName = (id: string) =>
    data.subjects.find((item) => item.id === id)?.name ?? '—';
  const className = (id: string) =>
    id === 'all'
      ? 'همه پایه‌ها'
      : data.classes.find((item) => item.id === id)?.name ?? '—';

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setMessage(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!ALLOWED_EXTENSIONS.includes(fileExtension(selected.name))) {
      setFile(null);
      event.target.value = '';
      setMessage({
        tone: 'warning',
        text: 'فایل باید PDF، Word یا عکس (JPG، PNG یا WebP) باشد',
      });
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      event.target.value = '';
      setMessage({
        tone: 'warning',
        text: 'حجم فایل بیشتر از ۲۵ مگابایت است فایل سبک‌تری انتخاب کنید',
      });
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (title.trim().length < 3) {
      setMessage({ tone: 'warning', text: 'عنوان نمونه سوال را کامل‌تر بنویسید' });
      return;
    }
    if (!subjectId) {
      setMessage({ tone: 'warning', text: 'درس را انتخاب کنید' });
      return;
    }
    if (!file) {
      setMessage({ tone: 'warning', text: 'فایل نمونه سوال یا آزمون را انتخاب کنید' });
      return;
    }
    setBusy(true);
    try {
      await addExam({
        file,
        title: title.trim(),
        subjectId,
        classId,
        kind,
        term,
        note: note.trim(),
        uploaderId,
        uploaderName,
      });
      setMessage({
        tone: 'success',
        text: `«${title.trim()}» منتشر شد و دانش‌آموزان می‌توانند آن را دانلود کنند`,
      });
      setTitle('');
      setNote('');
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

  async function handleDelete(id: string, examTitle: string) {
    if (!window.confirm(`«${examTitle}» حذف شود؟`)) return;
    try {
      await deleteExam(id);
      setMessage({ tone: 'success', text: 'فایل حذف شد' });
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
            {admin ? 'بانک سوالات مدرسه' : 'بانک سوالات دبیر'}
          </span>
          <h2>نمونه سوالات و آزمون‌ها</h2>
          <p>
            نمونه سوال یا آزمون کلاسی را آپلود کنید تا دانش‌آموزان از صفحهٔ
            «نمونه سوالات» دانلود کنند فایل‌های PDF، Word یا عکس تا ۲۵ مگابایت
            پذیرفته می‌شوند
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">{uploaderName}</span>
          <a
            href="/exams"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            مشاهدهٔ صفحهٔ نمونه سوالات
            <ArrowLeft size={15} />
          </a>
        </div>
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <Panel
          title="افزودن نمونه سوال یا آزمون"
          subtitle="عنوان، درس، پایه و فایل را مشخص کنید"
          action={
            <span className="panel-icon panel-icon--coral">
              <Upload size={19} />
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
                placeholder="مثلاً نمونه سوال ریاضی نیمسال اول"
                maxLength={90}
              />
            </label>

            <div className="form-grid">
              <label className="field">
                <span className="field-label">نوع</span>
                <select
                  value={kind}
                  onChange={(event) => setKind(event.target.value as ExamKind)}
                >
                  <option value="sample">نمونه سوال</option>
                  <option value="exam">آزمون</option>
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
                <span className="field-label">پایه</span>
                <select
                  value={classId}
                  onChange={(event) => setClassId(event.target.value)}
                >
                  <option value="all">همه پایه‌ها</option>
                  {data.classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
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
            </div>

            <label className="field">
              <span className="field-label">فایل (PDF، Word یا عکس)</span>
              <div className="media-picker">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.doc,.docx,image/png,image/jpeg,image/webp"
                  onChange={handleFile}
                />
                <small className="muted">
                  PDF، DOC، DOCX، JPG، PNG یا WebP تا ۲۵ مگابایت
                </small>
                {file && (
                  <small className="muted">
                    {file.name} · {faFileSize(file.size)}
                  </small>
                )}
              </div>
            </label>

            <label className="field">
              <span className="field-label">توضیح کوتاه (اختیاری)</span>
              <input
                type="text"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="مثلاً فصل ۱ تا ۳، همراه با پاسخ‌نامه"
                maxLength={160}
              />
            </label>

            <button type="submit" className="btn btn--primary" disabled={busy}>
              <Upload size={18} />
              {busy ? 'در حال انتشار...' : 'آپلود و انتشار'}
            </button>
          </form>
        </Panel>

        <Panel
          title={admin ? 'همهٔ نمونه سوال‌ها و آزمون‌ها' : 'نمونه سوال‌های من'}
          subtitle={
            admin
              ? 'مدیر فایل‌های همهٔ دبیران را می‌بیند و می‌تواند حذف کند'
              : 'فایل‌هایی که شما منتشر کرده‌اید دانش‌آموزان در صفحهٔ «نمونه سوالات» می‌بینند'
          }
        >
          {visibleExams.length === 0 ? (
            <div className="empty-state">
              <FileText size={30} />
              <strong>هنوز فایلی منتشر نشده است</strong>
              <p>نخستین نمونه سوال یا آزمون را از فرم کنار اضافه کنید</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table exam-table">
                <thead>
                  <tr>
                    <th>عنوان</th>
                    <th>درس</th>
                    <th>پایه</th>
                    <th>نوع</th>
                    <th>فایل</th>
                    <th>تاریخ</th>
                    <th aria-label="عملیات" />
                  </tr>
                </thead>
                <tbody>
                  {visibleExams.map((exam) => (
                    <tr key={exam.id}>
                      <td>
                        <span className="exam-title-cell">
                          <strong>{exam.title}</strong>
                          {exam.note && <small>{exam.note}</small>}
                          {admin && <small>دبیر: {exam.uploaderName}</small>}
                        </span>
                      </td>
                      <td>{subjectName(exam.subjectId)}</td>
                      <td>{className(exam.classId)}</td>
                      <td>
                        <span className="exam-type-cell">
                          <Badge tone={exam.kind === 'sample' ? 'mint' : 'gold'}>
                            {exam.kind === 'sample' ? 'نمونه سوال' : 'آزمون'}
                          </Badge>
                          <small>{TERM_LABELS[exam.term]}</small>
                        </span>
                      </td>
                      <td>
                        <span className="exam-file-cell">
                          <span>{exam.fileName}</span>
                          <small>{faFileSize(exam.size)}</small>
                        </span>
                      </td>
                      <td className="muted nowrap">{faDate(exam.date)}</td>
                      <td>
                        <span className="exam-actions">
                          <a
                            href={exam.src}
                            download={exam.fileName}
                            className="btn btn--primary btn--sm"
                          >
                            <Download size={15} />
                            دانلود
                          </a>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            aria-label={`حذف ${exam.title}`}
                            title="حذف فایل"
                            onClick={() => void handleDelete(exam.id, exam.title)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="panel-footnote">
            <CheckCircle2 size={15} />
            فایل‌ها در فضای ابری ذخیره می‌شوند و از این پس در صفحهٔ «نمونه سوالات»
            برای همهٔ دانش‌آموزان قابل دانلود هستند
          </div>
        </Panel>
    </div>
  );
}
