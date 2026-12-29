import { useEffect, useRef, useState } from 'react';
import { FileText, PenSquare, Trash2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { Panel } from '../../../components/dashboard/ui';
import { deleteArticle, fetchArticles, uploadArticle } from '../../../lib/library';
import type { BlogArticleSummary } from '../../../types';

const IMAGE_TYPES = ['jpg', 'jpeg', 'png', 'webp'];

export function BlogManager() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [articles, setArticles] = useState<BlogArticleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('آموزش');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetchArticles()
      .then((items) => {
        if (active) setArticles(items);
      })
      .catch(() => {
        if (active) setMessage({ tone: 'warning', text: 'مقالات بارگذاری نشدند' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    const ext = (selected.name.split('.').pop() ?? '').toLowerCase();
    if (!IMAGE_TYPES.includes(ext)) {
      setFile(null);
      event.target.value = '';
      setMessage({ tone: 'warning', text: 'فقط تصویر JPG، PNG یا WebP پذیرفته می‌شود' });
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setFile(null);
      event.target.value = '';
      setMessage({ tone: 'warning', text: 'حجم تصویر بیشتر از ۵ مگابایت است' });
      return;
    }
    setFile(selected);
    setMessage(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setMessage({ tone: 'warning', text: 'تصویر مقاله را انتخاب کنید' });
      return;
    }
    if (title.trim().length < 3) {
      setMessage({ tone: 'warning', text: 'عنوان باید حداقل ۳ نویسه باشد' });
      return;
    }
    if (content.trim().length < 20) {
      setMessage({ tone: 'warning', text: 'متن مقاله بسیار کوتاه است' });
      return;
    }
    try {
      const item = await uploadArticle({
        file,
        title: title.trim(),
        category: category.trim() || 'عمومی',
        excerpt: excerpt.trim(),
        content: content.trim(),
        authorId: user?.id ?? 'teacher',
        authorName: user?.name ?? 'دبیر',
      });
      setArticles((prev) => [item, ...prev]);
      setTitle('');
      setExcerpt('');
      setContent('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setMessage({ tone: 'success', text: 'مقاله منتشر شد و در وبلاگ نمایش داده می‌شود' });
    } catch {
      setMessage({ tone: 'warning', text: 'انتشار مقاله در فضای ابری ممکن نشد دوباره تلاش کنید' });
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('این مقاله حذف شود؟')) return;
    try {
      await deleteArticle(id);
      setArticles((prev) => prev.filter((item) => item.id !== id));
      setMessage({ tone: 'success', text: 'مقاله حذف شد' });
    } catch {
      setMessage({ tone: 'warning', text: 'حذف مقاله ممکن نشد' });
    }
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            وبلاگ
          </span>
          <h2>انتشار مقاله</h2>
          <p>
            مقالهٔ خود را با تصویر و متن کامل بنویسید تا در وبلاگ مدرسه برای
            همهٔ دانش‌آموزان نمایش داده شود
          </p>
        </div>
        <div className="page-head-chips">
          <span className="soft-chip">
            {articles.length.toLocaleString('fa-IR')} مقاله
          </span>
        </div>
      </div>

      <Panel title="مقالهٔ تازه" subtitle="عنوان، دسته، خلاصه و متن کامل را وارد کنید">
        <form className="admin-form" onSubmit={handleSubmit}>
          {message && (
            <div className={`status-banner status-banner--${message.tone}`}>
              {message.text}
            </div>
          )}
          <label className="field">
            <span className="field-label">عنوان</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="عنوان مقاله"
            />
          </label>
          <label className="field">
            <span className="field-label">دسته</span>
            <input
              type="text"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="مثلاً آموزش، علم، هنر"
            />
          </label>
          <label className="field">
            <span className="field-label">خلاصه (اختیاری)</span>
            <textarea
              rows={2}
              value={excerpt}
              onChange={(event) => setExcerpt(event.target.value)}
              placeholder="یک یا دو جملهٔ کوتاه"
            />
          </label>
          <label className="field">
            <span className="field-label">متن مقاله</span>
            <textarea
              rows={8}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="متن کامل مقاله"
            />
          </label>
          <label className="field">
            <span className="field-label">تصویر مقاله</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
            />
            <small className="muted">JPG، PNG یا WebP تا ۵ مگابایت</small>
          </label>
          <button type="submit" className="btn btn--primary">
            <PenSquare size={16} />
            انتشار مقاله
          </button>
        </form>
      </Panel>

      <Panel title="مقالات منتشرشده" subtitle="مقالات شما و دیگر دبیران">
        {loading && <div className="empty-state">در حال بارگذاری...</div>}
        {!loading && articles.length === 0 && (
          <div className="empty-state">
            <FileText size={28} />
            <strong>مقاله‌ای منتشر نشده است</strong>
          </div>
        )}
        {!loading && articles.length > 0 && (
          <div className="exam-grid">
            {articles.map((article) => (
              <article key={article.id} className="exam-card">
                <img
                  src={article.src}
                  alt={article.title}
                  loading="lazy"
                  style={{
                    width: '100%',
                    height: 150,
                    objectFit: 'cover',
                    borderRadius: 12,
                  }}
                />
                <h2 style={{ fontSize: '1rem' }}>{article.title}</h2>
                <p className="exam-note">{article.excerpt}</p>
                <div className="exam-card-foot">
                  <div className="exam-card-meta">
                    <small>{article.authorName}</small>
                    <small>{article.date}</small>
                  </div>
                  {(article.authorId === user?.id || user?.role === 'admin') && (
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => handleDelete(article.id)}
                      aria-label="حذف مقاله"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
