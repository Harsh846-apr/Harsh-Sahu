import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  deleteDoc,
  query,
  where
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Habit, Achievement, UserProfile, AppSettings, TodoItem } from '../types';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Standard defaults
const DEFAULT_PROFILE: UserProfile = {
  id: 'guest',
  displayName: 'Guest Explorer',
  email: 'guest@track.io',
  photoUrl: '',
  level: 1,
  xp: 0,
  isGuest: true,
};

const DEFAULT_SETTINGS = {
  theme: 'light' as const,
  dailyFocusHabitId: '',
  enableNotifications: true,
  reminderTime: '08:00',
};

// Listen for Auth changes and trigger custom callbacks
export const subscribeToAuth = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Sign-In with Google using Popup
export const signInWithGoogle = async (): Promise<User> => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Check if user document already exists in Firestore users collection
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      // First-time sign-in, seed initial profile
      const initialProfile: UserProfile = {
        id: user.uid,
        displayName: user.displayName || 'Google Explorer',
        email: user.email || '',
        photoUrl: user.photoURL || '',
        level: 1,
        xp: 0,
        isGuest: false,
      };
      await setDoc(userRef, initialProfile);
      
      // Seed initial settings document too
      const settingsRef = doc(db, 'users', user.uid, 'settings', 'config');
      await setDoc(settingsRef, DEFAULT_SETTINGS);
    }
    return user;
  } catch (error) {
    console.error('Firebase Auth Sign-In Error:', error);
    throw error;
  }
};

export const signOutUser = async (): Promise<void> => {
  await signOut(auth);
};

// --- FIRESTORE PERSISTENCE SYNC HELPERS ---

// 1. Profile Sync
export const syncGetProfile = async (uid: string): Promise<UserProfile> => {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (snap.exists()) {
    return snap.data() as UserProfile;
  }
  return {
    id: uid,
    displayName: auth.currentUser?.displayName || 'Explore User',
    email: auth.currentUser?.email || '',
    photoUrl: auth.currentUser?.photoURL || '',
    level: 1,
    xp: 0,
    isGuest: false,
  };
};

export const syncSaveProfile = async (uid: string, profile: UserProfile): Promise<void> => {
  const userRef = doc(db, 'users', uid);
  await setDoc(userRef, profile, { merge: true });
};

// 2. Habits Sync
export const syncGetHabits = async (uid: string): Promise<Habit[]> => {
  const colRef = collection(db, 'users', uid, 'habits');
  const snap = await getDocs(colRef);
  const list: Habit[] = [];
  snap.forEach((d) => {
    list.push(d.data() as Habit);
  });
  return list;
};

export const syncSaveHabit = async (uid: string, habit: Habit): Promise<void> => {
  const docRef = doc(db, 'users', uid, 'habits', habit.id);
  await setDoc(docRef, habit, { merge: true });
};

export const syncDeleteHabit = async (uid: string, habitId: string): Promise<void> => {
  const docRef = doc(db, 'users', uid, 'habits', habitId);
  await deleteDoc(docRef);
};

// 3. Todos Sync
export const syncGetTodos = async (uid: string): Promise<TodoItem[]> => {
  const colRef = collection(db, 'users', uid, 'todos');
  const snap = await getDocs(colRef);
  const list: TodoItem[] = [];
  snap.forEach((d) => {
    list.push(d.data() as TodoItem);
  });
  return list;
};

export const syncSaveTodo = async (uid: string, todo: TodoItem): Promise<void> => {
  const docRef = doc(db, 'users', uid, 'todos', todo.id);
  await setDoc(docRef, todo, { merge: true });
};

export const syncDeleteTodo = async (uid: string, todoId: string): Promise<void> => {
  const docRef = doc(db, 'users', uid, 'todos', todoId);
  await deleteDoc(docRef);
};

// 4. Settings Sync
export const syncGetSettings = async (uid: string): Promise<AppSettings> => {
  const docRef = doc(db, 'users', uid, 'settings', 'config');
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return snap.data() as AppSettings;
  }
  return DEFAULT_SETTINGS;
};

export const syncSaveSettings = async (uid: string, settings: Partial<AppSettings>): Promise<void> => {
  const docRef = doc(db, 'users', uid, 'settings', 'config');
  await setDoc(docRef, settings, { merge: true });
};

// 5. Achievements Sync
export const syncGetAchievements = async (uid: string): Promise<Achievement[]> => {
  const colRef = collection(db, 'users', uid, 'achievements');
  const snap = await getDocs(colRef);
  const list: Achievement[] = [];
  snap.forEach((d) => {
    list.push(d.data() as Achievement);
  });
  return list;
};

export const syncSaveAchievements = async (uid: string, achievements: Achievement[]): Promise<void> => {
  for (const ach of achievements) {
    const docRef = doc(db, 'users', uid, 'achievements', ach.id);
    await setDoc(docRef, ach, { merge: true });
  }
};
