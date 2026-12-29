import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, UserRound } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { fetchArticle } from '../lib/library';
import type { BlogArticle } from '../types';

export function BlogPost() {
  const { id } = useParams();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    fetchArticle(id)
      .then((item) => {
        if (!active) return;
        setArticle(item);
      })
      .catch(() => {
        if (!active) return;
        setError('مقاله بارگذاری نشد');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div>
      <SiteHeader />
      <main className="exams-page">
        <div className="container">
          <Link to="/blog" className="back-home" style={{ marginBottom: 16 }}>
            <ArrowRight size={16} />
            بازگشت به وبلاگ
          </Link>

          {loading && <div className="empty-state">در حال بارگذاری...</div>}
          {!loading && error && <div className="empty-state">{error}</div>}

          {!loading && article && (
            <article className="exam-card">
              <img
                src={article.src}
                alt={article.title}
                style={{
                  width: '100%',
                  maxHeight: 420,
                  objectFit: 'cover',
                  borderRadius: 16,
                }}
              />
              <div className="exam-badges">
                <span className="soft-chip">{article.category}</span>
              </div>
              <h1 style={{ fontSize: '1.5rem' }}>{article.title}</h1>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', color: 'var(--muted)', fontSize: '0.85rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <UserRound size={15} />
                  {article.authorName}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={15} />
                  {article.date}
                </span>
              </div>
              <div style={{ lineHeight: 2, fontSize: '1rem', whiteSpace: 'pre-line' }}>
                {article.content}
              </div>
            </article>
          )}

          {!loading && !article && !error && (
            <div className="empty-state">
              <BookOpen size={28} />
              <strong>مقاله‌ای یافت نشد</strong>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
