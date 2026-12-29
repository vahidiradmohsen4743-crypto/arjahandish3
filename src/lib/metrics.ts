import type {
  AttendanceRecord,
  Grade,
  SchoolData,
  Student,
  Subject,
  Term,
} from '../types';

export type Tone = 'excellent' | 'good' | 'acceptable' | 'needsWork' | 'muted';

export function findStudent(data: SchoolData, id: string): Student | undefined {
  return data.students.find((item) => item.id === id);
}

export function findSubject(data: SchoolData, id: string): Subject | undefined {
  return data.subjects.find((item) => item.id === id);
}

export function studentGrades(data: SchoolData, studentId: string): Grade[] {
  return data.grades.filter((grade) => grade.studentId === studentId);
}

export function studentAttendance(
  data: SchoolData,
  studentId: string,
): AttendanceRecord[] {
  return data.attendance
    .filter((record) => record.studentId === studentId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function averageOfGrades(grades: Grade[]): number | null {
  if (grades.length === 0) return null;
  return grades.reduce((sum, grade) => sum + grade.score, 0) / grades.length;
}

export function overallAverage(data: SchoolData, studentId: string): number | null {
  return averageOfGrades(studentGrades(data, studentId));
}

export function termAverage(
  data: SchoolData,
  studentId: string,
  term: Term,
): number | null {
  return averageOfGrades(
    studentGrades(data, studentId).filter((grade) => grade.term === term),
  );
}

export interface GradeRow {
  subject: Subject;
  term1?: Grade;
  term2?: Grade;
  latest?: Grade;
}

export function gradeRows(data: SchoolData, studentId: string): GradeRow[] {
  const grades = studentGrades(data, studentId);
  return data.subjects.map((subject) => {
    const term1 = grades.find(
      (grade) => grade.subjectId === subject.id && grade.term === 'term1',
    );
    const term2 = grades.find(
      (grade) => grade.subjectId === subject.id && grade.term === 'term2',
    );
    const latest =
      term2 && term1
        ? term2.updatedAt >= term1.updatedAt
          ? term2
          : term1
        : term2 ?? term1;
    return { subject, term1, term2, latest };
  });
}

export interface AttendanceStats {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number | null;
}

export function attendanceStats(records: AttendanceRecord[]): AttendanceStats {
  const total = records.length;
  const present = records.filter((record) => record.status === 'present').length;
  const absent = records.filter((record) => record.status === 'absent').length;
  const late = records.filter((record) => record.status === 'late').length;
  const excused = records.filter((record) => record.status === 'excused').length;
  return {
    total,
    present,
    absent,
    late,
    excused,
    rate: total === 0 ? null : Math.round(((present + late) / total) * 100),
  };
}

export function studentAttendanceStats(
  data: SchoolData,
  studentId: string,
): AttendanceStats {
  return attendanceStats(studentAttendance(data, studentId));
}

export function classStudents(data: SchoolData, classId: string): Student[] {
  return data.students.filter((student) => student.classId === classId);
}

export function classAverage(data: SchoolData, classId: string): number | null {
  const ids = new Set(classStudents(data, classId).map((student) => student.id));
  const grades = data.grades.filter((grade) => ids.has(grade.studentId));
  return averageOfGrades(grades);
}

export function schoolAverage(data: SchoolData): number | null {
  return averageOfGrades(data.grades);
}

export function schoolAttendanceRate(data: SchoolData): number | null {
  return attendanceStats(data.attendance).rate;
}

export function scoreMeta(score: number | null | undefined): {
  label: string;
  tone: Tone;
} {
  if (score === null || score === undefined) return { label: 'بدون نمره', tone: 'muted' };
  if (score >= 17) return { label: 'عالی', tone: 'excellent' };
  if (score >= 14) return { label: 'خوب', tone: 'good' };
  if (score >= 10) return { label: 'قابل قبول', tone: 'acceptable' };
  return { label: 'نیازمند تلاش', tone: 'needsWork' };
}

export function attendanceTone(status: string): Tone {
  switch (status) {
    case 'present':
      return 'excellent';
    case 'late':
      return 'acceptable';
    case 'excused':
      return 'good';
    default:
      return 'needsWork';
  }
}

export function studentAverageLabel(data: SchoolData, studentId: string): string {
  const average = overallAverage(data, studentId);
  if (average === null) return '—';
  return average.toLocaleString('fa-IR', { maximumFractionDigits: 2 });
}
