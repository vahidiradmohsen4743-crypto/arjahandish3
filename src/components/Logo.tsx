import { SCHOOL } from '../data/seed';

interface LogoProps {
  tone?: 'dark' | 'light';
  compact?: boolean;
}

/** نشان مدرسه: تصویر اصلی لوگو، بدون هیچ تغییری */
export function Logo({ tone = 'dark', compact = false }: LogoProps) {
  return (
    <span className={`brand brand--${tone}${compact ? ' brand--compact' : ''}`}>
      <img
        className="brand-mark"
        src="/logo-original.png"
        alt="نشان دبیرستان دخترانه ارجح اندیش ۳"
        width={512}
        height={512}
      />
      {!compact && (
        <span className="brand-text">
          <span className="brand-name">
            ارجح اندیش <span className="brand-number">۳</span>
          </span>
          <span className="brand-sub">دبیرستان دخترانه · {SCHOOL.domain}</span>
        </span>
      )}
    </span>
  );
}
