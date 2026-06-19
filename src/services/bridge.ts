import { Habit, Achievement, UserProfile, AppSettings, TodoItem } from '../types';

// Declaring pywebview global types for TypeScript
declare global {
  interface Window {
    pywebview?: {
      api: {
        login_google: () => Promise<UserProfile>;
        logout: () => Promise<void>;
        get_profile: () => Promise<UserProfile>;
        get_habits: () => Promise<Habit[]>;
        create_habit: (name: string, description: string, category: string, priority: string, frequency: string) => Promise<Habit>;
        update_habit: (id: string, name: string, description: string, category: string, priority: string, frequency: string) => Promise<Habit>;
        delete_habit: (id: string) => Promise<boolean>;
        toggle_habit_completion: (id: string, date: string) => Promise<{ habit: Habit; xpGained: number; leveledUp: boolean; unlockedAchievements: Achievement[] }>;
        get_achievements: () => Promise<Achievement[]>;
        get_settings: () => Promise<AppSettings>;
        update_settings: (settings: Partial<AppSettings>) => Promise<void>;
        export_data: () => Promise<string>;
        import_data: (jsonString: string) => Promise<boolean>;
        wipe_data: () => Promise<boolean>;
        trigger_notification: (title: string, message: string) => Promise<boolean>;
        get_todos?: () => Promise<TodoItem[]>;
        create_todo?: (todo_id: string, text: string) => Promise<TodoItem>;
        toggle_todo?: (todo_id: string) => Promise<TodoItem>;
        delete_todo?: (todo_id: string) => Promise<boolean>;
      };
    };
  }
}

// Initial Mock Core Data for Web Sandbox Fallback Interface
const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach_first',
    title: 'First Step',
    description: 'Complete your first habit task',
    icon: 'CheckCircle',
    unlockedAt: null,
    xpBonus: 100,
    targetCount: 1,
    metric: 'habits_completed',
  },
  {
    id: 'ach_streak_3',
    title: 'Consistency Starter',
    description: 'Maintain a 3-day active streak',
    icon: 'Zap',
    unlockedAt: null,
    xpBonus: 200,
    targetCount: 3,
    metric: 'streak_active',
  },
  {
    id: 'ach_streak_7',
    title: 'Unstoppable Force',
    description: 'Maintain a 7-day active streak',
    icon: 'Flame',
    unlockedAt: null,
    xpBonus: 500,
    targetCount: 7,
    metric: 'streak_active',
  },
  {
    id: 'ach_lvl_2',
    title: 'Habit Initiate',
    description: 'Reach Character Level 2',
    icon: 'TrendingUp',
    unlockedAt: null,
    xpBonus: 300,
    targetCount: 2,
    metric: 'level_reached',
  },
  {
    id: 'ach_lvl_5',
    title: 'Self-Mastery',
    description: 'Reach Character Level 5',
    icon: 'Award',
    unlockedAt: null,
    xpBonus: 1000,
    targetCount: 5,
    metric: 'level_reached',
  },
];

const DEFAULT_HABITS: Habit[] = [
  {
    id: 'hab_1',
    name: 'Morning Meditation',
    description: '10 minutes of deep breath awareness',
    category: 'Mind',
    priority: 'high',
    frequency: 'daily',
    xpReward: 20,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 5 days ago
    streak: 3,
    completedToday: false,
    history: [
      new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    ],
  },
  {
    id: 'hab_2',
    name: 'Exercise/Gym Routine',
    description: '30-minute strength or heavy cardio session',
    category: 'Health',
    priority: 'high',
    frequency: 'daily',
    xpReward: 35,
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 4 days ago
    streak: 1,
    completedToday: true,
    history: [
      new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      new Date(Date.now()).toISOString().split('T')[0],
    ],
  },
  {
    id: 'hab_3',
    name: 'Read 10 Pages',
    description: 'Keep growing with non-fiction reading',
    category: 'Personal',
    priority: 'medium',
    frequency: 'daily',
    xpReward: 15,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    streak: 0,
    completedToday: false,
    history: [
      new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    ],
  },
];

const DEFAULT_PROFILE: UserProfile = {
  id: 'user_local',
  email: null,
  displayName: 'Offline Pioneer',
  photoUrl: null,
  xp: 125,
  level: 1,
  isGuest: true,
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  enableNotifications: true,
  reminderTime: '08:00',
};

// HELPER FUNCTIONS FOR WEB LOCAL STORAGE SIMULATION
const getLocalStorage = <T>(key: string, defaultValue: T): T => {
  const value = localStorage.getItem(key);
  if (!value) return defaultValue;
  try {
    return JSON.parse(value) as T;
  } catch {
    return defaultValue;
  }
};

