/**
 * Shared Type Definitions for the Habit Tracker Application
 */

export type Priority = 'high' | 'medium' | 'low';

export type Category = 'Health' | 'Work' | 'Personal' | 'Finance' | 'Mind' | 'Social';

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: Category;
  priority: Priority;
  frequency: string; // "daily" or array of days e.g., "['Mon', 'Wed']"
  xpReward: number;
  createdAt: string;
  // Dynamic properties computed on current load
  streak: number;
  completedToday: boolean;
  history: string[]; // List of YYYY-MM-DD completion dates
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string; // Lucide icon identifier
  unlockedAt: string | null;
  xpBonus: number;
  targetCount: number;
  metric: 'habits_completed' | 'streak_active' | 'level_reached';
}

export interface UserProfile {
  id: string;
  email: string | null;
  displayName: string;
  photoUrl: string | null;
  xp: number;
  level: number;
  isGuest: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  enableNotifications: boolean;
  reminderTime: string; // HH:MM format
  focusHabitId?: string | null;
  focusHabitDate?: string | null;
}

export interface DashboardStats {
  totalCompletionRate: number;
  currentStreak: number;
  bestStreak: number;
  completedTodayCount: number;
  totalHabitsCount: number;
}
