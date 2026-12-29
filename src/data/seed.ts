import type {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  Grade,
  Guardian,
  SchoolClass,
  SchoolData,
  SiteSettings,
  Student,
  Subject,
  Teacher,
  Term,
  User,
} from '../types';

export const SCHOOL = {
  name: 'ارجح اندیش ۳',
  fullName: 'دبیرستان دخترانه ارجح اندیش ۳',
  domain: 'arjahandish3.ir',
  email: 'info@arjahandish3.ir',
  phone: '۰۲۱ ۱۲۳۴ ۵۶۷۸',
  address: 'تهران، خیابان دانش، پلاک ۳',
  year: '۱۴۰۵–۱۴۰۶',
};

export const DEMO_USERS: User[] = [
  {
    id: 'u-student',
    username: 'negar',
    password: '12345678',
    role: 'student',
    name: 'نگار احمدی',
    title: 'دانش‌آموز پایه دهم تجربی',
    profileId: 's1',
  },
  {
    id: 'u-teacher',
    username: 'moallem',
    password: '12345678',
    role: 'teacher',
    name: 'دکتر سارا رضایی',
    title: 'دبیر ریاضی و فیزیک',
    profileId: 't1',
  },
  {
    id: 'u-parent',
    username: 'valed',
    password: '12345678',
    role: 'parent',
    name: 'مریم احمدی',
    title: 'ولی دانش‌آموزان',
    profileId: 'p1',
  },
  {
    id: 'u-admin',
    username: 'admin',
    password: '12345678',
    role: 'admin',
    name: 'مدیر',
    title: 'مدیر',
  },
];

export const ROLE_LABELS = {
  student: 'دانش‌آموز',
  teacher: 'دبیر',
  parent: 'ولی',
  admin: 'مدیر',
} as const;

export const ROLE_HOME = {
  student: '/student',
  teacher: '/teacher',
  parent: '/parent',
  admin: '/admin',
} as const;

const classes: SchoolClass[] = [
  { id: 'c10', name: 'دهم تجربی', grade: 'دهم', track: 'علوم تجربی' },
  { id: 'c11', name: 'یازدهم ریاضی', grade: 'یازدهم', track: 'ریاضی و فیزیک' },
  { id: 'c12', name: 'دوازدهم تجربی', grade: 'دوازدهم', track: 'علوم تجربی' },
];

const subjects: Subject[] = [
  { id: 'math', name: 'ریاضی', color: '#0f766e' },
  { id: 'physics', name: 'فیزیک', color: '#e2603f' },
  { id: 'chemistry', name: 'شیمی', color: '#c58b2a' },
  { id: 'biology', name: 'زیست‌شناسی', color: '#3f7d4e' },
  { id: 'persian', name: 'ادبیات فارسی', color: '#334e7a' },
  { id: 'english', name: 'زبان انگلیسی', color: '#3a7ca5' },
  { id: 'arabic', name: 'عربی', color: '#9a5b3d' },
  { id: 'art', name: 'هنر', color: '#8a4f7d' },
];

const teachers: Teacher[] = [
  {
    id: 't1',
    name: 'دکتر سارا رضایی',
    title: 'دبیر ریاضی و فیزیک',
    subjectIds: ['math', 'physics'],
  },
  {
    id: 't2',
    name: 'مریم کاظمی',
    title: 'دبیر شیمی و زیست‌شناسی',
    subjectIds: ['chemistry', 'biology'],
  },
  {
    id: 't3',
    name: 'لیلا حسینی',
    title: 'دبیر ادبیات فارسی و عربی',
    subjectIds: ['persian', 'arabic'],
  },
  {
    id: 't4',
    name: 'شیرین مرادی',
    title: 'دبیر زبان انگلیسی و هنر',
    subjectIds: ['english', 'art'],
  },
];

