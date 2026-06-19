/**
 * Main Application Component for Desktop Habit Tracker
 * Hybrid client-side state bridge coupled with native SQLite & local simulation
 */

import React, { useState, useEffect } from 'react';
import { 
  Flame, Award, Settings as SettingsIcon, BarChart3, 
  CheckSquare, Calendar, RefreshCw, X, ShieldAlert, 
  Minus, Square, Terminal, Trophy, MonitorUp, Zap
} from 'lucide-react';

import { Habit, Achievement, UserProfile, AppSettings, Category, Priority, TodoItem } from './types';
import { pywebviewBridge } from './services/bridge';

import Dashboard from './components/Dashboard';
import Analytics from './components/Analytics';
import Achievements from './components/Achievements';
import Settings from './components/Settings';
import Chatbot from './components/Chatbot';

import { 
  signInWithGoogle, 
  signOutUser, 
  subscribeToAuth,
  syncGetProfile, 
  syncSaveProfile, 
  syncGetHabits, 
  syncSaveHabit, 
  syncDeleteHabit,
  syncGetTodos, 
  syncSaveTodo, 
  syncDeleteTodo,
  syncGetSettings, 
  syncSaveSettings, 
  syncGetAchievements, 
  syncSaveAchievements 
} from './services/firebase';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'achievements' | 'settings'>('dashboard');

  // Core records
  const [habits, setHabits] = useState<Habit[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  // States for notifications / level ups / toasts
  const [toastMessage, setToastMessage] = useState<{ title: string; body: string } | null>(null);
  const [levelUpCongrats, setLevelUpCongrats] = useState<number | null>(null);
  const [recentUnlock, setRecentUnlock] = useState<Achievement | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Firebase auth user
  const [firebaseUser, setFirebaseUser] = useState<any>(null);

  // Utility to calculate streak
  const calculateStreak = (historyDates: string[]): number => {
    if (!historyDates.length) return 0;
    const sorted = [...historyDates].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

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
  };

  // Load local mock fallback data
  const loadLocalAppData = async () => {
    try {
      setIsLoading(true);
      const [fetchedHabits, fetchedProfile, fetchedAchievements, fetchedSettings, fetchedTodos] = await Promise.all([
        pywebviewBridge.get_habits(),
        pywebviewBridge.get_profile(),
        pywebviewBridge.get_achievements(),
        pywebviewBridge.get_settings(),
        pywebviewBridge.get_todos(),
      ]);

      setHabits(fetchedHabits);
      setProfile(fetchedProfile);
      setAchievements(fetchedAchievements);
      setSettings(fetchedSettings);
      setTodos(fetchedTodos);

      // Apply theme mode directly
      applyTheme(fetchedSettings.theme);
    } catch (err) {
      console.error("Error loading application states across IPC", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Load online Firebase data
  const loadFirebaseData = async (uid: string) => {
    try {
      setIsLoading(true);
      const [fetchedHabits, fetchedProfile, fetchedAchievements, fetchedSettings, fetchedTodos] = await Promise.all([
        syncGetHabits(uid),
        syncGetProfile(uid),
        syncGetAchievements(uid),
        syncGetSettings(uid),
        syncGetTodos(uid),
      ]);

      setHabits(fetchedHabits);
      setProfile(fetchedProfile);
      setSettings(fetchedSettings);
      setTodos(fetchedTodos);

      // Seed Achievements if first time cloud login
      let currentAchievements = fetchedAchievements;
      if (fetchedAchievements.length === 0) {
        const defaultAchievements = await pywebviewBridge.get_achievements();
        await syncSaveAchievements(uid, defaultAchievements);
        currentAchievements = defaultAchievements;
      }
      setAchievements(currentAchievements);

      applyTheme(fetchedSettings.theme);
    } catch (err) {
      console.error("Error loading Firebase data collection", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Listen for Firebase auth state changes
  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadFirebaseData(user.uid);
      } else {
        await loadLocalAppData();
      }
    });
    return () => unsubscribe();
  }, []);

  const applyTheme = (theme: 'light' | 'dark') => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Toast utility trigger
  const triggerLocalToast = (title: string, body: string) => {
    setToastMessage({ title, body });
    pywebviewBridge.trigger_notification(title, body);
    
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Google Authentication Trigger
  const handleLoginGoogle = async () => {
    try {
      setIsLoading(true);
      const user = await signInWithGoogle();
      triggerLocalToast("Authorized with Google Account! 🏆", `Welcome back, ${user.displayName}! Habit tracking cloud storage online.`);
    } catch (err: any) {
      console.error(err);
      triggerLocalToast("Sign-In Failed", "Could not authorize Google popup flow.");
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      await signOutUser();
      triggerLocalToast("Logged Out Successfully", "Profile set back to local offline guest Sandbox.");
    } catch (err: any) {
      console.error(err);
      triggerLocalToast("Sign-Out Failed", "Error completing logout.");
      setIsLoading(false);
    }
  };

  // toggle status
  const handleToggleComplete = async (id: string) => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];

      if (firebaseUser) {
        // --- ONLINE CLOUD FIREBASE SYNC TOGGLE ---
        const uid = firebaseUser.uid;
        const habit = habits.find(h => h.id === id);
        if (!habit) return;

        const dateIdx = (habit.history || []).indexOf(todayStr);
        let xpGained = 0;
        const newHistory = [...(habit.history || [])];

        if (dateIdx > -1) {
          newHistory.splice(dateIdx, 1);
          xpGained = -habit.xpReward;
        } else {
          newHistory.push(todayStr);
          xpGained = habit.xpReward;
        }

        const calculatedStreakVal = calculateStreak(newHistory);
        const updatedHabit: Habit = {
          ...habit,
          history: newHistory,
          streak: calculatedStreakVal,
          completedToday: newHistory.includes(todayStr),
        };

        // Update local habits state
        setHabits(prev => prev.map(h => h.id === id ? updatedHabit : h));
        await syncSaveHabit(uid, updatedHabit);

        // Update profile XP & Levels
        if (profile) {
          let newXp = Math.max(0, profile.xp + xpGained);
          let newLvl = profile.level;
          let leveledUp = false;

          let xpNeeded = newLvl * 200;
          if (newXp >= xpNeeded) {
            newXp -= xpNeeded;
            newLvl += 1;
            leveledUp = true;
          } else if (newXp < 0 && newLvl > 1) {
            newLvl -= 1;
            newXp = (newLvl * 200) + newXp;
          }

          const updatedProfile = {
            ...profile,
            xp: newXp,
            level: newLvl,
          };

          // Achievements Validation check
          const updatedHabitsList = habits.map(h => h.id === id ? updatedHabit : h);
          const totalCompletions = updatedHabitsList.reduce((sum, h) => sum + (h.history || []).length, 0);
          const maxStreak = Math.max(...updatedHabitsList.map((h) => h.streak || 0), 0);

          const newlyUnlocked: Achievement[] = [];
          const nextAchievements = achievements.map((ach) => {
            if (ach.unlockedAt) return ach;
            
            let unlock = false;
            if (ach.metric === 'habits_completed' && totalCompletions >= ach.targetCount) {
              unlock = true;
            } else if (ach.metric === 'streak_active' && maxStreak >= ach.targetCount) {
              unlock = true;
            } else if (ach.metric === 'level_reached' && newLvl >= ach.targetCount) {
              unlock = true;
            }

            if (unlock) {
              const u = { ...ach, unlockedAt: new Date().toISOString() };
              newlyUnlocked.push(u);
              updatedProfile.xp += ach.xpBonus;
              return u;
            }
            return ach;
          });

          // Level up looping constraints check
          while (updatedProfile.xp >= updatedProfile.level * 200) {
            updatedProfile.xp -= updatedProfile.level * 200;
            updatedProfile.level += 1;
            leveledUp = true;
          }

          setProfile(updatedProfile);
          await syncSaveProfile(uid, updatedProfile);

          if (newlyUnlocked.length > 0) {
            setAchievements(nextAchievements);
            await syncSaveAchievements(uid, nextAchievements);
            setRecentUnlock(newlyUnlocked[0]);
            triggerLocalToast(
              "Achievement Unlocked! 🏆", 
              `"${newlyUnlocked[0].title}" unlocked! +${newlyUnlocked[0].xpBonus} XP bonus received!`
            );
          } else {
            triggerLocalToast(
              xpGained > 0 ? "Task Completed! ✨" : "Task Un-checked ↩️", 
              xpGained > 0 ? `Earned +${xpGained} Experience Points.` : `Removed completion reward.`
            );
          }

          if (leveledUp) {
            setLevelUpCongrats(updatedProfile.level);
            pywebviewBridge.trigger_notification("Level Up!", `Congratulations! You reached Level ${updatedProfile.level}. Keep up the streak!`);
          }
        }
      } else {
        // --- OFFLINE GUEST SIMULATION MODE ---
        const result = await pywebviewBridge.toggle_habit_completion(id, todayStr);
        const { habit, xpGained, leveledUp, unlockedAchievements } = result;

        setHabits(prevHabits => prevHabits.map(h => h.id === habit.id ? habit : h));
        
        if (profile) {
          const freshProfile = await pywebviewBridge.get_profile();
          setProfile(freshProfile);

          if (leveledUp) {
            setLevelUpCongrats(freshProfile.level);
            pywebviewBridge.trigger_notification("Level Up!", `Congratulations! You reached Level ${freshProfile.level}. Keep up the streak!`);
          }
        }

        if (unlockedAchievements.length > 0) {
          setRecentUnlock(unlockedAchievements[0]);
          triggerLocalToast(
            "Achievement Unlocked! 🏆", 
            `"${unlockedAchievements[0].title}" unlocked! +${unlockedAchievements[0].xpBonus} XP bonus received!`
          );
          const freshAchievements = await pywebviewBridge.get_achievements();
          setAchievements(freshAchievements);
        } else {
          triggerLocalToast(
            xpGained > 0 ? "Task Completed! ✨" : "Task Un-checked ↩️", 
            xpGained > 0 ? `Earned +${xpGained} Experience Points.` : `Removed completion reward.`
          );
        }
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Transaction Error", "Could not complete check-off.");
    }
  };

  // Add habit
  const handleAddHabit = async (data: { name: string; description: string; category: Category; priority: Priority; frequency: string }) => {
    try {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const newHabit: Habit = {
          id: `hab_${Date.now()}`,
          name: data.name,
          description: data.description,
          category: data.category,
          priority: data.priority,
          frequency: data.frequency,
          xpReward: data.priority === 'high' ? 30 : data.priority === 'medium' ? 20 : 10,
          createdAt: new Date().toISOString().split('T')[0],
          streak: 0,
          completedToday: false,
          history: [],
        };
        const updatedList = [...habits, newHabit];
        setHabits(updatedList);
        await syncSaveHabit(uid, newHabit);
        triggerLocalToast("Habit Created", `Successfully registered "${data.name}" in cloud database.`);
      } else {
        await pywebviewBridge.create_habit(data.name, data.description, data.category, data.priority, data.frequency);
        await loadLocalAppData();
        triggerLocalToast("Habit Created", `Successfully registered "${data.name}" task indices.`);
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Error", "Could not create habit record.");
    }
  };

  // Update habit
  const handleUpdateHabit = async (id: string, data: { name: string; description: string; category: Category; priority: Priority; frequency: string }) => {
    try {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const old = habits.find(h => h.id === id);
        if (!old) return;
        const updated: Habit = {
          ...old,
          name: data.name,
          description: data.description,
          category: data.category,
          priority: data.priority,
          frequency: data.frequency,
          xpReward: data.priority === 'high' ? 30 : data.priority === 'medium' ? 20 : 10,
        };
        setHabits(prev => prev.map(h => h.id === id ? updated : h));
        await syncSaveHabit(uid, updated);
        triggerLocalToast("Habit Updated", "Changes saved securely to cloud database.");
      } else {
        await pywebviewBridge.update_habit(id, data.name, data.description, data.category, data.priority, data.frequency);
        await loadLocalAppData();
        triggerLocalToast("Habit Updated", "Changes saved securely.");
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Error", "Could not update habit record.");
    }
  };

  // Delete habit
  const handleDeleteHabit = async (id: string) => {
    try {
      const confirmDelete = window.confirm("Delete this habit permanently?");
      if (confirmDelete) {
        if (firebaseUser) {
          const uid = firebaseUser.uid;
          setHabits(prev => prev.filter(h => h.id !== id));
          await syncDeleteHabit(uid, id);
          triggerLocalToast("Habit Erased", "Successfully purged habits from your online registry.");
        } else {
          await pywebviewBridge.delete_habit(id);
          await loadLocalAppData();
          triggerLocalToast("Habit Erased", "Successfully purged habits metrics.");
        }
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Error", "Could not delete habit.");
    }
  };

  // Update system settings theme / alarms
  const handleUpdateSettings = async (updatedSettings: Partial<AppSettings>) => {
    try {
      if (!settings) return;
      const freshSettings = { ...settings, ...updatedSettings };
      setSettings(freshSettings);

      if (firebaseUser) {
        await syncSaveSettings(firebaseUser.uid, updatedSettings);
      } else {
        await pywebviewBridge.update_settings(updatedSettings);
      }

      if (updatedSettings.theme) {
        applyTheme(updatedSettings.theme);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Data backport exports download triggering (Web standard)
  const handleExportData = async () => {
    try {
      const dataStr = await pywebviewBridge.export_data();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `desktop_habit_tracker_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      triggerLocalToast("Backup Exported", "Personal JSON tracking registry saved to downloads folder.");
    } catch {
      triggerLocalToast("Export Error", "Data conversion failure.");
    }
  };

  // Backport import uploading
  const handleImportData = async (jsonString: string) => {
    try {
      const success = await pywebviewBridge.import_data(jsonString);
      if (success) {
        triggerLocalToast("Backup Restored Successfully!", "All streaks, character levels, habits indices synchronised.");
        if (firebaseUser) {
          await loadFirebaseData(firebaseUser.uid);
        } else {
          await loadLocalAppData();
        }
      } else {
        triggerLocalToast("Import Parsing Error", "Uploaded file formats seem corrupted or invalid.");
      }
    } catch {
      triggerLocalToast("Import Failure", "General file read error.");
    }
  };

  // Wipe database completely
  const handleWipeData = async () => {
    try {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        // Reset collections to empty
        for (const h of habits) {
          await syncDeleteHabit(uid, h.id);
        }
        for (const t of todos) {
          await syncDeleteTodo(uid, t.id);
        }
        const defaultProfile: UserProfile = {
          id: uid,
          displayName: firebaseUser.displayName || 'Google Explorer',
          email: firebaseUser.email || '',
          photoUrl: firebaseUser.photoURL || '',
          level: 1,
          xp: 0,
          isGuest: false,
        };
        await syncSaveProfile(uid, defaultProfile);
        setHabits([]);
        setTodos([]);
        setProfile(defaultProfile);
        triggerLocalToast("Database Purged", "Reset setting parameters completed.");
      } else {
        await pywebviewBridge.wipe_data();
        triggerLocalToast("Database Purged", "Reset setting parameters completed.");
        await loadLocalAppData();
      }
    } catch {
      triggerLocalToast("Reset Error", "Unable to fully clear indices.");
    }
  };

  // Todo Handlers
  const handleAddTodo = async (text: string) => {
    try {
      const todoId = `todo_${Date.now()}`;
      const newTodo: TodoItem = {
        id: todoId,
        text,
        completed: false,
        createdAt: new Date().toISOString(),
      };

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        setTodos(prev => [...prev, newTodo]);
        await syncSaveTodo(uid, newTodo);
        triggerLocalToast("Task Added 👍", `"${text}" added to your daily to-do checklist.`);
      } else {
        await pywebviewBridge.create_todo(todoId, text);
        const fetchedTodos = await pywebviewBridge.get_todos();
        setTodos(fetchedTodos);
        triggerLocalToast("Task Added 👍", `"${text}" added to your daily to-do checklist.`);
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Error", "Could not register task.");
    }
  };

  const handleToggleTodo = async (id: string) => {
    try {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const todo = todos.find(t => t.id === id);
        if (!todo) return;
        const updated: TodoItem = {
          ...todo,
          completed: !todo.completed,
        };
        setTodos(prev => prev.map(t => t.id === id ? updated : h => h)); // map cleanly
        setTodos(prev => prev.map(t => t.id === id ? updated : t));
        await syncSaveTodo(uid, updated);
        if (updated.completed) {
          triggerLocalToast("Task Completed! ✨", `"${updated.text}" marked as done.`);
        } else {
          triggerLocalToast("Task Restored ↩️", "Task successfully restored.");
        }
      } else {
        const updated = await pywebviewBridge.toggle_todo(id);
        const fetchedTodos = await pywebviewBridge.get_todos();
        setTodos(fetchedTodos);
        if (updated && updated.completed) {
          triggerLocalToast("Task Completed! ✨", `"${updated.text}" marked as done.`);
        } else {
          triggerLocalToast("Task Restored ↩️", "Task successfully restored.");
        }
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Error", "Could not toggle task status.");
    }
  };

  const handleDeleteTodo = async (id: string) => {
    try {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        setTodos(prev => prev.filter(t => t.id !== id));
        await syncDeleteTodo(uid, id);
        triggerLocalToast("Task Removed", "Purged task from daily checklist.");
      } else {
        await pywebviewBridge.delete_todo(id);
        const fetchedTodos = await pywebviewBridge.get_todos();
        setTodos(fetchedTodos);
        triggerLocalToast("Task Removed", "Purged task from daily checklist.");
      }
    } catch (err) {
      console.error(err);
      triggerLocalToast("Error", "Could not delete task.");
    }
  };

  if (isLoading || !profile || !settings) {
    return (
      <div className="min-h-screen bg-neutral-900 border-neutral-700 flex flex-col items-center justify-center p-6 text-white text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-rose-500 mb-3" />
        <p className="text-sm font-semibold tracking-wide font-mono uppercase text-neutral-400">
          Loading Local Database Indices...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-black text-neutral-800 dark:text-neutral-200 flex flex-col antialiased">
      
      {/* 8. Modern UI Native Window Titlebar Simulator */}
      <div className="bg-neutral-900 text-neutral-400 h-9 shrink-0 flex items-center justify-between px-4 border-b border-neutral-800 select-none">
        <div className="flex items-center gap-1.5 shrink-0">
          <CheckSquare className="w-4 h-4 text-rose-500 shadow-md" />
          <span className="text-xs font-black tracking-wider text-white font-mono uppercase">
            Habit Tracker Hub
          </span>
          <span className="text-[10px] bg-neutral-800 px-1.5 py-0.5 rounded font-mono font-bold text-neutral-500">
            v1.2.0-win (Hybrid)
          </span>
          {pywebviewBridge.isNative() ? (
            <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-900 px-1.5 py-0.5 rounded font-mono font-extrabold uppercase animate-pulse">
              ● Native OS Bridge Live
            </span>
          ) : (
            <span className="text-[9px] bg-neutral-800 text-neutral-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
              ● Browser Sandbox
            </span>
          )}
        </div>

        {/* System window min/max/close controls */}
        <div className="flex items-center h-full">
          <div className="px-3 h-full hover:bg-neutral-800 flex items-center hover:text-white cursor-pointer transition select-none">
            <Minus className="w-3.5 h-3.5" />
          </div>
          <div className="px-3 h-full hover:bg-neutral-800 flex items-center hover:text-white cursor-pointer transition select-none">
            <Square className="w-3 h-3" />
          </div>
          <div className="px-3 h-full hover:bg-rose-600 flex items-center hover:text-white cursor-pointer transition select-none group">
            <X className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white" />
          </div>
        </div>
      </div>

      {/* Main Body Application Interface wrapper container with sidebar */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Navigation Sidebar Drawer */}
        <aside className="w-full md:w-64 bg-white dark:bg-neutral-950 border-r border-neutral-200 dark:border-neutral-900 shrink-0 flex flex-row md:flex-col justify-between p-4 md:p-6 gap-4 overflow-x-auto md:overflow-y-auto">
          <div className="flex md:flex-col md:w-full items-center md:items-start gap-4 flex-row justify-between w-full">
            {/* Top Logo / Welcome banner */}
            <div className="hidden md:block">
              <span className="text-[10px] tracking-wider font-extrabold text-neutral-400 uppercase font-mono block">Welcome back</span>
              <h1 className="text-xl font-extrabold text-neutral-950 dark:text-white mt-0.5 tracking-tight font-sans">
                {profile.displayName.split(' ')[0]}’s Hub
              </h1>
            </div>

            {/* Menu options buttons */}
            <nav className="flex md:flex-col gap-1.5 w-full">
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl w-full transition active:scale-95 cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/15'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
                }`}
              >
                <CheckSquare className="w-4.5 h-4.5 shrink-0" /> Dashboard
              </button>

              <button 
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl w-full transition active:scale-95 cursor-pointer ${
                  activeTab === 'analytics'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/15'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-4.5 h-4.5 shrink-0" /> Heatmap & charts
              </button>

              <button 
                onClick={() => setActiveTab('achievements')}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl w-full transition active:scale-95 cursor-pointer ${
                  activeTab === 'achievements'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/15'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
                }`}
              >
                <Award className="w-4.5 h-4.5 shrink-0" /> Achievements
              </button>

              <button 
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl w-full transition active:scale-95 cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/15'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
                }`}
              >
                <SettingsIcon className="w-4.5 h-4.5 shrink-0" /> Settings
              </button>
            </nav>
          </div>

          {/* Guest profiles / bottom tag indicators */}
          <div className="hidden md:block text-xs text-neutral-400 dark:text-neutral-550 pt-4 border-t border-neutral-150 dark:border-neutral-900">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider font-extrabold">
              <Terminal className="w-3.5 h-3.5 text-neutral-400" /> CLI Controller
            </div>
            <p className="text-[10px] leading-relaxed text-neutral-400 mt-1 font-mono">
              Process SQLite transactions locally. Sync via local IPC pipeline.
            </p>
          </div>
        </aside>

        {/* Primary View Area Content Window */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-neutral-100 dark:bg-black">
          {activeTab === 'dashboard' && (
            <Dashboard 
              habits={habits}
              profile={profile}
              settings={settings}
              todos={todos}
              onToggleComplete={handleToggleComplete}
              onAddHabit={handleAddHabit}
              onUpdateHabit={handleUpdateHabit}
              onDeleteHabit={handleDeleteHabit}
              onUpdateSettings={handleUpdateSettings}
              onAddTodo={handleAddTodo}
              onToggleTodo={handleToggleTodo}
              onDeleteTodo={handleDeleteTodo}
            />
          )}
          
          {activeTab === 'analytics' && (
            <Analytics habits={habits} todos={todos} />
          )}

          {activeTab === 'achievements' && (
            <Achievements achievements={achievements} profile={profile} />
          )}

          {activeTab === 'settings' && (
            <Settings 
              profile={profile}
              settings={settings}
              onLoginGoogle={handleLoginGoogle}
              onLogout={handleLogout}
              onUpdateSettings={handleUpdateSettings}
              onExport={handleExportData}
              onImport={handleImportData}
              onWipe={handleWipeData}
            />
          )}
        </main>
      </div>

      {/* 6. Level Up Interactive Modal Screen Overlay Notification */}
      {levelUpCongrats !== null && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in select-none">
          <div className="relative max-w-sm bg-gradient-to-b from-neutral-900 to-neutral-950 border-2 border-amber-500 rounded-3xl p-8 shadow-2xl space-y-5 flex flex-col items-center select-none level-up-glow">
            
            <div className="w-20 h-20 bg-amber-500 rounded-full flex items-center justify-center text-white font-extrabold text-4xl shadow-lg shadow-amber-500/30 animate-bounce">
              {levelUpCongrats}
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-amber-500 tracking-widest font-mono">Character Elevation</span>
              <h2 className="text-2xl font-black text-white">CHARACTER LEVEL UP!</h2>
              <p className="text-xs text-neutral-400">
                Congratulations, pioneer! You achieved character Level {levelUpCongrats} through relentless commitment to daily routines.
              </p>
            </div>

            <div className="flex gap-2 w-full bg-neutral-900 border border-neutral-800 p-4 rounded-2xl items-center text-left">
              <Zap className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] font-bold text-neutral-500 uppercase font-mono block">Level perk unlocked</span>
                <span className="text-xs font-bold text-neutral-250 block">Increased daily habit check-off limit</span>
              </div>
            </div>

            <button 
              onClick={() => {
                setLevelUpCongrats(null);
                // Clear state
              }}
              className="w-full bg-gradient-to-r from-amber-400 to-orange-500 font-bold hover:opacity-95 text-white py-3 rounded-xl text-xs uppercase tracking-wider shadow shadow-orange-500/20 active:scale-95 transition cursor-pointer"
            >
              Exclaim Victory & Continue
            </button>
          </div>
        </div>
      )}

      {/* Floating alert micro-toasts */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border border-neutral-800 dark:border-neutral-200 rounded-2xl p-4 w-72 shadow-2xl animate-slide-in flex flex-col items-start gap-1">
          <div className="flex justify-between items-center w-full">
            <span className="text-xs font-bold font-mono tracking-wider uppercase text-rose-500 dark:text-rose-600 block">
              {toastMessage.title}
            </span>
            <button 
              onClick={() => setToastMessage(null)}
              className="text-neutral-500 hover:text-neutral-300 dark:hover:text-neutral-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs font-medium mt-0.5 leading-relaxed text-neutral-300 dark:text-neutral-700">
            {toastMessage.body}
          </p>
        </div>
      )}

      {/* Aura Gemini Coach Chatbot */}
      <Chatbot />

    </div>
  );
}
