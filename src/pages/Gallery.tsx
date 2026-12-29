import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Camera, Images, Play, X } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { useData } from '../context/DataContext';
import type { MediaItem } from '../types';

function LazyImage({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="lazy-media">
      {!loaded && <div className="lazy-skeleton" aria-hidden="true" />}
      {inView && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={loaded ? 'is-loaded' : ''}
        />
      )}
    </div>
  );
}

export function Gallery() {
  const { media } = useData();
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [lightbox, setLightbox] = useState<MediaItem | null>(null);

  const filtered = media.filter((item) =>
    filter === 'all' ? true : item.kind === filter,
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  return (
    <div>
      <SiteHeader />
      <main className="exams-page">
        <div className="container">
          <div className="exams-hero">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                گالری تصاویر
              </div>
              <h1>گالری تصاویر و کلیپ‌های مدرسه</h1>
              <p>
                عکس‌ها و کلیپ‌های منتشرشده توسط مدیر سایت این‌جا با بارگذاری
                تدریجی نمایش داده می‌شوند تا صفحه سریع‌تر باز شود
              </p>
            </div>
            <div className="exams-hero-actions">
              <Link to="/login?role=admin" className="btn btn--primary btn--sm">
                <Camera size={16} />
                افزودن عکس (مدیر)
              </Link>
              <Link to="/" className="btn btn--ghost btn--sm">
                صفحه اصلی
                <ArrowLeft size={15} />
              </Link>
            </div>
          </div>

          <div className="exam-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {(['all', 'image', 'video'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`btn btn--sm ${filter === item ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => setFilter(item)}
                >
                  {item === 'all'
                    ? 'همه'
                    : item === 'image'
                      ? 'عکس‌ها'
                      : 'کلیپ‌ها'}
                </button>
              ))}
              <span className="soft-chip" style={{ alignSelf: 'center' }}>
                {filtered.length.toLocaleString('fa-IR')} مورد
              </span>
            </div>
          </div>

          {filtered.length === 0 && (
            <div className="empty-state">
              <Images size={28} />
              <strong>هنوز عکس یا کلیپی منتشر نشده است</strong>
            </div>
          )}

          <div className="gallery-masonry">
            {filtered.map((item) => (
              <figure
                key={item.id}
                className={`gallery-card gallery-card--${item.kind} gallery-masonry-item`}
              >
                <div className="gallery-media">
                  {item.kind === 'image' ? (
                    <button
                      type="button"
                      className="gallery-thumb-btn"
                      onClick={() => setLightbox(item)}
                      aria-label="نمایش بزرگ عکس"
                    >
                      <LazyImage src={item.src} alt={item.caption || 'عکس مدرسه'} />
                    </button>
                  ) : (
                    <video
                      src={item.src}
                      controls
                      preload="metadata"
                      playsInline
                      aria-label={item.caption || 'کلیپ مدرسه'}
                    />
                  )}
                  <span className="gallery-kind">
                    {item.kind === 'image' ? (
                      <Images size={14} />
                    ) : (
                      <Play size={14} />
                    )}
                    {item.kind === 'image' ? 'عکس' : 'کلیپ'}
                  </span>
                </div>
                {(item.caption || item.date) && (
                  <figcaption>
                    {item.caption && <strong>{item.caption}</strong>}
                    <small>{item.date}</small>
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />

      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightbox(null)}
            aria-label="بستن"
          >
            <X size={22} />
          </button>
          <img
            src={lightbox.src}
            alt={lightbox.caption || 'عکس مدرسه'}
            onClick={(event) => event.stopPropagation()}
          />
          {lightbox.caption && (
            <div className="lightbox-caption">{lightbox.caption}</div>
          )}
        </div>
      )}
    </div>
  );
}