const guardians: Guardian[] = [
  { id: 'p1', name: 'مریم احمدی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۶۷' },
  { id: 'p2', name: 'زهرا محمدی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۶۸' },
  { id: 'p3', name: 'فاطمه کریمی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۶۹' },
  { id: 'p4', name: 'اعظم رضایی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۰' },
  { id: 'p5', name: 'طاهره موسوی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۱' },
  { id: 'p6', name: 'صدیقه شریفی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۲' },
  { id: 'p7', name: 'معصومه نوری', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۳' },
  { id: 'p8', name: 'رقیه صادقی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۴' },
  { id: 'p9', name: 'سکینه باقری', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۵' },
  { id: 'p10', name: 'اکرم مرادی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۶' },
  { id: 'p11', name: 'نرگس فلاحی', relation: 'مادر', phone: '۰۹۱۲ ۱۲۳ ۴۵۷۷' },
];

const students: Student[] = [
  { id: 's1', name: 'نگار احمدی', classId: 'c10', guardianId: 'p1' },
  { id: 's2', name: 'سارا محمدی', classId: 'c10', guardianId: 'p2' },
  { id: 's3', name: 'یاسمین کریمی', classId: 'c10', guardianId: 'p3' },
  { id: 's4', name: 'هستی رضایی', classId: 'c10', guardianId: 'p4' },
  { id: 's5', name: 'مهسا احمدی', classId: 'c11', guardianId: 'p1' },
  { id: 's6', name: 'النا موسوی', classId: 'c11', guardianId: 'p5' },
  { id: 's7', name: 'کیانا شریفی', classId: 'c11', guardianId: 'p6' },
  { id: 's8', name: 'رها نوری', classId: 'c11', guardianId: 'p7' },
  { id: 's9', name: 'آوا صادقی', classId: 'c12', guardianId: 'p8' },
  { id: 's10', name: 'نیلوفر باقری', classId: 'c12', guardianId: 'p9' },
  { id: 's11', name: 'دنیا مرادی', classId: 'c12', guardianId: 'p10' },
  { id: 's12', name: 'ترانه فلاحی', classId: 'c12', guardianId: 'p11' },
];

const studentBase: Record<string, number> = {
  s1: 18,
  s2: 16.25,
  s3: 15,
  s4: 12.75,
  s5: 17.5,
  s6: 10.5,
  s7: 14.25,
  s8: 19,
  s9: 18.25,
  s10: 11.25,
  s11: 16.75,
  s12: 14.5,
};

const subjectOffset: Record<string, number> = {
  math: 0.5,
  physics: -0.75,
  chemistry: 0.25,
  biology: 1,
  persian: 1.25,
  english: 0.75,
  arabic: -0.5,
  art: 1.5,
};

const subjectTeacher: Record<string, string> = {
  math: 't1',
  physics: 't1',
  chemistry: 't2',
  biology: 't2',
  persian: 't3',
  arabic: 't3',
  english: 't4',
  art: 't4',
};

const term2Subjects = new Set(['math', 'physics', 'persian', 'english', 'art']);

function roundQuarter(value: number): number {
  return Math.round(value * 4) / 4;
}

function clampScore(value: number): number {
  return Math.min(20, Math.max(8, value));
}

function createGrades(): Grade[] {
  const grades: Grade[] = [];
  students.forEach((student, studentIndex) => {
    subjects.forEach((subject, subjectIndex) => {
      const base = studentBase[student.id] ?? 15;
      const offset = subjectOffset[subject.id] ?? 0;
      const wiggle = (((studentIndex * 3 + subjectIndex * 5) % 5) - 2) * 0.25;
      const term1Score = clampScore(roundQuarter(base + offset + wiggle));
      const term1: Term = 'term1';
      grades.push({
        id: `g-${student.id}-${subject.id}-${term1}`,
        studentId: student.id,
        subjectId: subject.id,
        term: term1,
        score: term1Score,
        teacherId: subjectTeacher[subject.id] ?? 't1',
        note: '',
        updatedAt: new Date(
          Date.UTC(2026, 11, 20, 8, 0, 0) + grades.length * 60_000,
        ).toISOString(),
      });

      if (term2Subjects.has(subject.id)) {
        const term2: Term = 'term2';
        const secondWiggle =
          (((studentIndex * 2 + subjectIndex * 3 + 1) % 5) - 1) * 0.25;
        const term2Score = clampScore(
          roundQuarter(base + offset + secondWiggle + 0.25),
        );
        grades.push({
          id: `g-${student.id}-${subject.id}-${term2}`,
          studentId: student.id,
          subjectId: subject.id,
          term: term2,
          score: term2Score,
          teacherId: subjectTeacher[subject.id] ?? 't1',
          note: 'ارزشیابی مستمر',
          updatedAt: new Date(
            Date.UTC(2026, 11, 24, 9, 0, 0) + grades.length * 60_000,
          ).toISOString(),
        });
      }
    });
  });
  return grades;
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function lastSchoolDates(count: number): string[] {
  const dates: string[] = [];
  const cursor = new Date(2026, 11, 24, 12, 0, 0);
  while (dates.length < count) {
    if (cursor.getDay() !== 5) {
      dates.push(formatIsoDate(cursor));
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return dates.reverse();
}

const attendanceExceptions: Record<
  string,
  Partial<Record<number, { status: AttendanceStatus; note?: string }>>
> = {
  s1: {
    4: { status: 'absent', note: 'بیماری' },
    9: { status: 'late', note: 'تأخیر صبحگاهی' },
    15: { status: 'excused', note: 'مرخصی خانواده' },
  },
  s2: {
    3: { status: 'late', note: 'ترافیک' },
    12: { status: 'absent', note: 'بیماری' },
  },
  s3: { 7: { status: 'absent', note: 'سرماخوردگی' } },
  s4: {
    2: { status: 'absent', note: 'بیماری' },
    11: { status: 'absent' },
    16: { status: 'late', note: 'تأخیر صبحگاهی' },
    19: { status: 'excused', note: 'مرخصی خانواده' },
  },
  s5: {
    6: { status: 'excused', note: 'مرخصی خانوادگی' },
    13: { status: 'late', note: 'تأخیر صبحگاهی' },
  },
  s6: {
    1: { status: 'absent', note: 'بیماری' },
    8: { status: 'absent' },
    17: { status: 'absent', note: 'بیماری' },
    20: { status: 'late', note: 'تأخیر صبحگاهی' },
  },
  s7: { 5: { status: 'late', note: 'تأخیر صبحگاهی' } },
  s9: {
    2: { status: 'late', note: 'ترافیک' },
    9: { status: 'excused', note: 'فعالیت پژوهشی' },
  },
  s10: {
    3: { status: 'absent', note: 'بیماری' },
    10: { status: 'absent' },
    14: { status: 'late', note: 'تأخیر صبحگاهی' },
    21: { status: 'absent', note: 'بیماری' },
  },
  s11: {
    6: { status: 'absent', note: 'بیماری' },
    18: { status: 'late', note: 'تأخیر صبحگاهی' },
  },
  s12: {
    2: { status: 'excused', note: 'مسابقه ورزشی' },
    8: { status: 'late', note: 'تأخیر صبحگاهی' },
    15: { status: 'absent', note: 'بیماری' },
  },
};

function createAttendance(): AttendanceRecord[] {
  const dates = lastSchoolDates(24);
  const records: AttendanceRecord[] = [];
  students.forEach((student) => {
    dates.forEach((date, index) => {
      const exception = attendanceExceptions[student.id]?.[index];
      records.push({
        id: `a-${student.id}-${date}`,
        studentId: student.id,
        date,
        status: exception?.status ?? 'present',
        note: exception?.note ?? '',
      });
    });
  });
  return records;
}

const announcements: Announcement[] = [
  {
    id: 'n1',
    title: 'آغاز ثبت‌نام باشگاه‌های زمستانی',
    category: 'باشگاه‌ها',
    date: '2026-12-26',
    pinned: true,
    body: 'ثبت‌نام باشگاه‌های رباتیک، رادیو مدرسه، تصویرسازی دیجیتال و فوتسال از روز شنبه آغاز می‌شود ظرفیت هر باشگاه محدود است و دانش‌آموزان می‌توانند از طریق دفتر آموزش پیگیر ثبت‌نام باشند',
  },
  {
    id: 'n2',
    title: 'برنامه امتحانات نوبت اول',
    category: 'آموزشی',
    date: '2026-12-23',
    pinned: true,
    body: 'جدول امتحانات نوبت اول از امروز در سامانه قابل مشاهده است جلسه‌های امتحان ساعت ۸ صبح آغاز می‌شود همراه داشتن کارت دانش‌آموزی الزامی است',
  },
  {
    id: 'n3',
    title: 'جلسه اولیا و مربیان پایه دوازدهم',
    category: 'خانواده',
    date: '2026-12-20',
    pinned: false,
    body: 'جلسه گفت‌وگو درباره برنامه آمادگی امتحانات نهایی، پنج‌شنبه ساعت ۱۶ در سالن اجتماعات برگزار می‌شود حضور اولیا باعث دلگرمی دانش‌آموزان است',
  },
  {
    id: 'n4',
    title: 'افتخارآفرینی تیم رباتیک مدرسه',
    category: 'دستاوردها',
    date: '2026-12-17',
    pinned: false,
    body: 'تیم رباتیک ارجح اندیش ۳ در مسابقه منطقه‌ای، رتبه دوم بخش طراحی مکانیک را به دست آورد از دانش‌آموزان و مربی محترم خانم مهندس پارسا سپاسگزاریم',
  },
  {
    id: 'n5',
    title: 'هفته پژوهش و نمایشگاه پروژه‌ها',
    category: 'پژوهش',
    date: '2026-12-14',
    pinned: false,
    body: 'پروژه‌های پژوهشی دانش‌آموزان در قالب نمایشگاه و ارائه‌های کوتاه به نمایش گذاشته می‌شود خانواده‌ها می‌توانند روز چهارشنبه از نمایشگاه بازدید کنند',
  },
  {
    id: 'n6',
    title: 'توصیه‌های سلامت در فصل امتحانات',
    category: 'سلامت',
    date: '2026-12-10',
    pinned: false,
    body: 'خواب کافی، تغذیه متعادل و استراحت‌های کوتاه، تمرکز را بیشتر می‌کند کارشناس سلامت مدرسه در طول هفته امتحانات پاسخ‌گوی پرسش‌های دانش‌آموزان است',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  address: 'کرج ماهدشت، خیابان مطهری، نبش کوچه مطهری ۳، دبیرستان دخترانه متوسطه دوم ارجح اندیش',
  phone: '026-37303113',
  managerPhone: '09386259720',
  instagram: 'arjah.andish3',
  workingHours: 'شنبه تا چهارشنبه ۷:۳۰ تا ۱۴:۰۰',
  locationUrl: 'https://balad.ir/p/3nigxpy3pa8WKy',
  email: 'info@arjahandish3.ir',
};

export function createSeedData(): SchoolData {
  return {
    classes: classes.map((item) => ({ ...item })),
    students: students.map((item) => ({ ...item })),
    subjects: subjects.map((item) => ({ ...item })),
    guardians: guardians.map((item) => ({ ...item })),
    teachers: teachers.map((item) => ({ ...item, subjectIds: [...item.subjectIds] })),
    grades: createGrades(),
    attendance: createAttendance(),
    announcements: announcements.map((item) => ({ ...item })),
    siteSettings: { ...DEFAULT_SITE_SETTINGS },
  };
}
