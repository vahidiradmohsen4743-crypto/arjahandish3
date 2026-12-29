import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Presentation, Search } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { fetchArticles } from '../lib/library';
import type { BlogArticleSummary } from '../types';

export function Blog() {
  const [articles, setArticles] = useState<BlogArticleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    let active = true;
    fetchArticles()
      .then((items) => {
        if (!active) return;
        setArticles(items);
      })
      .catch(() => {
        if (!active) return;
        setError('مقاله‌ها بارگذاری نشدند دوباره تلاش کنید');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(articles.map((item) => item.category));
    return ['all', ...Array.from(set)];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q)
      );
    });
  }, [articles, category, query]);

  return (
    <div>
      <SiteHeader />
      <main className="exams-page">
        <div className="container">
          <div className="exams-hero">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                وبلاگ دانش‌آموزی
              </div>
              <h1>مقالات و یادداشت‌های دبیران</h1>
              <p>
                دبیران مدرسه مقاله‌ها و یادداشت‌های آموزشی خود را این‌جا
                منتشر می‌کنند دانش‌آموزان می‌توانند آن‌ها را بخوانند و تصاویر
                را ببینند
              </p>
            </div>
            <div className="exams-hero-actions">
              <Link to="/login?role=teacher" className="btn btn--primary btn--sm">
                <Presentation size={16} />
                انتشار مقاله (دبیران)
              </Link>
              <Link to="/login?role=student" className="btn btn--ghost btn--sm">
                ورود دانش‌آموزان
                <ArrowLeft size={15} />
              </Link>
            </div>
          </div>

          <div className="exam-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <label className="field" style={{ flex: 1, minWidth: 220 }}>
                <span className="field-label">جستجو</span>
                <span className="input-wrap">
                  <Search size={18} aria-hidden="true" />
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="عنوان یا بخشی از مقاله"
                  />
                </span>
              </label>
              <label className="field" style={{ minWidth: 180 }}>
                <span className="field-label">دسته</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item === 'all' ? 'همهٔ دسته‌ها' : item}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {loading && <div className="empty-state">در حال بارگذاری...</div>}
          {!loading && error && <div className="empty-state">{error}</div>}
          {!loading && !error && filtered.length === 0 && (
            <div className="empty-state">
              <BookOpen size={28} />
              <strong>مقاله‌ای یافت نشد</strong>
            </div>
          )}

          <div className="exam-grid">
            {filtered.map((article) => (
              <article key={article.id} className="exam-card">
                <img
                  src={article.src}
                  alt={article.title}
                  loading="lazy"
                  style={{
                    width: '100%',
                    height: 180,
                    objectFit: 'cover',
                    borderRadius: 14,
                  }}
                />
                <div className="exam-badges">
                  <span className="soft-chip">{article.category}</span>
                </div>
                <h2>{article.title}</h2>
                <p className="exam-note">{article.excerpt}</p>
                <div className="exam-card-foot">
                  <div className="exam-card-meta">
                    <small>{article.authorName}</small>
                    <small>{article.date}</small>
                  </div>
                  <Link
                    to={`/blog/${article.id}`}
                    className="btn btn--ghost btn--sm"
                  >
                    خواندن
                    <ArrowLeft size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
