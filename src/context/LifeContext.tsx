import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  LifePillar,
  LifePillarAspect,
  LifePillarItem,
  LifeTask,
  PersonalProfile,
} from '../types/finance';
import { useFinance } from './FinanceContext';

const TASKS_STORAGE_KEY = 'meridian_life_tasks_v1';
const PILLARS_STORAGE_KEY = 'meridian_life_pillars_v1';
const PROFILE_STORAGE_KEY = 'meridian_personal_profile_v1';

const DEFAULT_PROFILE: PersonalProfile = {
  fullName: 'Patrick Nderu',
  preferredName: 'Patrick',
  tagline: 'Personal Hub',
  location: 'Nairobi, Kenya',
  phone: '',
  birthday: '',
  bloodGroup: '',
  emergencyContact: '',
  vision: 'Build lasting financial freedom, stay physically strong, and keep learning every week.',
};

const DEFAULT_TASKS: LifeTask[] = [
  {
    id: 'task-1',
    title: 'Review December budget & Fuliza repayment plan',
    aspect: 'finance',
    priority: 'high',
    dueDate: '2026-12-15',
    completed: false,
    note: 'Check transport & daily allowance targets before payday.',
  },
  {
    id: 'task-2',
    title: 'Hit 2.5L water intake target today',
    aspect: 'nutrition',
    priority: 'medium',
    completed: false,
  },
  {
    id: 'task-3',
    title: 'Schedule routine dental & eye checkup',
    aspect: 'health',
    priority: 'medium',
    completed: false,
  },
  {
    id: 'task-4',
    title: 'Complete 45-min upper body & core session',
    aspect: 'fitness',
    priority: 'low',
    completed: true,
  },
];

const DEFAULT_PILLARS: Record<LifePillarAspect, LifePillar> = {
  health: {
    id: 'health',
    aspect: 'health',
    metricLabel: 'Sleep last night',
    metricValue: 7.5,
    metricTarget: 8,
    metricUnit: 'hrs',
    secondaryText: 'Weight 72 kg · SHA cover active',
    items: [
      { id: 'h-1', label: '7.5+ hours quality sleep', detail: 'Nightly target', done: true },
      { id: 'h-2', label: 'Morning sunlight & stretch', detail: '10 mins', done: true },
      { id: 'h-3', label: 'Posture & screen eye break', detail: 'Every 60 mins', done: false },
      { id: 'h-4', label: 'Annual checkup scheduled', detail: 'Dental & labs', done: false },
    ],
    notes: '',
  },
  nutrition: {
    id: 'nutrition',
    aspect: 'nutrition',
    metricLabel: 'Water intake today',
    metricValue: 1.8,
    metricTarget: 2.5,
    metricUnit: 'L',
    secondaryText: '2 of 3 balanced meals logged',
    items: [
      { id: 'n-1', label: 'High-protein breakfast', detail: 'Eggs + greens', done: true },
      { id: 'n-2', label: 'Balanced lunch', detail: 'Whole foods', done: true },
      { id: 'n-3', label: 'Light early dinner', detail: 'Before 8 PM', done: false },
      { id: 'n-4', label: 'Zero sugary drinks', detail: 'Daily rule', done: true },
    ],
    notes: '',
  },
  fitness: {
    id: 'fitness',
    aspect: 'fitness',
    metricLabel: 'Weekly workouts',
    metricValue: 3,
    metricTarget: 4,
    metricUnit: 'sessions',
    secondaryText: '5 km run + strength split',
    items: [
      { id: 'f-1', label: 'Upper body strength', detail: '45 mins', done: true },
      { id: 'f-2', label: '5 km outdoor run', detail: 'Cardio', done: true },
      { id: 'f-3', label: 'Lower body & core', detail: '45 mins', done: true },
      { id: 'f-4', label: 'Weekend mobility & walk', detail: '30 mins', done: false },
    ],
    notes: '',
  },
  learning: {
    id: 'learning',
    aspect: 'learning',
    metricLabel: 'Current book & skill',
    metricValue: 45,
    metricTarget: 100,
    metricUnit: '%',
    secondaryText: 'Psychology of Money · 25m focus today',
    items: [
      { id: 'l-1', label: 'Read 20 pages', detail: 'Evening reading', done: true },
      { id: 'l-2', label: '1 technical course lesson', detail: '30 mins', done: false },
      { id: 'l-3', label: 'Summarize 3 key takeaways', detail: 'Weekly review', done: false },
    ],
    notes: '',
  },
  habits: {
    id: 'habits',
    aspect: 'habits',
    metricLabel: 'Active streak',
    metricValue: 5,
    metricTarget: 7,
    metricUnit: 'days',
    secondaryText: 'Morning & evening anchors',
    items: [
      { id: 'hb-1', label: 'Wake before 6:30 AM', detail: 'Morning', done: true },
      { id: 'hb-2', label: '45m deep work block', detail: 'No phone', done: true },
      { id: 'hb-3', label: 'Log daily expenses in Meridian', detail: '2 mins', done: true },
      { id: 'hb-4', label: 'Lights out by 10:30 PM', detail: 'Evening', done: false },
    ],
    notes: '',
  },
};

