import React, { useState, useEffect } from 'react';
import { 
  Plus, Edit, Trash2, Flame, Award, Lightbulb, 
  TrendingUp, CheckCircle, Clock, AlertCircle, ChevronUp, Target, X
} from 'lucide-react';
import { Habit, Category, Priority, UserProfile, AppSettings, TodoItem } from '../types';
import WeeklySummary from './WeeklySummary';

interface DashboardProps {
  habits: Habit[];
  profile: UserProfile;
  settings: AppSettings;
  todos: TodoItem[];
  onToggleComplete: (id: string) => void;
  onAddHabit: (habitData: { name: string; description: string; category: Category; priority: Priority; frequency: string }) => void;
  onUpdateHabit: (id: string, habitData: { name: string; description: string; category: Category; priority: Priority; frequency: string }) => void;
  onDeleteHabit: (id: string) => void;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  onAddTodo: (text: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
}

const CATEGORIES: Category[] = ['Health', 'Work', 'Personal', 'Finance', 'Mind', 'Social'];
const PRIORITIES: Priority[] = ['high', 'medium', 'low'];

const MOTIVATIONAL_QUOTES = [
  { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Aristotle" },
  { text: "Atomic habits compound over time. 1% better every single day yields 37x growth in a year.", author: "James Clear" },
  { text: "Your habits shape your identity, and your identity shapes your habits.", author: "James Clear" },
  { text: "First we make our habits, then our habits make us.", author: "John Dryden" },
  { text: "It is easier to prevent bad habits than to break them.", author: "Benjamin Franklin" },
  { text: "Well begun is half done.", author: "Aristotle" },
  { text: "The secret of your future is hidden in your daily routine.", author: "Mike Murdock" },
  { text: "Motivation is what gets you started. Habit is what keeps you going.", author: "Jim Ryun" },
  { text: "Chains of habit are too light to be felt until they are too heavy to be broken.", author: "Warren Buffett" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "Waste no more time arguing about what a good man should be. Be one.", author: "Marcus Aurelius" },
  { text: "Do not spoil what you have by desiring what you have not.", author: "Epicurus" }
];

export default function Dashboard({ 
  habits, 
  profile, 
  settings,
  todos = [],
  onToggleComplete, 
  onAddHabit, 
  onUpdateHabit, 
  onDeleteHabit,
  onUpdateSettings,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo
}: DashboardProps) {
  // Quote State
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [quoteTransition, setQuoteTransition] = useState(false);

  // Todo input state
  const [newTodoText, setNewTodoText] = useState('');

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [habitName, setHabitName] = useState('');
  const [habitDesc, setHabitDesc] = useState('');
  const [habitCategory, setHabitCategory] = useState<Category>('Health');
  const [habitPriority, setHabitPriority] = useState<Priority>('medium');
  const [habitFreq, setHabitFreq] = useState('daily');

  // Filter state
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('All');

  // Daily Focus Habit Helpers
  const todayStr = new Date().toISOString().split('T')[0];
  const activeFocusHabit = settings?.focusHabitId && settings?.focusHabitDate === todayStr 
    ? habits.find(h => h.id === settings.focusHabitId) 
    : null;

  const handleSelectFocus = (habitId: string) => {
    onUpdateSettings({
      focusHabitId: habitId,
      focusHabitDate: todayStr
    });
  };

  const handleClearFocus = () => {
    onUpdateSettings({
      focusHabitId: null,
      focusHabitDate: null
    });
  };

  useEffect(() => {
    // Choose a random quote on mount
    const randomIdx = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length);
    setQuoteIdx(randomIdx);
  }, []);

  const rotateQuote = () => {
    setQuoteTransition(true);
    setTimeout(() => {
      setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
      setQuoteTransition(false);
    }, 200);
  };

  const openAddModal = () => {
    setEditingHabit(null);
    setHabitName('');
    setHabitDesc('');
    setHabitCategory('Health');
    setHabitPriority('medium');
    setHabitFreq('daily');
    setIsModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitName(habit.name);
    setHabitDesc(habit.description);
    setHabitCategory(habit.category);
    setHabitPriority(habit.priority);
    setHabitFreq(habit.frequency);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitName.trim()) return;

    const data = {
      name: habitName,
      description: habitDesc,
      category: habitCategory,
      priority: habitPriority,
      frequency: habitFreq
    };

    if (editingHabit) {
      onUpdateHabit(editingHabit.id, data);
    } else {
      onAddHabit(data);
    }
    setIsModalOpen(false);
  };

