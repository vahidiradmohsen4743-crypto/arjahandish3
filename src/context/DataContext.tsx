import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createSeedData } from '../data/seed';
import type {
  Announcement,
  AttendanceInput,
  ExamKind,
  ExamSample,
  Grade,
  GradeInput,
  MediaItem,
  MediaKind,
  SchoolData,
  Teacher,
  Term,
} from '../types';
import {
  loadStoredMedia,
  removeStoredMedia,
  storeMedia,
  type StoredMedia,
} from '../lib/mediaStore';
import {
  loadStoredExams,
  removeStoredExam,
  storeExam,
  type StoredExam,
} from '../lib/examStore';

const DATA_KEY = 'arja-andish-data-v1';
const DATA_VERSION = 1;

interface DataContextValue {
  data: SchoolData;
  upsertGrade: (input: GradeInput) => 'added' | 'updated';
  upsertGrades: (inputs: GradeInput[]) => { added: number; updated: number };
  deleteGrade: (id: string) => void;
  saveAttendance: (records: AttendanceInput[]) => { added: number; updated: number };
  deleteAttendance: (id: string) => void;
  addTeacher: (input: Omit<Teacher, 'id'>) => string;
  deleteTeacher: (id: string) => void;
  setStudentPhoto: (studentId: string, photo: string | null) => void;
  setTeacherPhoto: (teacherId: string, photo: string | null) => void;
  media: MediaItem[];
  addMedia: (input: { file: File; kind: MediaKind; caption: string }) => Promise<MediaItem>;
  deleteMedia: (id: string) => Promise<void>;
  exams: ExamSample[];
  addExam: (input: {
    file: File;
    title: string;
    subjectId: string;
    classId: string;
    kind: ExamKind;
    term: Term;
    note: string;
    uploaderId: string;
    uploaderName: string;
  }) => Promise<ExamSample>;
  deleteExam: (id: string) => Promise<void>;
  addAnnouncement: (input: Omit<Announcement, 'id'>) => string;
  deleteAnnouncement: (id: string) => void;
  togglePinned: (id: string) => void;
  resetData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

interface StoredData {
  version: number;
  data: SchoolData;
}

function loadInitialData(): SchoolData {
  try {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredData>;
      if (
        parsed.version === DATA_VERSION &&
        parsed.data &&
        Array.isArray(parsed.data.students) &&
        Array.isArray(parsed.data.grades) &&
        Array.isArray(parsed.data.attendance) &&
        Array.isArray(parsed.data.announcements)
      ) {
        return parsed.data;
      }
    }
  } catch {
    // Fall back to fresh demo data when storage is empty or unreadable.
  }
  return createSeedData();
}

