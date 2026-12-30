import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createSeedData, DEFAULT_SITE_SETTINGS } from '../data/seed';
import type {
  Announcement,
  AttendanceInput,
  ExamKind,
  ExamSample,
  Grade,
  GradeInput,
  Guardian,
  MediaItem,
  MediaKind,
  SchoolData,
  SiteSettings,
  Teacher,
  Term,
} from '../types';
import {
  deleteExamItem,
  deleteMediaItem,
  fetchLibrary,
  fetchSchoolData,
  saveSchoolData,
  uploadExam,
  uploadMedia,
} from '../lib/library';

const DATA_KEY = 'arja-andish-data-v1';
const DATA_VERSION = 1;

interface DataContextValue {
  data: SchoolData;
  upsertGrade: (input: GradeInput) => 'added' | 'updated';
  upsertGrades: (inputs: GradeInput[]) => { added: number; updated: number };
  deleteGrade: (id: string) => void;
  saveAttendance: (records: AttendanceInput[]) => { added: number; updated: number };
  deleteAttendance: (id: string) => void;
  updateAttendance: (
    id: string,
    input: { studentId: string; date: string },
  ) => 'updated' | 'conflict' | 'missing';
  addTeacher: (input: Omit<Teacher, 'id'>) => string;
  deleteTeacher: (id: string) => void;
  addStudent: (input: StudentInput) => string;
  updateStudent: (id: string, input: StudentInput) => void;
  deleteStudent: (id: string) => void;
  setStudentPhoto: (studentId: string, photo: string | null) => void;
  setTeacherPhoto: (teacherId: string, photo: string | null) => void;
  updateSiteSettings: (settings: Partial<SiteSettings>) => void;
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

export interface StudentInput {
  name: string;
  classId: string;
  guardianId?: string;
  guardianName?: string;
  guardianRelation?: string;
  guardianPhone?: string;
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
        if (!parsed.data.siteSettings) {
          parsed.data.siteSettings = { ...DEFAULT_SITE_SETTINGS };
        }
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
  const cloudReadyRef = useRef(false);
  const cloudLoadingRef = useRef(false);
  const savingRef = useRef(false);
  const pendingSaveRef = useRef<SchoolData | null>(null);

  useEffect(() => {
    let active = true;
    cloudLoadingRef.current = true;
    fetchSchoolData()
      .then((remote) => {
        if (!active) return;
        if (remote && typeof remote === 'object') {
          const remoteData = remote as SchoolData;
          if (!remoteData.siteSettings) {
            remoteData.siteSettings = { ...DEFAULT_SITE_SETTINGS };
          } else {
            remoteData.siteSettings = {
              ...DEFAULT_SITE_SETTINGS,
              ...remoteData.siteSettings,
            };
            if (!remoteData.siteSettings.locationUrl) {
              remoteData.siteSettings.locationUrl =
                DEFAULT_SITE_SETTINGS.locationUrl;
            }
          }
          setData(remoteData);
        }
      })
      .catch(() => {
        // Keep local data when the cloud is unavailable.
      })
      .finally(() => {
        if (active) {
          cloudLoadingRef.current = false;
          cloudReadyRef.current = true;
        }
      });
    fetchLibrary()
      .then((library) => {
        if (!active) return;
        setMedia(library.media);
        setExams(library.exams);
      })
      .catch(() => {
        // The online library is unavailable: keep both lists empty.
      });
    return () => {
      active = false;
    };
  }, []);

  // Save one request at a time so an older, slower save can never overwrite a newer change.
  const saveLatest = useCallback(async (payload: SchoolData) => {
    if (savingRef.current) {
      pendingSaveRef.current = payload;
      return;
    }
    savingRef.current = true;
    let next: SchoolData | null = payload;
    while (next) {
      pendingSaveRef.current = null;
      try {
        await saveSchoolData(next);
      } catch {
        // Ignore cloud save errors.
      }
      next = pendingSaveRef.current;
    }
    savingRef.current = false;
  }, []);