  // Calculations for dashboard indicators
  const filteredHabits = activeCategoryFilter === 'All' 
    ? habits 
    : habits.filter(h => h.category === activeCategoryFilter);

  const completedTodayCount = habits.filter(h => h.completedToday).length;
  const totalHabitsCount = habits.length;
  const dailyCompletionRate = totalHabitsCount > 0 
    ? Math.round((completedTodayCount / totalHabitsCount) * 100) 
    : 0;

  // Track max active streak amongst the habits
  const activeStreaks = habits.map(h => h.streak);
  const highestStreak = activeStreaks.length > 0 ? Math.max(...activeStreaks) : 0;

  // Character level values
  const currentLvlXpNeeded = profile.level * 200;
  const xpPercentage = Math.min(100, Math.round((profile.xp / currentLvlXpNeeded) * 100));

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case 'high': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
      case 'medium': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
      case 'low': return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
    }
  };

  const getCategoryColor = (cat: Category) => {
    switch (cat) {
      case 'Health': return 'border-emerald-500 text-emerald-600 dark:text-emerald-400';
      case 'Work': return 'border-indigo-500 text-indigo-600 dark:text-indigo-400';
      case 'Personal': return 'border-pink-500 text-pink-600 dark:text-pink-400';
      case 'Finance': return 'border-yellow-500 text-yellow-600 dark:text-yellow-400';
      case 'Mind': return 'border-violet-500 text-violet-600 dark:text-violet-400';
      case 'Social': return 'border-cyan-500 text-cyan-600 dark:text-cyan-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* 2. Motivational Quote Board */}
      <div 
        id="quote_board"
        onClick={rotateQuote}
        className="relative bg-gradient-to-r from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-950 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 custom-card-shadow cursor-pointer hover:border-rose-500/30 transition-all duration-300 group overflow-hidden"
      >
        <div className="absolute top-3 right-4 text-xs font-semibold uppercase tracking-wider text-rose-500/50 flex items-center gap-1.5 font-mono select-none">
          <Lightbulb className="w-3.5 h-3.5" /> Tap to Rotate Quote
        </div>
        <div className={`transition-all duration-200 ${quoteTransition ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'}`}>
          <p className="text-lg md:text-xl font-medium tracking-tight text-neutral-800 dark:text-neutral-200">
            "{MOTIVATIONAL_QUOTES[quoteIdx].text}"
          </p>
          <p className="text-sm font-semibold text-rose-500 mt-2 font-mono">
            — {MOTIVATIONAL_QUOTES[quoteIdx].author}
          </p>
        </div>
      </div>

      {/* Gamified Hero Header Info Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Character Stats */}
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow flex items-center gap-4">
          <div className="w-14 h-14 bg-rose-500 text-white rounded-2xl flex items-center justify-center font-bold text-2xl shadow-lg shadow-rose-500/20 level-up-glow">
            {profile.level}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-baseline">
              <h3 className="font-bold text-lg text-neutral-800 dark:text-neutral-200 truncate">
                {profile.displayName}
              </h3>
              <span className="text-xs font-bold text-rose-500 font-mono">LVL {profile.level}</span>
            </div>
            
            <div className="mt-2">
              <div className="flex justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1 font-mono">
                <span>Character XP ({profile.xp} / {currentLvlXpNeeded})</span>
                <span>{xpPercentage}%</span>
              </div>
              <div className="w-full h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-rose-500 to-rose-600 rounded-full transition-all duration-500"
                  style={{ width: `${xpPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Completion Statistics card */}
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow flex items-center gap-4">
          <div className="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center font-bold text-2xl shadow-lg shadow-emerald-500/20">
            <CheckCircle className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 block uppercase tracking-wider">Today's Goals</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-extrabold text-neutral-900 dark:text-white font-mono">{completedTodayCount}</span>
              <span className="text-neutral-400 dark:text-neutral-500">of</span>
              <span className="text-xl font-bold text-neutral-700 dark:text-neutral-300 font-mono">{totalHabitsCount}</span>
              <span className="text-xs text-emerald-500 font-bold ml-2 font-mono">({dailyCompletionRate}%)</span>
            </div>
          </div>
        </div>

        {/* Dynamic Streak card */}
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow flex items-center gap-4">
          <div className="w-14 h-14 bg-amber-500 text-white rounded-2xl flex items-center justify-center font-bold text-2xl shadow-lg shadow-amber-500/20">
            <Flame className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 block uppercase tracking-wider">Active Streaks</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-extrabold text-neutral-900 dark:text-white font-mono">{highestStreak}</span>
              <span className="text-neutral-400 dark:text-neutral-500 font-mono">Days</span>
              <span className="text-xs text-amber-500 font-bold ml-2 flex items-center gap-0.5 font-mono">
                <TrendingUp className="w-3.5 h-3.5" /> Streak Master
              </span>
            </div>
          </div>
        </div>
      </div>      {/* Daily Focus & Today's Checklist & Weekly Summary Split Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Card: Focus Habit */}
        {activeFocusHabit ? (
          <div 
            id="daily_focus_block"
            className="relative bg-gradient-to-br from-indigo-50/60 to-rose-50/60 dark:from-neutral-900/40 dark:to-neutral-950/40 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 md:p-6 custom-card-shadow overflow-hidden transition-all duration-300 flex flex-col justify-between"
          >
            {/* Decorative Target Watermark */}
            <div className="absolute right-4 bottom-4 opacity-5 pointer-events-none">
              <Target className="w-24 h-24 text-rose-500" />
            </div>

            <div className="space-y-3 relative z-10 flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-black text-rose-500 dark:text-rose-450 bg-rose-100/60 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg font-mono">
                  <Target className="w-3 h-3 animate-pulse" /> Daily Focus Goal
                </span>
                {activeFocusHabit.completedToday && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100/60 dark:bg-emerald-950/44 px-2.5 py-1 rounded-lg font-mono">
                    ★ COMPLETED
                  </span>
                )}
              </div>
              
              <div>
                <h3 className={`text-xl font-black text-neutral-900 dark:text-white tracking-tight leading-tight truncate ${activeFocusHabit.completedToday ? 'line-through text-neutral-400 dark:text-neutral-550' : ''}`}>
                  {activeFocusHabit.name}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 font-medium leading-relaxed line-clamp-2">
                  {activeFocusHabit.description || "Zero distractions. Emphasize and prioritize this habit today to master your day!"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 pt-1">
                <span className={`px-1.5 py-0.5 rounded border ${getCategoryColor(activeFocusHabit.category).split(' ')[0]} ${getCategoryColor(activeFocusHabit.category).split(' ')[1]} bg-white dark:bg-black/30 font-mono`}>
                  {activeFocusHabit.category}
                </span>
                <span className={`px-1.5 py-0.5 rounded font-mono ${getPriorityColor(activeFocusHabit.priority)}`}>
                  {activeFocusHabit.priority.toUpperCase()}
                </span>
                <span className="flex items-center gap-0.5 text-amber-500 font-mono font-bold">
                  <Flame className="w-3 h-3" /> {activeFocusHabit.streak}d streak
                </span>
                <span className="flex items-center gap-0.5">
                  <Award className="w-3 text-rose-500" /> +{activeFocusHabit.xpReward} XP
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4 shrink-0 relative z-10">
              <button
                id="toggle_focus_completion"
                onClick={() => onToggleComplete(activeFocusHabit.id)}
                className={`flex-1 px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider transition-all duration-300 select-none active:scale-95 cursor-pointer shadow-md ${
                  activeFocusHabit.completedToday
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/10'
                    : 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/10 hover:scale-[1.01]'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                {activeFocusHabit.completedToday ? 'Focus Completed' : 'Check off Focus'}
              </button>
              
              <button
                onClick={handleClearFocus}
                title="Clear Focus Pin"
                className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-350 transition duration-200 select-none cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div 
            id="daily_focus_block_placeholder"
            className="bg-neutral-50 dark:bg-neutral-950/20 border border-dashed border-neutral-250 dark:border-neutral-850 rounded-2xl p-5 md:p-6 text-center flex flex-col items-center justify-center space-y-3 transition h-full"
          >
            <div className="w-10 h-10 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl flex items-center justify-center text-rose-500 dark:text-rose-450">
              <Target className="w-5 h-5 text-rose-550" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-sm text-neutral-850 dark:text-neutral-200">🎯 Setup Today's Focus Habit</h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
                Select an active habit below to pin and prioritize it as today's focal objective.
              </p>
            </div>
            {habits.length > 0 && (
              <div className="flex flex-wrap gap-1.5 justify-center max-w-sm mt-1">
                {habits.map(h => (
                  <button
                    key={h.id}
                    onClick={() => handleSelectFocus(h.id)}
                    className="px-2 py-0.5 text-[10px] font-bold bg-white hover:border-rose-400 text-neutral-700 hover:text-rose-500 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:text-white border border-neutral-200 dark:border-neutral-800 rounded-lg transition duration-150 select-none cursor-pointer"
                  >
                    {h.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Right Card: Today's To-Do List Checklist */}
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 md:p-6 custom-card-shadow flex flex-col justify-between h-full min-h-[220px]">
          <div>
            <div className="flex justify-between items-center mb-3">
              <div className="space-y-0.5">
                <h3 className="font-extrabold text-xs text-neutral-800 dark:text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                  Today's Checklist
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Single-occurrence objectives for today
                </p>
              </div>
              {todos.length > 0 && (
                <span className="text-[10px] bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 text-rose-650 dark:text-rose-400 font-mono font-bold px-2 py-0.5 rounded-full">
                  {todos.filter(t => t.completed).length}/{todos.length} done
                </span>
              )}
            </div>

            {/* Quick Input line form */}
            <form onSubmit={e => {
              e.preventDefault();
              if (!newTodoText.trim()) return;
              onAddTodo(newTodoText.trim());
              setNewTodoText('');
            }} className="flex gap-2 mb-3">
              <input 
                type="text" 
                value={newTodoText}
                onChange={e => setNewTodoText(e.target.value)}
                placeholder="Add a dynamic temporary task..."
                className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500 text-neutral-850 dark:text-neutral-100"
              />
              <button 
                type="submit" 
                className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition duration-200 flex items-center gap-1 active:scale-95 cursor-pointer shadow-md shadow-rose-500/10 shrink-0 select-none animate-none"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>

            {/* Scrollable checklist block */}
            <div className="overflow-y-auto max-h-[140px] space-y-1.5 pr-1 custom-scrollbar">
              {todos.length === 0 ? (
                <div className="text-center py-7 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl bg-white/50 dark:bg-black/10">
                  <p className="text-xs text-neutral-400 dark:text-neutral-550">No temporary tasks listed. Try adding one!</p>
                </div>
              ) : (
                todos.map(todo => (
                  <div 
                    key={todo.id} 
                    className="flex items-center justify-between gap-3 bg-white dark:bg-neutral-950/40 border border-neutral-150 dark:border-neutral-850 px-2.5 py-2 rounded-xl transition duration-150 hover:border-rose-300/30"
                  >
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={todo.completed} 
                        onChange={() => onToggleTodo(todo.id)}
                        className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-rose-500 focus:ring-rose-300 accent-rose-500 cursor-pointer shrink-0"
                      />
                      <span className={`text-xs truncate font-semibold leading-none ${todo.completed ? 'line-through text-neutral-450 dark:text-neutral-550' : 'text-neutral-700 dark:text-neutral-200'}`}>
                        {todo.text}
                      </span>
                    </label>
                    <button 
                      type="button"
                      onClick={() => onDeleteTodo(todo.id)}
                      className="p-1 rounded text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Weekly Summary Card */}
        <WeeklySummary habits={habits} />
      </div>

      {/* Habit Lists Board */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
            <button 
              onClick={() => setActiveCategoryFilter('All')} 
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 border transition-all ${
                activeCategoryFilter === 'All' 
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white' 
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 dark:bg-neutral-950 dark:text-neutral-400 dark:border-neutral-800'
              }`}
            >
              All Habits
            </button>
            {CATEGORIES.map(cat => (
              <button 
                key={cat}
                onClick={() => setActiveCategoryFilter(cat)} 
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 border transition-all ${
                  activeCategoryFilter === cat 
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white' 
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 dark:bg-neutral-950 dark:text-neutral-400 dark:border-neutral-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button 
            id="add_habit_btn"
            onClick={openAddModal}
            className="w-full sm:w-auto bg-rose-500 hover:bg-rose-600 font-medium text-white px-4 py-2 text-sm rounded-xl inline-flex items-center justify-center gap-2 shadow-md shadow-rose-500/10 cursor-pointer active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" /> Add New Habit
          </button>
        </div>

        {/* List render */}
        {filteredHabits.length === 0 ? (
          <div className="border border-dashed border-neutral-300 dark:border-neutral-800 rounded-2xl p-12 text-center bg-white dark:bg-neutral-950/30">
            <AlertCircle className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
            <p className="text-neutral-600 dark:text-neutral-400 font-medium">No active habits found</p>
            <p className="text-xs text-neutral-400 mt-1">Get started by creating a new habit to start earning XP!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHabits.map((habit) => (
              <div 
                key={habit.id}
                className={`group relative overflow-hidden bg-white dark:bg-neutral-900 border rounded-2xl p-5 custom-card-shadow transition-all duration-300 ${
                  habit.completedToday 
                    ? 'border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/5' 
                    : 'border-neutral-200 dark:border-neutral-800 hover:border-rose-500/30'
                }`}
              >
                {/* Custom Left Category Color Stripe */}
                <span className={`absolute left-0 top-0 bottom-0 w-1.5 border-l-4 ${getCategoryColor(habit.category).split(' ')[0]}`} />

                <div className="flex justify-between items-start pl-2">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 dark:text-neutral-500 font-mono block">
                        {habit.category}
                      </span>
                      <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded font-mono ${getPriorityColor(habit.priority)}`}>
                        {habit.priority}
                      </span>
                      {settings?.focusHabitId === habit.id && settings?.focusHabitDate === todayStr && (
                        <span className="text-[9px] uppercase font-black px-1.5 py-0.5 rounded font-mono bg-rose-500 text-white flex items-center gap-0.5 animate-pulse shrink-0">
                          <Target className="w-2.5 h-2.5" /> FOCUS
                        </span>
                      )}
                    </div>
                    <h4 className={`font-bold text-neutral-800 dark:text-neutral-150 mt-1 text-base truncate ${habit.completedToday ? 'line-through text-neutral-400 dark:text-neutral-500' : ''}`}>
                      {habit.name}
                    </h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                      {habit.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Main completion checkbox */}
                  <button 
                    id={`toggle_completion_${habit.id}`}
                    onClick={() => onToggleComplete(habit.id)}
                    className={`w-10 h-10 select-none rounded-xl border flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                      habit.completedToday 
                        ? 'bg-emerald-500 border-emerald-500 text-white' 
                        : 'bg-neutral-50 border-neutral-200 text-neutral-300 hover:border-neutral-400 dark:bg-neutral-950 dark:border-neutral-800 dark:text-neutral-700 dark:hover:border-neutral-600'
                    }`}
                  >
                    <CheckCircle className="w-5.5 h-5.5" />
                  </button>
                </div>

                {/* Card footer details */}
                <div className="border-t border-neutral-100 dark:border-neutral-800 mt-4 pt-3.5 flex justify-between items-center pl-2 text-xs text-neutral-400 dark:text-neutral-500">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-0.5 font-bold font-mono text-amber-500">
                      <Flame className="w-4 h-4" /> {habit.streak}d streak
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> +{habit.xpReward} XP
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => handleSelectFocus(habit.id)}
                      title="Set as today's Focus Habit"
                      className={`p-1 px-1.5 rounded transition cursor-pointer flex items-center justify-center ${
                        settings?.focusHabitId === habit.id && settings?.focusHabitDate === todayStr
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 font-bold font-mono text-[10px]'
                          : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-rose-500 dark:hover:text-rose-400'
                      }`}
                    >
                      <Target className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => openEditModal(habit)}
                      className="p-1 px-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 rounded"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => onDeleteHabit(habit.id)}
                      className="p-1 px-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-rose-500 dark:hover:text-rose-400 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dynamic Creation/Edit modal dialog popup */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in">
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">
              {editingHabit ? 'Edit Habit' : 'Create New Habit'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase font-mono mb-1.5">Habit Name *</label>
                <input 
                  type="text" 
                  value={habitName}
                  onChange={(e) => setHabitName(e.target.value)}
                  placeholder="e.g., Read Non-Fiction, Night Stretch" 
                  className="w-full px-3 py-2 border rounded-xl bg-neutral-50 border-neutral-200 text-neutral-800 focus:outline-none focus:border-rose-500 dark:bg-neutral-950 dark:border-neutral-850 dark:text-white dark:border-neutral-800 font-medium text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase font-mono mb-1.5">Description</label>
                <textarea 
                  value={habitDesc}
                  onChange={(e) => setHabitDesc(e.target.value)}
                  placeholder="e.g., Clear your head, read 10 pages before sleep." 
                  className="w-full px-3 py-2 border rounded-xl bg-neutral-50 border-neutral-200 text-neutral-800 focus:outline-none focus:border-rose-500 dark:bg-neutral-950 dark:border-neutral-850 dark:text-white dark:border-neutral-800 text-sm font-medium"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase font-mono mb-1.5">Category</label>
                  <select 
                    value={habitCategory}
                    onChange={(e) => setHabitCategory(e.target.value as Category)}
                    className="w-full px-3 py-2 border rounded-xl bg-neutral-50 border-neutral-200 text-neutral-800 focus:outline-none focus:border-rose-500 dark:bg-neutral-950 dark:border-neutral-850 dark:text-white dark:border-neutral-800 text-xs font-semibold"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase font-mono mb-1.5">Priority</label>
                  <select 
                    value={habitPriority}
                    onChange={(e) => setHabitPriority(e.target.value as Priority)}
                    className="w-full px-3 py-2 border rounded-xl bg-neutral-50 border-neutral-200 text-neutral-800 focus:outline-none focus:border-rose-500 dark:bg-neutral-950 dark:border-neutral-850 dark:text-white dark:border-neutral-800 text-xs font-semibold"
                  >
                    {PRIORITIES.map(pr => (
                      <option key={pr} value={pr}>{pr.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase font-mono mb-1.5">Frequency</label>
                <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => setHabitFreq('daily')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                      habitFreq === 'daily' 
                        ? 'bg-rose-505 border-rose-500 text-rose-500 bg-rose-500/10' 
                        : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300 dark:bg-neutral-950 dark:border-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    Daily
                  </button>
                  <button 
                    type="button"
                    onClick={() => setHabitFreq('flexible')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                      habitFreq === 'flexible' 
                        ? 'bg-rose-505 border-rose-500 text-rose-500 bg-rose-500/10' 
                        : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300 dark:bg-neutral-950 dark:border-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    Flexible Schedule
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800 mt-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold hover:bg-neutral-100 text-neutral-500 dark:hover:bg-neutral-800 rounded-xl"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-md shadow-rose-500/10 transition-all active:scale-95"
                >
                  {editingHabit ? 'Save Changes' : 'Create Habit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
