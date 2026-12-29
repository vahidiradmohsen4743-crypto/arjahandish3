import { useMemo, useState } from 'react';
import { Download, FileSearch, FileText } from 'lucide-react';
import { useData } from '../context/DataContext';
import { TERM_LABELS, faDate, faFileSize, faNumber } from '../lib/format';
import type { ExamKind } from '../types';
import { Badge } from './dashboard/ui';

/** فهرست قابل جست‌وجوی نمونه سوالها و آزمونها برای دانش‌آموزان و صفحهٔ عمومی */
export function ExamLibrary() {
  const { data, exams } = useData();
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<'all' | ExamKind>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams.filter((exam) => {
      if (subjectFilter !== 'all' && exam.subjectId !== subjectFilter) return false;
      if (classFilter !== 'all' && exam.classId !== classFilter) return false;
      if (kindFilter !== 'all' && exam.kind !== kindFilter) return false;
      if (!q) return true;
      const subject = data.subjects.find((item) => item.id === exam.subjectId)?.name ?? '';
      const schoolClass =
        exam.classId === 'all'
          ? 'همه پایه‌ها'
          : data.classes.find((item) => item.id === exam.classId)?.name ?? '';
      const haystack = [
        exam.title,
        exam.note,
        exam.fileName,
        exam.uploaderName,
        subject,
        schoolClass,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [exams, query, subjectFilter, classFilter, kindFilter, data.subjects, data.classes]);

  return (
    <div className="exam-library">
      <div className="exams-toolbar">
        <label className="exam-filter">
          <span>جست‌وجو</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="عنوان، درس یا نام دبیر"
          />
        </label>
        <label className="exam-filter">
          <span>درس</span>
          <select
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
          >
            <option value="all">همهٔ درس‌ها</option>
            {data.subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>
        <label className="exam-filter">
          <span>پایه</span>
          <select
            value={classFilter}
            onChange={(event) => setClassFilter(event.target.value)}
          >
            <option value="all">همهٔ پایه‌ها</option>
            {data.classes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="exam-filter">
          <span>نوع</span>
          <select
            value={kindFilter}
            onChange={(event) =>
              setKindFilter(event.target.value as 'all' | ExamKind)
            }
          >
            <option value="all">همه</option>
            <option value="sample">نمونه سوال</option>
            <option value="exam">آزمون</option>
          </select>
        </label>
      </div>

      <p className="exam-count">
        {faNumber(filtered.length, 'integer')} فایل آمادهٔ دانلود
        {filtered.length !== exams.length
          ? ` از ${faNumber(exams.length, 'integer')} مورد`
          : ''}
      </p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FileSearch size={32} />
          <strong>
            {exams.length === 0
              ? 'هنوز نمونه سوال یا آزمونی منتشر نشده است'
              : 'موردی با این فیلترها پیدا نشد'}
          </strong>
          <p>
            {exams.length === 0
              ? 'دبیران می‌توانند از پنل خود، در بخش «نمونه سوالات»، نمونه سوال یا آزمون اضافه کنند'
              : 'فیلترها یا عبارت جست‌وجو را تغییر دهید'}
          </p>
        </div>
      ) : (
        <div className="exam-grid">
          {filtered.map((exam) => {
            const subject =
              data.subjects.find((item) => item.id === exam.subjectId)?.name ??
              'درس';
            const schoolClass =
              exam.classId === 'all'
                ? 'همه پایه‌ها'
                : data.classes.find((item) => item.id === exam.classId)?.name ??
                  'پایه';
            return (
              <article className="exam-card" key={exam.id}>
                <div className="exam-card-top">
                  <span className="exam-icon">
                    <FileText size={22} />
                  </span>
                  <div className="exam-card-head">
                    <div className="exam-badges">
                      <Badge tone={exam.kind === 'sample' ? 'mint' : 'gold'}>
                        {exam.kind === 'sample' ? 'نمونه سوال' : 'آزمون'}
                      </Badge>
                      <span className="soft-chip">{subject}</span>
                      <span className="soft-chip">{schoolClass}</span>
                      <span className="soft-chip">{TERM_LABELS[exam.term]}</span>
                    </div>
                    <h2>{exam.title}</h2>
                  </div>
                </div>
                {exam.note && <p className="exam-note">{exam.note}</p>}
                <div className="exam-card-foot">
                  <span className="exam-card-meta">
                    <small>دبیر: {exam.uploaderName}</small>
                    <small>
                      {faDate(exam.date)} · {exam.fileName} (
                      {faFileSize(exam.size)})
                    </small>
                  </span>
                  <a
                    href={exam.src}
                    download={exam.fileName}
                    className="btn btn--primary btn--sm"
                  >
                    <Download size={16} />
                    دانلود فایل
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