function makeGrade(input: GradeInput, updatedAt: string): Grade {
  return {
    id: `g-${input.studentId}-${input.subjectId}-${input.term}`,
    ...input,
    updatedAt,
  };
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SchoolData>(loadInitialData);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [exams, setExams] = useState<ExamSample[]>([]);

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    loadStoredMedia()
      .then((stored) => {
        if (!active) return;
        const items: MediaItem[] = stored.map((item) => {
          const src = URL.createObjectURL(item.blob);
          created.push(src);
          return {
            id: item.id,
            kind: item.kind,
            caption: item.caption,
            date: item.date,
            src,
            name: item.name,
            size: item.size,
            mime: item.mime,
          };
        });
        setMedia(items);
      })
      .catch(() => {
        // Storage unavailable: the gallery stays empty.
      });
    return () => {
      active = false;
      created.forEach((src) => URL.revokeObjectURL(src));
    };
  }, []);

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    loadStoredExams()
      .then((stored) => {
        if (!active) return;
        const items: ExamSample[] = stored.map((item) => {
          const src = URL.createObjectURL(item.blob);
          created.push(src);
          return {
            id: item.id,
            title: item.title,
            subjectId: item.subjectId,
            classId: item.classId,
            kind: item.kind,
            term: item.term,
            note: item.note,
            uploaderId: item.uploaderId,
            uploaderName: item.uploaderName,
            date: item.date,
            src,
            fileName: item.fileName,
            size: item.size,
            mime: item.mime,
          };
        });
        setExams(items);
      })
      .catch(() => {
        // Storage unavailable: the exam bank stays empty.
      });
    return () => {
      active = false;
      created.forEach((src) => URL.revokeObjectURL(src));
    };
  }, []);

  useEffect(() => {
    try {
      const payload: StoredData = { version: DATA_VERSION, data };
      window.localStorage.setItem(DATA_KEY, JSON.stringify(payload));
    } catch {
      // When storage is full or blocked, the current tab keeps working.
    }
  }, [data]);

  const upsertGrade = useCallback(
    (input: GradeInput): 'added' | 'updated' => {
      const id = `g-${input.studentId}-${input.subjectId}-${input.term}`;
      const exists = data.grades.some((grade) => grade.id === id);
      const next = makeGrade(input, new Date().toISOString());
      setData((prev) => ({
        ...prev,
        grades: prev.grades.some((grade) => grade.id === id)
          ? prev.grades.map((grade) => (grade.id === id ? next : grade))
          : [...prev.grades, next],
      }));
      return exists ? 'updated' : 'added';
    },
    [data.grades],
  );

  const upsertGrades = useCallback(
    (inputs: GradeInput[]): { added: number; updated: number } => {
      const existingIds = new Set(data.grades.map((grade) => grade.id));
      let added = 0;
      let updated = 0;
      const incoming = new Map<string, Grade>();
      inputs.forEach((input, index) => {
        const grade = makeGrade(input, new Date(Date.now() + index).toISOString());
        if (existingIds.has(grade.id)) updated += 1;
        else added += 1;
        existingIds.add(grade.id);
        incoming.set(grade.id, grade);
      });
      if (incoming.size === 0) return { added: 0, updated: 0 };

      setData((prev) => {
        const nextGrades = prev.grades.map((grade) => incoming.get(grade.id) ?? grade);
        incoming.forEach((grade) => {
          if (!prev.grades.some((item) => item.id === grade.id)) nextGrades.push(grade);
        });
        return { ...prev, grades: nextGrades };
      });
      return { added, updated };
    },
    [data.grades],
  );

  const deleteGrade = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      grades: prev.grades.filter((grade) => grade.id !== id),
    }));
  }, []);

  const saveAttendance = useCallback(
    (records: AttendanceInput[]): { added: number; updated: number } => {
      const existingIds = new Set(data.attendance.map((record) => record.id));
      let added = 0;
      let updated = 0;
      const incoming = new Map<string, AttendanceInput & { id: string }>();
      records.forEach((record) => {
        const id = `a-${record.studentId}-${record.date}`;
        if (existingIds.has(id)) updated += 1;
        else added += 1;
        existingIds.add(id);
        incoming.set(id, { ...record, id, note: record.note?.trim() ?? '' });
      });
      if (incoming.size === 0) return { added: 0, updated: 0 };

      setData((prev) => {
        const nextRecords = prev.attendance.map(
          (record) => incoming.get(record.id) ?? record,
        );
        incoming.forEach((record) => {
          if (!prev.attendance.some((item) => item.id === record.id)) {
            nextRecords.push(record);
          }
        });
        return { ...prev, attendance: nextRecords };
      });
      return { added, updated };
    },
    [data.attendance],
  );

  const deleteAttendance = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      attendance: prev.attendance.filter((record) => record.id !== id),
    }));
  }, []);

  const addTeacher = useCallback((input: Omit<Teacher, 'id'>): string => {
    const id = `t-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      teachers: [...prev.teachers, { ...input, id }],
    }));
    return id;
  }, []);

  const deleteTeacher = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((teacher) => teacher.id !== id),
    }));
  }, []);

  const setStudentPhoto = useCallback(
    (studentId: string, photo: string | null) => {
      setData((prev) => ({
        ...prev,
        students: prev.students.map((student) =>
          student.id === studentId
            ? { ...student, photo: photo ?? undefined }
            : student,
        ),
      }));
    },
    [],
  );

  const setTeacherPhoto = useCallback(
    (teacherId: string, photo: string | null) => {
      setData((prev) => ({
        ...prev,
        teachers: prev.teachers.map((teacher) =>
          teacher.id === teacherId
            ? { ...teacher, photo: photo ?? undefined }
            : teacher,
        ),
      }));
    },
    [],
  );

  const addMedia = useCallback(
    async ({
      file,
      kind,
      caption,
    }: {
      file: File;
      kind: MediaKind;
      caption: string;
    }): Promise<MediaItem> => {
      const id = `m-${Date.now()}`;
      const mime = file.type || (kind === 'image' ? 'image/png' : 'video/mp4');
      const stored: StoredMedia = {
        id,
        kind,
        caption,
        date: new Date().toISOString().slice(0, 10),
        name: file.name,
        size: file.size,
        mime,
        blob: file,
      };
      await storeMedia(stored);
      const item: MediaItem = {
        id,
        kind,
        caption,
        date: stored.date,
        src: URL.createObjectURL(file),
        name: stored.name,
        size: stored.size,
        mime,
      };
      setMedia((prev) => [item, ...prev]);
      return item;
    },
    [],
  );

  const deleteMedia = useCallback(async (id: string) => {
    await removeStoredMedia(id);
    setMedia((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.src);
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const addExam = useCallback(
    async ({
      file,
      title,
      subjectId,
      classId,
      kind,
      term,
      note,
      uploaderId,
      uploaderName,
    }: {
      file: File;
      title: string;
      subjectId: string;
      classId: string;
      kind: ExamKind;
      term: Term;
      note: string;
      uploaderId: string;
      uploaderName: string;
    }): Promise<ExamSample> => {
      const id = `e-${Date.now()}`;
      const mime = file.type || 'application/octet-stream';
      const stored: StoredExam = {
        id,
        title,
        subjectId,
        classId,
        kind,
        term,
        note,
        uploaderId,
        uploaderName,
        date: new Date().toISOString().slice(0, 10),
        fileName: file.name,
        size: file.size,
        mime,
        blob: file,
      };
      await storeExam(stored);
      const item: ExamSample = {
        id,
        title,
        subjectId,
        classId,
        kind,
        term,
        note,
        uploaderId,
        uploaderName,
        date: stored.date,
        src: URL.createObjectURL(file),
        fileName: stored.fileName,
        size: stored.size,
        mime,
      };
      setExams((prev) => [item, ...prev]);
      return item;
    },
    [],
  );

  const deleteExam = useCallback(async (id: string) => {
    await removeStoredExam(id);
    setExams((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.src);
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const addAnnouncement = useCallback((input: Omit<Announcement, 'id'>): string => {
    const id = `n-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      announcements: [{ ...input, id }, ...prev.announcements],
    }));
    return id;
  }, []);

  const deleteAnnouncement = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((item) => item.id !== id),
    }));
  }, []);

  const togglePinned = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item,
      ),
    }));
  }, []);

  const resetData = useCallback(() => {
    setData(createSeedData());
  }, []);

  const value = useMemo(
    () => ({
      data,
      upsertGrade,
      upsertGrades,
      deleteGrade,
      saveAttendance,
      deleteAttendance,
      addTeacher,
      deleteTeacher,
      setStudentPhoto,
      setTeacherPhoto,
      media,
      addMedia,
      deleteMedia,
      exams,
      addExam,
      deleteExam,
      addAnnouncement,
      deleteAnnouncement,
      togglePinned,
      resetData,
    }),
    [
      data,
      upsertGrade,
      upsertGrades,
      deleteGrade,
      saveAttendance,
      deleteAttendance,
      addTeacher,
      deleteTeacher,
      setStudentPhoto,
      setTeacherPhoto,
      media,
      addMedia,
      deleteMedia,
      exams,
      addExam,
      deleteExam,
      addAnnouncement,
      deleteAnnouncement,
      togglePinned,
      resetData,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used inside DataProvider');
  return context;
}