const setLocalStorage = <T>(key: string, value: T): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Core LocalStorage Mock Implementation
class WebSandboxService {
  private getHabitsList(): Habit[] {
    return getLocalStorage<Habit[]>('ht_habits', DEFAULT_HABITS);
  }

  private saveHabitsList(habits: Habit[]): void {
    setLocalStorage('ht_habits', habits);
  }

  private getAchievementsList(): Achievement[] {
    return getLocalStorage<Achievement[]>('ht_achievements', DEFAULT_ACHIEVEMENTS);
  }

  private saveAchievementsList(achievements: Achievement[]): void {
    setLocalStorage('ht_achievements', achievements);
  }

  public async get_profile(): Promise<UserProfile> {
    return getLocalStorage<UserProfile>('ht_profile', DEFAULT_PROFILE);
  }

  public async login_google(): Promise<UserProfile> {
    const profile = await this.get_profile();
    const updated: UserProfile = {
      ...profile,
      id: 'google_user_mock',
      email: 'pioneer@gmail.com',
      displayName: 'Google Dev Pioneer',
      photoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150',
      isGuest: false,
    };
    setLocalStorage('ht_profile', updated);
    return updated;
  }

  public async logout(): Promise<void> {
    setLocalStorage('ht_profile', DEFAULT_PROFILE);
  }

  public async get_habits(): Promise<Habit[]> {
    const habits = this.getHabitsList();
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Automatically recalculate completedToday flag based on history
    return habits.map((h) => {
      const completedToday = h.history.includes(todayStr);
      // Let's compute correct streaks based on history dates
      const streak = this.calculateStreak(h.history);
      return { ...h, completedToday, streak };
    });
  }

  private calculateStreak(historyDates: string[]): number {
    if (!historyDates.length) return 0;
    const sorted = [...historyDates].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayStr = today.toISOString().split('T')[0];
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // If the most recent completion is neither today nor yesterday, streak is broken
    const lastDate = sorted[0];
    if (lastDate !== todayStr && lastDate !== yesterdayStr) {
      return 0;
    }

    let streakCount = 0;
    let currentCheck = new Date(lastDate === todayStr ? today : yesterday);

    for (let i = 0; i < sorted.length; i++) {
      const checkStr = currentCheck.toISOString().split('T')[0];
      if (sorted.includes(checkStr)) {
        streakCount++;
        currentCheck.setDate(currentCheck.getDate() - 1);
      } else {
        break;
      }
    }
    return streakCount;
  }

  public async create_habit(name: string, description: string, category: string, priority: string, frequency: string): Promise<Habit> {
    const habits = this.getHabitsList();
    const newHabit: Habit = {
      id: `hab_${Date.now()}`,
      name,
      description,
      category: category as any,
      priority: priority as any,
      frequency,
      xpReward: priority === 'high' ? 30 : priority === 'medium' ? 20 : 10,
      createdAt: new Date().toISOString().split('T')[0],
      streak: 0,
      completedToday: false,
      history: [],
    };
    habits.push(newHabit);
    this.saveHabitsList(habits);
    return newHabit;
  }

  public async update_habit(id: string, name: string, description: string, category: string, priority: string, frequency: string): Promise<Habit> {
    const habits = this.getHabitsList();
    const index = habits.findIndex((h) => h.id === id);
    if (index === -1) throw new Error('Habit not found');
    
    const updated = {
      ...habits[index],
      name,
      description,
      category: category as any,
      priority: priority as any,
      frequency,
      xpReward: priority === 'high' ? 30 : priority === 'medium' ? 20 : 10,
    };
    habits[index] = updated;
    this.saveHabitsList(habits);
    return updated;
  }

  public async delete_habit(id: string): Promise<boolean> {
    const habits = this.getHabitsList();
    const filtered = habits.filter((h) => h.id !== id);
    this.saveHabitsList(filtered);
    return true;
  }

