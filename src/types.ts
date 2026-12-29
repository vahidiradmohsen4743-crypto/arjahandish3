export type Role = 'student' | 'teacher' | 'parent' | 'admin';
export type Term = 'term1' | 'term2';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface Guardian {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface Teacher {
  id: string;
  name: string;
  title: string;
  subjectIds: string[];
  photo?: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: string;
  track: string;
}

export interface Student {
  id: string;
  name: string;
  classId: string;
  guardianId: string;
  photo?: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
}

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  term: Term;
  score: number;
  teacherId: string;
  note: string;
  updatedAt: string;
}

export type GradeInput = Pick<
  Grade,
  'studentId' | 'subjectId' | 'term' | 'score' | 'teacherId' | 'note'
>;

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  note?: string;
}

export type AttendanceInput = Pick<
  AttendanceRecord,
  'studentId' | 'date' | 'status' | 'note'
>;

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: string;
  date: string;
  pinned: boolean;
}

export type ExamKind = 'sample' | 'exam';

export interface ExamSample {
  id: string;
  title: string;
  subjectId: string;
  classId: string;
  kind: ExamKind;
  term: Term;
  note: string;
  uploaderId: string;
  uploaderName: string;
  date: string;
  src: string;
  fileName: string;
  size: number;
  mime: string;
}

export type MediaKind = 'image' | 'video';

export interface MediaItem {
  id: string;
  kind: MediaKind;
  caption: string;
  date: string;
  src: string;
  name: string;
  size: number;
  mime: string;
}

export interface BlogArticleSummary {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  authorId: string;
  authorName: string;
  date: string;
  src: string;
  imageName: string;
  size: number;
  mime: string;
}

export interface BlogArticle extends BlogArticleSummary {
  content: string;
  authorId: string;
}

export interface User {
  id: string;
  username: string;
  password?: string;
  role: Role;
  name: string;
  title: string;
  profileId?: string;
}

export interface SiteSettings {
  address: string;
  phone: string;
  managerPhone: string;
  instagram: string;
  workingHours: string;
  locationUrl: string;
  email: string;
}

export interface SchoolData {
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
  guardians: Guardian[];
  teachers: Teacher[];
  grades: Grade[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  siteSettings: SiteSettings;
}