function loadLocalTasks(): LifeTask[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_TASKS;
  } catch {
    return DEFAULT_TASKS;
  }
}

function loadLocalPillars(): Record<LifePillarAspect, LifePillar> {
  try {
    const raw = localStorage.getItem(PILLARS_STORAGE_KEY);
    if (!raw) return DEFAULT_PILLARS;
    const parsed = JSON.parse(raw) as Partial<Record<LifePillarAspect, LifePillar>>;
    return {
      health: parsed.health ? { ...DEFAULT_PILLARS.health, ...parsed.health } : DEFAULT_PILLARS.health,
      nutrition: parsed.nutrition ? { ...DEFAULT_PILLARS.nutrition, ...parsed.nutrition } : DEFAULT_PILLARS.nutrition,
      fitness: parsed.fitness ? { ...DEFAULT_PILLARS.fitness, ...parsed.fitness } : DEFAULT_PILLARS.fitness,
      learning: parsed.learning ? { ...DEFAULT_PILLARS.learning, ...parsed.learning } : DEFAULT_PILLARS.learning,
      habits: parsed.habits ? { ...DEFAULT_PILLARS.habits, ...parsed.habits } : DEFAULT_PILLARS.habits,
    };
  } catch {
    return DEFAULT_PILLARS;
  }
}

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function sanitizePillar(pillar: LifePillar): LifePillar {
  return {
    id: pillar.aspect,
    aspect: pillar.aspect,
    metricLabel: (pillar.metricLabel || '').slice(0, 60),
    metricValue: Math.max(0, Number(pillar.metricValue) || 0),
    metricTarget: Math.max(0, Number(pillar.metricTarget) || 0),
    metricUnit: (pillar.metricUnit || '').slice(0, 24),
    secondaryText: (pillar.secondaryText || '').slice(0, 120),
    items: (pillar.items || []).slice(0, 12).map((item) => ({
      id: (item.id || `item-${Date.now()}`).slice(0, 64),
      label: (item.label || '').slice(0, 100),
      detail: (item.detail || '').slice(0, 80),
      done: Boolean(item.done),
    })),
    notes: (pillar.notes || '').slice(0, 2000),
  };
}

function loadLocalProfile(): PersonalProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PersonalProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      fullName: (parsed.fullName || DEFAULT_PROFILE.fullName).slice(0, 80),
      preferredName: (parsed.preferredName || DEFAULT_PROFILE.preferredName).slice(0, 40),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function sanitizeProfile(profile: PersonalProfile): PersonalProfile {
  const fullName = (profile.fullName || '').trim().slice(0, 80) || 'Patrick Nderu';
  const preferredName =
    (profile.preferredName || '').trim().slice(0, 40) ||
    fullName.split(/\s+/)[0] ||
    'Patrick';
  return {
    fullName,
    preferredName,
    tagline: (profile.tagline || '').trim().slice(0, 60),
    location: (profile.location || '').trim().slice(0, 80),
    phone: (profile.phone || '').trim().slice(0, 32),
    birthday: (profile.birthday || '').trim().slice(0, 20),
    bloodGroup: (profile.bloodGroup || '').trim().slice(0, 12),
    emergencyContact: (profile.emergencyContact || '').trim().slice(0, 100),
    vision: (profile.vision || '').trim().slice(0, 600),
  };
}

interface LifeContextValue {
  profile: PersonalProfile;
  tasks: LifeTask[];
  pillars: Record<LifePillarAspect, LifePillar>;
  updateProfile: (partial: Partial<PersonalProfile>) => void;
  addTask: (task: Omit<LifeTask, 'id'>) => void;
  toggleTask: (id: string) => void;
  updateTask: (task: LifeTask) => void;
  deleteTask: (id: string) => void;
  updatePillar: (
    aspect: LifePillarAspect,
    updater: (prev: LifePillar) => LifePillar
  ) => void;
  togglePillarItem: (aspect: LifePillarAspect, itemId: string) => void;
  addPillarItem: (aspect: LifePillarAspect, label: string, detail: string) => void;
  deletePillarItem: (aspect: LifePillarAspect, itemId: string) => void;
}

