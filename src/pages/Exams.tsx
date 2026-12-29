import { Link } from 'react-router-dom';
import { ArrowLeft, Presentation } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { ExamLibrary } from '../components/ExamLibrary';

export function Exams() {
  return (
    <div>
      <SiteHeader />
      <main className="exams-page">
        <div className="container">
          <div className="exams-hero">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                بانک نمونه سوال و آزمون
              </div>
              <h1>نمونه سوالات و آزمون‌های دانش‌آموزی</h1>
              <p>
                دبیران مدرسه نمونه سوال‌ها و آزمون‌های کلاسی را این‌جا منتشر
                می‌کنند دانش‌آموزان می‌توانند فایل هر درس را ببینند و دانلود
                کنند
              </p>
            </div>
            <div className="exams-hero-actions">
              <Link
                to="/login?role=teacher"
                className="btn btn--primary btn--sm"
              >
                <Presentation size={16} />
                ثبت نمونه سوال (دبیران)
              </Link>
              <Link
                to="/login?role=student"
                className="btn btn--ghost btn--sm"
              >
                ورود دانش‌آموزان
                <ArrowLeft size={15} />
              </Link>
            </div>
          </div>

          <ExamLibrary />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
