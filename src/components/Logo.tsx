import { useId } from 'react';
import { SCHOOL } from '../data/seed';

interface LogoProps {
  tone?: 'dark' | 'light';
  compact?: boolean;
}

const BADGE = '#2b2e8c';

/** گلبرگ‌های صدف/نیلوفر مرکز نشان: زاویه نسبت به بالا و طول گلبرگ */
const PETALS: Array<{ a: number; l: number }> = [
  { a: 64, l: 29 },
  { a: -64, l: 29 },
  { a: 48, l: 35 },
  { a: -48, l: 35 },
  { a: 32, l: 40 },
  { a: -32, l: 40 },
  { a: 16, l: 43.5 },
  { a: -16, l: 43.5 },
  { a: 0, l: 45 },
];

function petalPath(l: number): string {
  const tip = 132 - l;
  const mid = tip + l * 0.38;
  const w = (l / 45) * 10;
  return `M 100 136 C ${100 - w} 129, ${100 - w - 1} ${mid.toFixed(1)}, 100 ${tip.toFixed(1)} C ${100 + w + 1} ${mid.toFixed(1)}, ${100 + w} 129, 100 136 Z`;
}

function bookLeft(i: number): string {
  const s = i * 4;
  return `M 99 ${131 + s} C 88 ${127 + s}, 75 ${123 + s}, 62 ${123 + s} L 61 ${127 + s} C 74 ${128 + s}, 87 ${132 + s}, 99 ${137 + s} Z`;
}

function bookRight(i: number): string {
  const s = i * 4;
  return `M 101 ${131 + s} C 112 ${127 + s}, 125 ${123 + s}, 138 ${123 + s} L 139 ${127 + s} C 126 ${128 + s}, 113 ${132 + s}, 101 ${137 + s} Z`;
}

/** نشان مدرسه: نشان دایره‌ای سرمه‌ای با صدف، کتاب و هلال */
export function SchoolEmblem({ className = 'brand-mark' }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clip = `emblem-clip-${uid}`;
  const topArc = `emblem-top-${uid}`;
  const bottomArc = `emblem-bottom-${uid}`;
  const font = 'Vazirmatn, Tahoma, sans-serif';

  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      role="img"
      aria-label="نشان دبیرستان دخترانه ارجح اندیش ۳"
    >
      <defs>
        <clipPath id={clip}>
          <circle cx="100" cy="100" r="98" />
        </clipPath>
        <path id={topArc} d="M 34.8 66.4 A 74 74 0 0 1 165.2 66.4" fill="none" />
        <path id={bottomArc} d="M 33.5 137.4 A 75 75 0 0 0 166.5 137.4" fill="none" />
      </defs>

      <g clipPath={`url(#${clip})`}>
        <circle cx="100" cy="100" r="98" fill={BADGE} />
        <circle cx="100" cy="100" r="95" fill="none" stroke="#ffffff" strokeWidth="1.2" />

        {/* نوار سفید پایین نشان */}
        <path
          d="M 10 100 A 90 90 0 0 0 190 100 L 158.5 100 A 58.5 58.5 0 0 1 41.5 100 Z"
          fill="#ffffff"
        />

        {/* دو سر روبان در چپ و راست */}
        <path d="M 0 90 H 32 V 110 H 0 L 10 100 Z" fill="#ffffff" />
        <path d="M 200 90 H 168 V 110 H 200 L 190 100 Z" fill="#ffffff" />

        {/* نوشته‌های بالای نشان */}
        <text
          fill="#ffffff"
          fontSize="15.5"
          fontWeight="800"
          fontFamily={font}
          textAnchor="middle"
        >
          <textPath href={`#${topArc}`} startOffset="50%">
            مدرسه دخترانه ارجح اندیش
          </textPath>
        </text>

        {/* نوشتهٔ پایین نشان */}
        <text
          fill={BADGE}
          fontSize="14.5"
          fontWeight="800"
          fontFamily={font}
          textAnchor="middle"
        >
          <textPath href={`#${bottomArc}`} startOffset="50%">
            دبیرستان متوسطه دوم دخترانه
          </textPath>
        </text>

        {/* دایرهٔ مرکزی */}
        <circle cx="100" cy="100" r="59.5" fill={BADGE} stroke="#ffffff" strokeWidth="2.4" />

        {/* صدف / نیلوفر */}
        <g fill="#ffffff" stroke={BADGE} strokeWidth="1.6" strokeLinejoin="round">
          {PETALS.map(({ a, l }) => (
            <path key={a} d={petalPath(l)} transform={`rotate(${a} 100 135)`} />
          ))}
        </g>

        {/* کتاب باز */}
        <g fill="#ffffff">
          {[0, 1, 2].map((i) => (
            <path key={`l${i}`} d={bookLeft(i)} />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={`r${i}`} d={bookRight(i)} />
          ))}
        </g>

        {/* هلال ماه */}
        <circle cx="100" cy="148" r="11" fill="#ffffff" />
        <circle cx="104.5" cy="144.8" r="9.6" fill={BADGE} />
      </g>
    </svg>
  );
}

export function Logo({ tone = 'dark', compact = false }: LogoProps) {
  return (
    <span className={`brand brand--${tone}${compact ? ' brand--compact' : ''}`}>
      <SchoolEmblem />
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
