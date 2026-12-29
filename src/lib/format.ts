import type { AttendanceStatus, Term } from '../types';

const numberFormatter = new Intl.NumberFormat('fa-IR', {
  maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat('fa-IR', {
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  day: 'numeric',
  month: 'long',
});

const weekdayFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  weekday: 'long',
});

export function faNumber(value: number, digits: 'all' | 'integer' = 'all'): string {
  return digits === 'integer'
    ? integerFormatter.format(value)
    : numberFormatter.format(value);
}

export function faFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${numberFormatter.format(Math.round((bytes / (1024 * 1024)) * 10) / 10)} مگابایت`;
  }
  return `${integerFormatter.format(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
}

export function faScore(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return numberFormatter.format(value);
}

export function faPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${integerFormatter.format(Math.round(value))}٪`;
}

function toDate(value: string): Date {
  if (value.includes('T')) return new Date(value);
  return new Date(`${value}T12:00:00`);
}

export function faDate(value: string | Date): string {
  const date = typeof value === 'string' ? toDate(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return dateFormatter.format(date);
}

export function faShortDate(value: string | Date): string {
  const date = typeof value === 'string' ? toDate(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return shortDateFormatter.format(date);
}

export function faWeekday(value: string | Date): string {
  const date = typeof value === 'string' ? toDate(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return weekdayFormatter.format(date);
}

const timeFormatter = new Intl.DateTimeFormat('fa-IR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function faTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return timeFormatter.format(date);
}

export function toIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TERM_LABELS: Record<Term, string> = {
  term1: 'نیمسال اول',
  term2: 'نیمسال دوم',
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: 'حاضر',
  absent: 'غایب',
  late: 'تأخیر',
  excused: 'موجه',
};

export function normalizeDigits(input: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return input.replace(/[۰-۹٠-٩]/g, (char) => {
    const p = persian.indexOf(char);
    if (p !== -1) return String(p);
    return String(arabic.indexOf(char));
  });
}