  public async toggle_habit_completion(id: string, date: string): Promise<{ habit: Habit; xpGained: number; leveledUp: boolean; unlockedAchievements: Achievement[] }> {
    const habits = this.getHabitsList();
    const index = habits.findIndex((h) => h.id === id);
    if (index === -1) throw new Error('Habit not found');

    const habit = habits[index];
    const dateIdx = habit.history.indexOf(date);
    let xpGained = 0;
    let isCompleted = false;

    if (dateIdx > -1) {
      // Un-complete habit
      habit.history.splice(dateIdx, 1);
      xpGained = -habit.xpReward;
    } else {
      // Complete habit
      habit.history.push(date);
      xpGained = habit.xpReward;
      isCompleted = true;
    }

    // Recompute streak
    habit.streak = this.calculateStreak(habit.history);
    const todayStr = new Date().toISOString().split('T')[0];
    habit.completedToday = habit.history.includes(todayStr);

    habits[index] = habit;
    this.saveHabitsList(habits);

    // Update User Profile with XP
    const profile = await this.get_profile();
    let newXp = Math.max(0, profile.xp + xpGained);
    let newLvl = profile.level;
    let leveledUp = false;

    // Levelling up logic: every level takes (Level * 150) XP
    const xpNeededForNextLevel = newLvl * 200;
    if (newXp >= xpNeededForNextLevel) {
      newXp = newXp - xpNeededForNextLevel;
      newLvl += 1;
      leveledUp = true;
    } else if (newXp < 0 && newLvl > 1) {
      // XP decreased below zero, lower level
      newLvl -= 1;
      newXp = (newLvl * 200) + newXp; 
    }

    const updatedProfile = {
      ...profile,
      xp: newXp,
      level: newLvl,
    };
    setLocalStorage('ht_profile', updatedProfile);

    // Achievement System Validation
    const achievements = this.getAchievementsList();
    const unlockedAchievements: Achievement[] = [];

    // Calculate metrics
    const totalCompletions = habits.reduce((sum, h) => sum + h.history.length, 0);
    const maxActiveStreak = Math.max(...habits.map((h) => h.streak), 0);

    const updatedAchievements = achievements.map((ach) => {
      if (ach.unlockedAt) return ach; // Already unlocked

      let unlock = false;
      if (ach.metric === 'habits_completed' && totalCompletions >= ach.targetCount) {
        unlock = true;
      } else if (ach.metric === 'streak_active' && maxActiveStreak >= ach.targetCount) {
        unlock = true;
      } else if (ach.metric === 'level_reached' && newLvl >= ach.targetCount) {
        unlock = true;
      }

      if (unlock) {
        const unlocked = { ...ach, unlockedAt: new Date().toISOString() };
        unlockedAchievements.push(unlocked);
        // Award XP bonus
        updatedProfile.xp += ach.xpBonus;
        return unlocked;
      }
      return ach;
    });

    if (unlockedAchievements.length > 0) {
      // Re-save adjusted profile with bonus XP
      // Trigger levels checks on bonuses too
      while (updatedProfile.xp >= updatedProfile.level * 200) {
        updatedProfile.xp -= updatedProfile.level * 200;
        updatedProfile.level += 1;
        leveledUp = true;
      }
      setLocalStorage('ht_profile', updatedProfile);
      this.saveAchievementsList(updatedAchievements);
    }

    return {
      habit,
      xpGained,
      leveledUp,
      unlockedAchievements,
    };
  }

  public async get_achievements(): Promise<Achievement[]> {
    return this.getAchievementsList();
  }

  public async get_settings(): Promise<AppSettings> {
    return getLocalStorage<AppSettings>('ht_settings', DEFAULT_SETTINGS);
  }

  public async get_todos(): Promise<TodoItem[]> {
    return getLocalStorage<TodoItem[]>('ht_todos', []);
  }

  public async create_todo(todoId: string, text: string): Promise<TodoItem> {
    const todos = await this.get_todos();
    const newTodo: TodoItem = {
      id: todoId,
      text,
      completed: false,
      createdAt: new Date().toISOString().split('T')[0]
    };
    todos.push(newTodo);
    setLocalStorage('ht_todos', todos);
    return newTodo;
  }

  public async toggle_todo(todoId: string): Promise<TodoItem | null> {
    const todos = await this.get_todos();
    const index = todos.findIndex(t => t.id === todoId);
    if (index === -1) return null;
    todos[index].completed = !todos[index].completed;
    setLocalStorage('ht_todos', todos);
    return todos[index];
  }

  public async delete_todo(todoId: string): Promise<boolean> {
    const todos = await this.get_todos();
    const filtered = todos.filter(t => t.id !== todoId);
    setLocalStorage('ht_todos', filtered);
    return true;
  }

  public async update_settings(settings: Partial<AppSettings>): Promise<void> {
    const current = await this.get_settings();
    const updated = { ...current, ...settings };
    setLocalStorage('ht_settings', updated);
  }