  useEffect(() => {
    if (!cloudReadyRef.current || cloudLoadingRef.current) return;
    const timer = window.setTimeout(() => {
      void saveLatest(data);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [data, saveLatest]);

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

  const updateAttendance = useCallback(
    (
      id: string,
      input: { studentId: string; date: string },
    ): 'updated' | 'conflict' | 'missing' => {
      const record = data.attendance.find((item) => item.id === id);
      if (!record) return 'missing';
      const nextId = `a-${input.studentId}-${input.date}`;
      if (data.attendance.some((item) => item.id === nextId && item.id !== id)) {
        return 'conflict';
      }
      setData((prev) => ({
        ...prev,
        attendance: prev.attendance.map((item) =>
          item.id === id
            ? { ...item, id: nextId, studentId: input.studentId, date: input.date }
            : item,
        ),
      }));
      return 'updated';
    },
    [data.attendance],
  );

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

  const addStudent = useCallback((input: StudentInput): string => {
    const id = `s-${Date.now()}`;
    setData((prev) => {
      let guardians = prev.guardians;
      let guardianId = input.guardianId ?? '';
      const newGuardianName = (input.guardianName ?? '').trim();
      if (!guardians.some((item) => item.id === guardianId) && newGuardianName) {
        const guardian: Guardian = {
          id: `p-${Date.now()}`,
          name: newGuardianName,
          relation: (input.guardianRelation ?? '').trim() || 'ولی',
          phone: (input.guardianPhone ?? '').trim(),
        };
        guardians = [...guardians, guardian];
        guardianId = guardian.id;
      }
      return {
        ...prev,
        guardians,
        students: [
          ...prev.students,
          { id, name: input.name.trim(), classId: input.classId, guardianId },
        ],
      };
    });
    return id;
  }, []);

  const updateStudent = useCallback((id: string, input: StudentInput) => {
    setData((prev) => {
      let guardians = prev.guardians;
      let guardianId = input.guardianId ?? '';
      const newGuardianName = (input.guardianName ?? '').trim();
      if (!guardians.some((item) => item.id === guardianId) && newGuardianName) {
        const guardian: Guardian = {
          id: `p-${Date.now()}`,
          name: newGuardianName,
          relation: (input.guardianRelation ?? '').trim() || 'ولی',
          phone: (input.guardianPhone ?? '').trim(),
        };
        guardians = [...guardians, guardian];
        guardianId = guardian.id;
      } else if (!guardianId) {
        const current = prev.students.find((item) => item.id === id);
        guardianId = current?.guardianId ?? '';
      }
      return {
        ...prev,
        guardians,
        students: prev.students.map((student) =>
          student.id === id
            ? { ...student, name: input.name.trim(), classId: input.classId, guardianId }
            : student,
        ),
      };
    });
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((student) => student.id !== id),
      grades: prev.grades.filter((grade) => grade.studentId !== id),
      attendance: prev.attendance.filter((record) => record.studentId !== id),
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

  const updateSiteSettings = useCallback(
    (settings: Partial<SiteSettings>) => {
      setData((prev) => ({
        ...prev,
        siteSettings: { ...prev.siteSettings, ...settings },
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
      const item = await uploadMedia({ file, kind, caption: caption.trim() });
      setMedia((prev) => [item, ...prev.filter((existing) => existing.id !== item.id)]);
      return item;
    },
    [],
  );

  const deleteMedia = useCallback(async (id: string) => {
    await deleteMediaItem(id);
    setMedia((prev) => prev.filter((item) => item.id !== id));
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
      const item = await uploadExam({
        file,
        title,
        subjectId,
        classId,
        kind,
        term,
        note,
        uploaderId,
        uploaderName,
      });
      setExams((prev) => [item, ...prev.filter((existing) => existing.id !== item.id)]);
      return item;
    },
    [],
  );

  const deleteExam = useCallback(async (id: string) => {
    await deleteExamItem(id);
    setExams((prev) => prev.filter((item) => item.id !== id));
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
      updateAttendance,
      addTeacher,
      deleteTeacher,
      addStudent,
      updateStudent,
      deleteStudent,
      setStudentPhoto,
      setTeacherPhoto,
      updateSiteSettings,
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
      updateAttendance,
      addTeacher,
      deleteTeacher,
      addStudent,
      updateStudent,
      deleteStudent,
      setStudentPhoto,
      setTeacherPhoto,
      updateSiteSettings,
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