const LifeContext = createContext<LifeContextValue | null>(null);

export function LifeProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useFinance();
  const [profile, setProfile] = useState<PersonalProfile>(loadLocalProfile);
  const [tasks, setTasks] = useState<LifeTask[]>(loadLocalTasks);
  const [pillars, setPillars] = useState<Record<LifePillarAspect, LifePillar>>(
    loadLocalPillars
  );

  // Persist locally
  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore quota
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore quota
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(PILLARS_STORAGE_KEY, JSON.stringify(pillars));
    } catch {
      // Ignore quota
    }
  }, [pillars]);

  // Cloud sync when signed in with verified email
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;

    const tasksQ = query(collection(db, 'users', uid, 'lifeTasks'), limit(200));
    const unsubTasks = onSnapshot(
      tasksQ,
      (snap) => {
        if (snap.empty) return;
        const cloudTasks: LifeTask[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            title: String(raw.title || ''),
            aspect: raw.aspect || 'general',
            priority: raw.priority || 'medium',
            dueDate: raw.dueDate ? String(raw.dueDate) : undefined,
            completed: Boolean(raw.completed),
            note: raw.note ? String(raw.note) : undefined,
          };
        });
        setTasks(cloudTasks);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/lifeTasks`)
    );

    const pillarsQ = query(collection(db, 'users', uid, 'lifePillars'), limit(10));
    const unsubPillars = onSnapshot(
      pillarsQ,
      (snap) => {
        if (snap.empty) return;
        setPillars((prev) => {
          const next = { ...prev };
          snap.docs.forEach((d) => {
            const raw = d.data();
            const aspect = (raw.aspect || d.id) as LifePillarAspect;
            if (aspect in next) {
              next[aspect] = sanitizePillar({
                id: aspect,
                aspect,
                metricLabel: String(raw.metricLabel ?? prev[aspect].metricLabel),
                metricValue: Number(raw.metricValue ?? prev[aspect].metricValue),
                metricTarget: Number(raw.metricTarget ?? prev[aspect].metricTarget),
                metricUnit: String(raw.metricUnit ?? prev[aspect].metricUnit),
                secondaryText: String(raw.secondaryText ?? prev[aspect].secondaryText),
                items: Array.isArray(raw.items) ? (raw.items as LifePillarItem[]) : prev[aspect].items,
                notes: String(raw.notes ?? ''),
              });
            }
          });
          return next;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/lifePillars`)
    );

    const profileDocRef = doc(db, 'users', uid, 'private', 'profile');
    const unsubProfile = onSnapshot(
      profileDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Partial<PersonalProfile>;
        setProfile((prev) =>
          sanitizeProfile({
            ...prev,
            fullName: raw.fullName ?? prev.fullName,
            preferredName: raw.preferredName ?? prev.preferredName,
            tagline: raw.tagline ?? prev.tagline,
            location: raw.location ?? prev.location,
            phone: raw.phone ?? prev.phone,
            birthday: raw.birthday ?? prev.birthday,
            bloodGroup: raw.bloodGroup ?? prev.bloodGroup,
            emergencyContact: raw.emergencyContact ?? prev.emergencyContact,
            vision: raw.vision ?? prev.vision,
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/private/profile`)
    );

    return () => {
      unsubTasks();
      unsubPillars();
      unsubProfile();
    };
  }, [authReady, user?.uid, user?.emailVerified]);

  const writeTaskToCloud = useCallback(
    async (task: LifeTask) => {
      if (!user || !user.emailVerified) return;
      try {
        const { id, ...rest } = task;
        const payload = stripUndefined({
          uid: user.uid,
          title: rest.title.trim().slice(0, 160),
          aspect: rest.aspect,
          priority: rest.priority,
          dueDate: rest.dueDate ? rest.dueDate.slice(0, 20) : undefined,
          completed: Boolean(rest.completed),
          note: rest.note ? rest.note.slice(0, 300) : undefined,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'users', user.uid, 'lifeTasks', id), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/lifeTasks/${task.id}`);
      }
    },
    [user]
  );

  const deleteTaskFromCloud = useCallback(
    async (taskId: string) => {
      if (!user || !user.emailVerified) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'lifeTasks', taskId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/lifeTasks/${taskId}`);
      }
    },
    [user]
  );

  const writePillarToCloud = useCallback(
    async (pillar: LifePillar) => {
      if (!user || !user.emailVerified) return;
      try {
        const clean = sanitizePillar(pillar);
        const { id: _ignore, ...rest } = clean;
        await setDoc(doc(db, 'users', user.uid, 'lifePillars', clean.aspect), {
          ...rest,
          uid: user.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/lifePillars/${pillar.aspect}`);
      }
    },
    [user]
  );

  const addTask = (data: Omit<LifeTask, 'id'>) => {
    const cleanTitle = data.title.trim().slice(0, 160);
    if (!cleanTitle) return;
    const task: LifeTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      aspect: data.aspect,
      priority: data.priority,
      dueDate: data.dueDate ? data.dueDate.slice(0, 20) : undefined,
      completed: Boolean(data.completed),
      note: data.note?.trim() ? data.note.trim().slice(0, 300) : undefined,
    };
    setTasks((prev) => [task, ...prev]);
    writeTaskToCloud(task);
  };

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const updated = { ...t, completed: !t.completed };
        writeTaskToCloud(updated);
        return updated;
      })
    );
  };

  const updateTask = (task: LifeTask) => {
    const clean: LifeTask = {
      ...task,
      title: task.title.trim().slice(0, 160),
      note: task.note?.trim() ? task.note.trim().slice(0, 300) : undefined,
      dueDate: task.dueDate ? task.dueDate.slice(0, 20) : undefined,
    };
    setTasks((prev) => prev.map((t) => (t.id === clean.id ? clean : t)));
    writeTaskToCloud(clean);
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    deleteTaskFromCloud(id);
  };

  const updatePillar = (
    aspect: LifePillarAspect,
    updater: (prev: LifePillar) => LifePillar
  ) => {
    setPillars((prev) => {
      const updated = sanitizePillar(updater(prev[aspect]));
      writePillarToCloud(updated);
      return { ...prev, [aspect]: updated };
    });
  };

  const togglePillarItem = (aspect: LifePillarAspect, itemId: string) => {
    updatePillar(aspect, (curr) => ({
      ...curr,
      items: curr.items.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    }));
  };

  const addPillarItem = (
    aspect: LifePillarAspect,
    label: string,
    detail: string
  ) => {
    const cleanLabel = label.trim().slice(0, 100);
    if (!cleanLabel) return;
    updatePillar(aspect, (curr) => {
      if (curr.items.length >= 12) return curr;
      const newItem: LifePillarItem = {
        id: `pi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label: cleanLabel,
        detail: detail.trim().slice(0, 80) || 'Today',
        done: false,
      };
      return {
        ...curr,
        items: [...curr.items, newItem],
      };
    });
  };

  const deletePillarItem = (aspect: LifePillarAspect, itemId: string) => {
    updatePillar(aspect, (curr) => ({
      ...curr,
      items: curr.items.filter((item) => item.id !== itemId),
    }));
  };

  const writeProfileToCloud = useCallback(
    async (nextProfile: PersonalProfile) => {
      if (!user || !user.emailVerified) return;
      try {
        const clean = sanitizeProfile(nextProfile);
        await setDoc(
          doc(db, 'users', user.uid, 'private', 'profile'),
          stripUndefined({
            uid: user.uid,
            fullName: clean.fullName,
            preferredName: clean.preferredName,
            tagline: clean.tagline || undefined,
            location: clean.location || undefined,
            phone: clean.phone || undefined,
            birthday: clean.birthday || undefined,
            bloodGroup: clean.bloodGroup || undefined,
            emergencyContact: clean.emergencyContact || undefined,
            vision: clean.vision || undefined,
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/profile`);
      }
    },
    [user]
  );

  const updateProfile = (partial: Partial<PersonalProfile>) => {
    setProfile((prev) => {
      const next = sanitizeProfile({ ...prev, ...partial });
      writeProfileToCloud(next);
      return next;
    });
  };

  return (
    <LifeContext.Provider
      value={{
        profile,
        tasks,
        pillars,
        updateProfile,
        addTask,
        toggleTask,
        updateTask,
        deleteTask,
        updatePillar,
        togglePillarItem,
        addPillarItem,
        deletePillarItem,
      }}
    >
      {children}
    </LifeContext.Provider>
  );
}

export function useLife() {
  const ctx = useContext(LifeContext);
  if (!ctx) throw new Error('useLife must be used within a LifeProvider');
  return ctx;
}
