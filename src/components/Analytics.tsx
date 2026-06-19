import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, BarChart3, PieChart as PieChartIcon, 
  ChevronLeft, ChevronRight, Check, CheckCircle2, AlertCircle, Compass 
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from 'recharts';
import { Habit, Category, TodoItem } from '../types';

interface AnalyticsProps {
  habits: Habit[];
  todos?: TodoItem[];
}

export default function Analytics({ habits, todos = [] }: AnalyticsProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());

  // 1. MONTHLY CALENDAR HEATMAP GENERATION
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthNames = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  const totalDays = getDaysInMonth(year, month);
  let firstDayIdx = getFirstDayOfMonth(year, month); // 0 corresponds to Sunday, 1 to Monday, etc.
  // Shift index if you want Monday to be the first element, but let's stick to standard Sunday = 0
  
  // Create days matrix
  const daysArray: (number | null)[] = [];
  for (let i = 0; i < firstDayIdx; i++) {
    daysArray.push(null); // Place empty cells for offsets
  }
  for (let day = 1; day <= totalDays; day++) {
    daysArray.push(day);
  }

  // Find completions per calendar day
  const getCompletionsForDayStr = (dateStr: string) => {
    let count = 0;
    habits.forEach(h => {
      if (h.history.includes(dateStr)) {
        count++;
      }
    });
    return count;
  };

  const getHeatmapColor = (completions: number) => {
    if (completions === 0) return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-600';
    if (completions === 1) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-500/10 shadow-sm';
    if (completions === 2) return 'bg-emerald-250 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-500/25 shadow-sm';
    return 'bg-emerald-500 text-white border border-emerald-600 shadow'; // 3+ completed habits
  };

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };


  // 2. WEEKLY 7-DAY PLANNER BREAKDOWN
  const getSevenDaysOfCurrentWeek = () => {
    const startOfWeek = new Date();
    // Monday is index 1, Sunday is 0. Convert Sunday's 0 to 7 to make Monday index 1
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); 
    startOfWeek.setDate(diff);

    const days = [];
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      days.push({
        name: weekdays[i],
        dateStr,
        dayNum: d.getDate(),
        isToday: dateStr === new Date().toISOString().split('T')[0]
      });
    }
    return days;
  };

  const weekDays = getSevenDaysOfCurrentWeek();


  // 3. CHART DATA PROCESSING
  // Calculate Completion Rate by Category
  const categoryStats = ['Health', 'Work', 'Personal', 'Finance', 'Mind', 'Social'].map(cat => {
    const categoryHabits = habits.filter(h => h.category === cat);
    if (categoryHabits.length === 0) {
      return { name: cat, rate: 0, total: 0 };
    }
    
    // Sum standard days elapsed since habit creation (limit max duration to 30 days)
    let totalScheduledOccurrences = 0;
    let totalCompletions = 0;

    categoryHabits.forEach(h => {
      const createdTime = new Date(h.createdAt).getTime();
      const elapsedDays = Math.max(1, Math.round((Date.now() - createdTime) / (24 * 60 * 60 * 1000)));
      const activeDaysLimit = Math.min(30, elapsedDays); // Look back at most 30 days

      totalScheduledOccurrences += activeDaysLimit;
      totalCompletions += h.history.length;
    });

    const completionRate = Math.min(100, Math.round((totalCompletions / totalScheduledOccurrences) * 100));
    return { name: cat, rate: completionRate, total: categoryHabits.length };
  });

  // Calculate Trend Lines (completions for each of the last 7 days)
  const getTrendData = () => {
    const trendList = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const count = habits.filter(h => h.history.includes(dateStr)).length;
      
      trendList.push({
        date: d.toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric' }),
        Completions: count,
      });
    }
    return trendList;
  };

  const trendData = getTrendData();

  // Colors for category bars
  const COLORS = ['#10b981', '#6366f1', '#ec4899', '#eab308', '#8b5cf6', '#06b6d4'];

  return (
    <div className="space-y-6">
      {/* Visual Analytics Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Interactive Charts Area */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-rose-500" />
              <h3 className="font-bold text-neutral-800 dark:text-white text-base">Habit Completion Trends</h3>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
              A 7-day retrospective analysis of daily routine commitment.
            </p>
          </div>

          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCompletions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(23, 23, 23, 0.95)', 
                    borderColor: 'rgba(244, 63, 94, 0.3)',
                    borderRadius: '12px'
                  }} 
                  labelClassName="text-white font-mono font-bold text-xs"
                  itemStyle={{ color: '#ec4899', fontSize: 12, fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="Completions" stroke="#ef4444" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCompletions)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Success Rate Distribution */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <PieChartIcon className="w-5 h-5 text-rose-500" />
              <h3 className="font-bold text-neutral-800 dark:text-white text-base">Category Completion rates</h3>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
              Success rates computed across habits under specific life categories.
            </p>
          </div>

          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} unit="%" />
                <Tooltip 
                  formatter={(value: any) => [`${value}% Success`, 'Rate']}
                  contentStyle={{ 
                    backgroundColor: 'rgba(23, 23, 23, 0.95)', 
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px'
                  }}
                  itemStyle={{ fontSize: 12, fontWeight: 'bold' }}
                />
                <Bar dataKey="rate" radius={[8, 8, 0, 0]} maxBarSize={45}>
                  {categoryStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* 4. Advanced Heatmap & Weekly breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Monthly heatmap calendar container */}
        <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-rose-500" />
              <h3 className="font-bold text-neutral-800 dark:text-white text-base">Monthly Activity Heatmap</h3>
            </div>
            <div className="flex items-center gap-1.5 bg-neutral-150/50 dark:bg-neutral-800/50 p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700">
              <button onClick={prevMonth} className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded text-neutral-500 hover:text-neutral-800 dark:hover:text-white cursor-pointer transition">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold font-mono text-neutral-700 dark:text-neutral-300 px-1 truncate">
                {monthNames[month]} {year}
              </span>
              <button onClick={nextMonth} className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded text-neutral-500 hover:text-neutral-800 dark:hover:text-white cursor-pointer transition">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Month Grid */}
          <div className="grid grid-cols-7 gap-1.5 text-center mt-3">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d} className="text-[10px] uppercase tracking-wider font-extrabold text-neutral-400 font-mono mb-1">
                {d}
              </span>
            ))}
            
            {daysArray.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="aspect-square" />; // Placeholders for offset offsets
              }
              
              const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const count = getCompletionsForDayStr(dayStr);
              
              return (
                <div 
                  key={`day-${day}`}
                  title={`${dayStr}: ${count} habits completed`}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center font-bold text-xs font-mono transition-all duration-300 relative group cursor-help ${getHeatmapColor(count)}`}
                >
                  <span>{day}</span>
                  {count > 0 && (
                    <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-white opacity-40 group-hover:opacity-100" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 text-[10px] font-bold text-neutral-400 font-mono">
            <span>LESS</span>
            <span className="w-3.5 h-3.5 bg-neutral-100 dark:bg-neutral-800 rounded-sm" />
            <span className="w-3.5 h-3.5 bg-emerald-100 dark:bg-emerald-950/40 rounded-sm" />
            <span className="w-3.5 h-3.5 bg-emerald-250 dark:bg-emerald-900/40 rounded-sm" />
            <span className="w-3.5 h-3.5 bg-emerald-500 rounded-sm" />
            <span>MORE</span>
          </div>
        </div>

        {/* 7-Day Weekly Breakdown Planner */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 custom-card-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Compass className="w-5 h-5 text-rose-500" />
              <h3 className="font-bold text-neutral-800 dark:text-white text-base">Weekly Planner Status</h3>
            </div>
            
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {weekDays.map((wd) => {
                const dayCompletions = habits.filter(h => h.history.includes(wd.dateStr));
                const totalActiveCount = habits.length;

                return (
                  <div 
                    key={wd.name}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                      wd.isToday 
                        ? 'border-emerald-500 bg-emerald-50/10 dark:bg-emerald-900/5' 
                        : 'border-neutral-150 dark:border-neutral-850 bg-neutral-50 dark:bg-neutral-950/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex flex-col items-center justify-center font-bold text-xs font-mono border ${
                        wd.isToday 
                          ? 'bg-emerald-500 text-white border-emerald-500' 
                          : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800'
                      }`}>
                        <span className="text-[8px] leading-tight uppercase font-extrabold">{wd.name}</span>
                        <span className="leading-tight">{wd.dayNum}</span>
                      </div>

                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 block truncate">
                          {dayCompletions.length > 0 
                            ? dayCompletions.map(h => h.name).join(', ') 
                            : 'No commits yet'}
                        </span>
                      </div>
                    </div>

                    <div className="font-mono text-[10px] font-bold text-neutral-400 dark:text-neutral-500 shrink-0">
                      {totalActiveCount > 0 ? `${dayCompletions.length}/${totalActiveCount}` : '0/0'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center text-[10px] text-neutral-400 mt-4 pt-3 border-t border-neutral-150 dark:border-neutral-850 font-mono">
            * Complete habits to fill planned days grid
          </div>
        </div>

      </div>

      {/* 4. TODAY'S TASK CHECKLIST ANALYSIS BLOCK */}
      <div className="bg-gradient-to-r from-rose-50 to-neutral-50 dark:from-neutral-900/45 dark:to-neutral-950/45 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 md:p-6 custom-card-shadow mt-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
          <div>
            <h4 className="font-extrabold text-xs text-neutral-850 dark:text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              Today's To-Do List Analysis
            </h4>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-450 mt-1">
              Checklist commits completion analytics overview of temporary daily targets.
            </p>
          </div>
          {todos.length > 0 && (
            <span className="text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 text-rose-500 dark:text-rose-400 font-bold px-3 py-1 rounded-full">
              {Math.round((todos.filter(t => t.completed).length / todos.length) * 100)}% Tasks Done
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {/* Tile 1: Total Tasks */}
          <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-neutral-150 dark:border-neutral-855 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 font-mono tracking-wide block">Total Tasks</span>
            <span className="text-2xl font-black text-neutral-800 dark:text-white font-mono mt-1 block">{todos.length}</span>
          </div>

          {/* Tile 2: Completed Tasks */}
          <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-neutral-150 dark:border-neutral-855 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 font-mono tracking-wide block">Completed</span>
            <span className="text-2xl font-black text-emerald-500 font-mono mt-1 block">{todos.filter(t => t.completed).length}</span>
          </div>

          {/* Tile 3: Pending Tasks */}
          <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-neutral-150 dark:border-neutral-855 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 font-mono tracking-wide block">Pending</span>
            <span className="text-2xl font-black text-neutral-800 dark:text-rose-455 font-mono mt-1 block">
              {todos.filter(t => !t.completed).length}
            </span>
          </div>

          {/* Tile 4: Efficiency Rating */}
          <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-neutral-150 dark:border-neutral-855 flex flex-col justify-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 font-mono tracking-wide block text-center sm:text-left mb-1.5">Efficiency</span>
            <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <div 
                className="h-full bg-rose-500 rounded-full transition-all duration-300"
                style={{ width: `${todos.length > 0 ? (todos.filter(t => t.completed).length / todos.length) * 100 : 0}%` }}
              />
            </div>
            {todos.length > 0 ? (
              <span className="text-[9px] font-bold text-rose-500 text-right mt-1 font-mono">
                {todos.filter(t => t.completed).length === todos.length ? '★ All Done!' : 'Keep going!'}
              </span>
            ) : (
              <span className="text-[9px] font-semibold text-neutral-400 text-center sm:text-left mt-1 font-mono">
                Empty checklist
              </span>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
