import React, { useState } from 'react';
import { 
  Calendar, AlertCircle, CheckCircle2, XCircle, TrendingDown, 
  HelpCircle, ChevronRight, Sparkles, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { Habit, Category, Priority } from '../types';

interface WeeklySummaryProps {
  habits: Habit[];
}

export default function WeeklySummary({ habits }: WeeklySummaryProps) {
  const [activeTab, setActiveTab] = useState<'trends' | 'missed'>('trends');

  // Generate the last 7 days including today, sorted chronologically from 6 days ago -> today
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return {
      dateString: d.toISOString().split('T')[0],
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      isToday: i === 0,
    };
  }).reverse();

  // Calculate stats per day
  const dailyStats = last7Days.map(day => {
    const totalCount = habits.length;
    const completedCount = habits.filter(h => h.history && h.history.includes(day.dateString)).length;
    const rate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    return {
      ...day,
      completedCount,
      totalCount,
      rate,
    };
  });

  // Calculate missed trends per habit
  const habitTrendAnalysis = habits.map(habit => {
    const historySet = new Set(habit.history || []);
    let completions = 0;
    let misses = 0;
    const detailedDays = last7Days.map(day => {
      const completed = historySet.has(day.dateString);
      if (completed) completions++;
      else misses++;
      return {
        ...day,
        completed,
      };
    });

    return {
      habit,
      completions,
      misses,
      detailedDays,
      missRate: Math.round((misses / 7) * 100),
    };
  });

  // Identify "At Risk" habits (at least 2 misses in 7 days, or High Priority with any miss)
  const atRiskHabits = habitTrendAnalysis.filter(trend => {
    if (trend.habit.priority === 'high' && trend.misses > 0) return true;
    return trend.misses >= 2;
  }).sort((a, b) => b.misses - a.misses);

  // Generate automated trend text/alerts
  const getWeeklyInsight = () => {
    if (habits.length === 0) {
      return "Start your logging journey by registering at least one habit tracking routine.";
    }

    const missedCount = habitTrendAnalysis.reduce((sum, h) => sum + h.misses, 0);
    const totalOpportunities = habits.length * 7;
    const overallCompletionRate = totalOpportunities > 0 
      ? Math.round(((totalOpportunities - missedCount) / totalOpportunities) * 100) 
      : 100;

    if (overallCompletionRate === 100) {
      return "Prefect streak! 🌟 Your discipline is rock-solid. All habits checked off for the last 7 days.";
    }

    if (overallCompletionRate >= 80) {
      return `Superb consistency! You achieved an ${overallCompletionRate}% completion rate this week. Keep protecting your streak.`;
    }

    // Identify day with the most misses
    const worstDay = [...dailyStats].sort((a, b) => {
      // Rates are completion percentages, lowest completion = worst day
      if (a.totalCount === 0) return 1;
      if (b.totalCount === 0) return -1;
      return a.rate - b.rate;
    })[0];

    let insightText = `Your completion rate sits at ${overallCompletionRate}% this week. `;
    if (worstDay && worstDay.rate < 60 && worstDay.totalCount > 0) {
      insightText += `Your lowest performance was on ${worstDay.dayName} (${worstDay.rate}% completed). `;
    }

    if (atRiskHabits.length > 0) {
      insightText += `Target "${atRiskHabits[0].habit.name}" to prevent losing your momentum.`;
    }

    return insightText;
  };

  const getPriorityBadgeColor = (prio: Priority) => {
    switch (prio) {
      case 'high': return 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-450';
      case 'medium': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-450';
      case 'low': return 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-450';
    }
  };

  return (
    <div 
      className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 md:p-6 custom-card-shadow flex flex-col justify-between"
      id="weekly_summary_card"
    >
      {/* Card Header & Tabs */}
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
          <div className="space-y-0.5">
            <h3 className="font-extrabold text-xs text-neutral-800 dark:text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-rose-500" />
              Weekly Summary & Missed Trends
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Analyses for the last 7 days of logs and consistency gaps
            </p>
          </div>

          <div className="flex bg-neutral-100 dark:bg-neutral-950 p-1 rounded-xl shrink-0 border border-neutral-200 dark:border-neutral-800">
            <button
              onClick={() => setActiveTab('trends')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'trends'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              7-Day Heatmap
            </button>
            <button
              onClick={() => setActiveTab('missed')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                activeTab === 'missed'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              Missed Trends {atRiskHabits.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-550 animate-pulse"></span>
              )}
            </button>
          </div>
        </div>

        {/* Dynamic tabs render content */}
        {habits.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl bg-white/40 dark:bg-black/10">
            <p className="text-xs text-neutral-400 dark:text-neutral-550 font-medium">Create a habit today to unlock automated weekly performance digests!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeTab === 'trends' ? (
              <div className="space-y-4">
                {/* 7-day row heatmap blocks */}
                <div className="grid grid-cols-7 gap-1.5 md:gap-2 text-center">
                  {dailyStats.map((day) => {
                    // Decide color density based on rate
                    let bgDensity = 'bg-neutral-100 dark:bg-neutral-950 text-neutral-400';
                    let borderDensity = 'border-neutral-200 dark:border-neutral-800';
                    if (day.totalCount > 0) {
                      if (day.rate === 100) {
                        bgDensity = 'bg-emerald-500 text-white';
                        borderDensity = 'border-emerald-600';
                      } else if (day.rate >= 60) {
                        bgDensity = 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400';
                        borderDensity = 'border-emerald-200 dark:border-emerald-900';
                      } else if (day.rate > 0) {
                        bgDensity = 'bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-450';
                        borderDensity = 'border-rose-100 dark:border-rose-900/60';
                      } else {
                        bgDensity = 'bg-neutral-100 dark:bg-neutral-950 text-neutral-400';
                        borderDensity = 'border-neutral-200 dark:border-neutral-850';
                      }
                    }

                    return (
                      <div 
                        key={day.dateString}
                        className={`flex flex-col p-2.5 rounded-xl border transition-all ${borderDensity} ${bgDensity}`}
                      >
                        <span className="text-[10px] font-bold font-mono tracking-wider uppercase block opacity-75">
                          {day.dayName}
                        </span>
                        <span className="text-sm font-extrabold tracking-tight font-mono block my-1">
                          {day.dayNum}
                        </span>
                        <span className="text-[9px] font-black font-mono tracking-tighter opacity-80 block truncate">
                          {day.totalCount > 0 ? `${day.rate}%` : 'N/A'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Legend & stats index summaries */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-[10px] font-bold text-neutral-500 dark:text-neutral-450 border-t border-neutral-150 dark:border-neutral-850/60">
                  <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-mono">
                    <span className="text-[9px] text-neutral-400 dark:text-neutral-500">LEGEND:</span>
                    <span className="flex items-center gap-0.5"><span className="w-2.5 h-2.5 bg-neutral-100 dark:bg-neutral-950 rounded border border-neutral-200 dark:border-neutral-850"></span> 0%</span>
                    <span className="flex items-center gap-0.5"><span className="w-2.5 h-2.5 bg-rose-50 dark:bg-rose-950/20 rounded border border-rose-200 dark:border-rose-900"></span> 1% - 59%</span>
                    <span className="flex items-center gap-0.5"><span className="w-2.5 h-2.5 bg-emerald-100 dark:bg-emerald-950/40 rounded border border-emerald-200 dark:border-emerald-850"></span> 60% - 99%</span>
                    <span className="flex items-center gap-0.5"><span className="w-2.5 h-2.5 bg-emerald-500 rounded border border-emerald-600"></span> 100%</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* At risk / missed items list */}
                {atRiskHabits.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 border border-dashed border-emerald-200 dark:border-emerald-950/40 rounded-xl bg-emerald-50/20 dark:bg-emerald-950/5 text-center">
                    <ShieldCheck className="w-7 h-7 text-emerald-500 mb-1.5" />
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest font-mono">NO MISS TRENDS DETECTED</p>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 px-4 mt-0.5 max-w-sm">
                      Outstanding work! All high-priority targets and consecutive completions are safe this week.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1 custom-scrollbar">
                    {atRiskHabits.map(({ habit, completions, misses, missRate }) => (
                      <div 
                        key={habit.id}
                        className="flex items-center justify-between gap-3 border border-neutral-150 dark:border-neutral-850 bg-white dark:bg-neutral-950/40 p-2.5 rounded-xl text-xs hover:border-rose-300/30 transition-all"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-neutral-805 dark:text-neutral-150 truncate max-w-[150px]">
                              {habit.name}
                            </span>
                            <span className={`text-[8px] uppercase font-bold px-1 rounded font-mono ${getPriorityBadgeColor(habit.priority)}`}>
                              {habit.priority}
                            </span>
                            {habit.priority === 'high' && (
                              <span className="flex items-center gap-0.5 text-[8px] font-black text-rose-650 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1 rounded border border-rose-100 dark:border-rose-900 font-mono">
                                <AlertTriangle className="w-2.5 h-2.5" /> High Stakes
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-neutral-450 dark:text-neutral-500 truncate mt-0.5">
                            Missed <span className="font-bold text-rose-500 font-mono">{misses} times</span> out of the last 7 days.
                          </p>
                        </div>

                        {/* Miss rate indicator circle/pill */}
                        <div className="text-right shrink-0">
                          <span className="text-[9px] font-bold font-mono text-neutral-400 uppercase block leading-tight">Gaps</span>
                          <span className="text-sm font-black text-rose-500 dark:text-rose-450 font-mono">
                            {missRate}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Insight Footer */}
      <div className="mt-4 pt-3.5 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-550 dark:text-neutral-400 leading-relaxed font-medium bg-neutral-100/50 dark:bg-black/10 p-3 rounded-xl flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-rose-550 mt-0.5 shrink-0 animate-pulse" />
        <p className="flex-1">
          <strong className="font-bold uppercase font-mono tracking-wider text-[9px] text-neutral-405 dark:text-neutral-500 block mb-0.5">Aura's Performance digest</strong>
          {getWeeklyInsight()}
        </p>
      </div>
    </div>
  );
}
