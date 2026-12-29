import { SCHOOL } from '../data/seed';

interface LogoProps {
  tone?: 'dark' | 'light';
  compact?: boolean;
}

export function Logo({ tone = 'dark', compact = false }: LogoProps) {
  return (
    <span className={`brand brand--${tone}${compact ? ' brand--compact' : ''}`}>
      <svg className="brand-mark" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="28" fill={tone === 'dark' ? '#0c2f2c' : '#f7f2e8'} />
        <circle
          cx="30"
          cy="30"
          r="23"
          fill="none"
          stroke="#e0a83f"
          strokeWidth="2"
        />
        <path
          d="M21 20c7-5 18-4 20 4 1 6-4 9-9 8 6 0 11 5 9 10-3 8-15 9-22 3"
          fill="none"
          stroke={tone === 'dark' ? '#f7f2e8' : '#0c2f2c'}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="42" cy="42" r="4" fill="#ef6a4b" />
      </svg>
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