  public async export_data(): Promise<string> {
    const habits = this.getHabitsList();
    const achievements = this.getAchievementsList();
    const profile = await this.get_profile();
    return JSON.stringify({ habits, achievements, profile, version: 1 });
  }

  public async import_data(jsonString: string): Promise<boolean> {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.habits && parsed.achievements && parsed.profile) {
        setLocalStorage('ht_habits', parsed.habits);
        setLocalStorage('ht_achievements', parsed.achievements);
        setLocalStorage('ht_profile', parsed.profile);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  public async wipe_data(): Promise<boolean> {
    localStorage.removeItem('ht_habits');
    localStorage.removeItem('ht_achievements');
    localStorage.removeItem('ht_profile');
    localStorage.removeItem('ht_settings');
    localStorage.removeItem('ht_todos');
    return true;
  }

  public async trigger_notification(title: string, message: string): Promise<boolean> {
    console.log(`[Notification Simulator] ${title} - ${message}`);
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(title, { body: message });
      } else if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          new Notification(title, { body: message });
        }
      }
    }
    return true;
  }
}

const mockService = new WebSandboxService();

// THE UNIFIED EXPORTABLE BRIDGE API INTERFACE
export const pywebviewBridge = {
  isNative: (): boolean => {
    return typeof window.pywebview !== 'undefined' && typeof window.pywebview.api !== 'undefined';
  },

  login_google: async (): Promise<UserProfile> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.login_google();
    }
    return mockService.login_google();
  },

  logout: async (): Promise<void> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.logout();
    }
    return mockService.logout();
  },

  get_profile: async (): Promise<UserProfile> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.get_profile();
    }
    return mockService.get_profile();
  },

  get_habits: async (): Promise<Habit[]> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.get_habits();
    }
    return mockService.get_habits();
  },

  create_habit: async (name: string, description: string, category: string, priority: string, frequency: string): Promise<Habit> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.create_habit(name, description, category, priority, frequency);
    }
    return mockService.create_habit(name, description, category, priority, frequency);
  },

  update_habit: async (id: string, name: string, description: string, category: string, priority: string, frequency: string): Promise<Habit> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.update_habit(id, name, description, category, priority, frequency);
    }
    return mockService.update_habit(id, name, description, category, priority, frequency);
  },

  delete_habit: async (id: string): Promise<boolean> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.delete_habit(id);
    }
    return mockService.delete_habit(id);
  },

  toggle_habit_completion: async (id: string, date: string): Promise<{ habit: Habit; xpGained: number; leveledUp: boolean; unlockedAchievements: Achievement[] }> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.toggle_habit_completion(id, date);
    }
    return mockService.toggle_habit_completion(id, date);
  },

  get_achievements: async (): Promise<Achievement[]> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.get_achievements();
    }
    return mockService.get_achievements();
  },

  get_settings: async (): Promise<AppSettings> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.get_settings();
    }
    return mockService.get_settings();
  },

  update_settings: async (settings: Partial<AppSettings>): Promise<void> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.update_settings(settings);
    }
    return mockService.update_settings(settings);
  },

  export_data: async (): Promise<string> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.export_data();
    }
    return mockService.export_data();
  },

  import_data: async (jsonString: string): Promise<boolean> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.import_data(jsonString);
    }
    return mockService.import_data(jsonString);
  },

  wipe_data: async (): Promise<boolean> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.wipe_data();
    }
    return mockService.wipe_data();
  },

  trigger_notification: async (title: string, message: string): Promise<boolean> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api) {
      return window.pywebview.api.trigger_notification(title, message);
    }
    return mockService.trigger_notification(title, message);
  },

  get_todos: async (): Promise<TodoItem[]> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api && window.pywebview.api.get_todos) {
      return window.pywebview.api.get_todos();
    }
    return mockService.get_todos();
  },

  create_todo: async (todoId: string, text: string): Promise<TodoItem> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api && window.pywebview.api.create_todo) {
      return window.pywebview.api.create_todo(todoId, text);
    }
    return mockService.create_todo(todoId, text);
  },

  toggle_todo: async (todoId: string): Promise<TodoItem | null> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api && window.pywebview.api.toggle_todo) {
      return window.pywebview.api.toggle_todo(todoId);
    }
    return mockService.toggle_todo(todoId);
  },

  delete_todo: async (todoId: string): Promise<boolean> => {
    if (typeof window.pywebview !== 'undefined' && window.pywebview.api && window.pywebview.api.delete_todo) {
      return window.pywebview.api.delete_todo(todoId);
    }
    return mockService.delete_todo(todoId);
  },
};
