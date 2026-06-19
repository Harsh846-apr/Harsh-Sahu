import React from 'react';
import { Award, Zap, Flame, CheckCircle2, AwardIcon, TrendingUp, Trophy, Lock } from 'lucide-react';
import { Achievement, UserProfile } from '../types';

interface AchievementsProps {
  achievements: Achievement[];
  profile: UserProfile;
}

export default function Achievements({ achievements, profile }: AchievementsProps) {
  // Compute milestones status
  const unlockedCount = achievements.filter(a => a.unlockedAt !== null).length;
  const totalCount = achievements.length;
  const progressPercent = Math.round((unlockedCount / totalCount) * 100);

  const getIconComponent = (iconName: string, unlocked: boolean) => {
    const size = 26;
    const colorClass = unlocked ? "text-amber-500" : "text-neutral-400 dark:text-neutral-600";
    
    switch (iconName) {
      case 'CheckCircle': return <CheckCircle2 size={size} className={colorClass} />;
      case 'Zap': return <Zap size={size} className={colorClass} />;
      case 'Flame': return <Flame size={size} className={colorClass} />;
      case 'TrendingUp': return <TrendingUp size={size} className={colorClass} />;
      default: return <Award size={size} className={colorClass} />;
    }
  };

  const getMilestoneGradient = (unlocked: boolean, index: number) => {
    if (!unlocked) return 'from-neutral-100 to-neutral-200 dark:from-neutral-800 dark:to-neutral-900 border-neutral-200 dark:border-neutral-800 opacity-60';
    
    // Unlocked presets
    const gradients = [
      'from-amber-500 to-orange-600 border-amber-500 text-amber-500',
      'from-rose-500 to-pink-600 border-rose-500 text-rose-500',
      'from-indigo-500 to-purple-600 border-indigo-500 text-indigo-500',
      'from-emerald-500 to-teal-600 border-emerald-500 text-emerald-500',
      'from-violet-500 to-fuchsia-600 border-violet-500 text-violet-500',
    ];
    return gradients[index % gradients.length];
  };

  return (
    <div className="space-y-6">
      {/* 6. Gamification Hero Panel */}
      <div className="bg-neutral-900 border border-neutral-800 text-white rounded-3xl p-6 relative overflow-hidden custom-card-shadow">
        {/* Subtle decorative background canvas */}
        <span className="absolute right-0 bottom-0 opacity-10 font-black text-9xl font-mono select-none pointer-events-none transform translate-y-8 translate-x-4">
          XP
        </span>

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6 z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-amber-500 animate-bounce" />
              <span className="text-xs font-bold tracking-wider font-mono uppercase text-amber-500">
                Gamification System Active
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Character Hall of Fame
            </h2>
            <p className="text-xs text-neutral-400 mt-1 max-w-md">
              Complete your habits to trigger real-time XP accumulation, level up your character, and unlock rare collection badges.
            </p>
          </div>

          <div className="bg-neutral-800/80 border border-neutral-700/50 rounded-2xl p-4 min-w-[200px] text-center">
            <span className="text-xs font-bold text-neutral-400 block uppercase tracking-wider">Achievements Unlocked</span>
            <div className="text-3xl font-black font-mono mt-0.5 text-amber-500">
              {unlockedCount} / {totalCount}
            </div>
            <div className="w-full h-1.5 bg-neutral-700 rounded-full mt-2.5 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-neutral-500 font-mono mt-1.5 block">
              {progressPercent}% COMPLETE
            </span>
          </div>
        </div>
      </div>

      {/* Grid displaying the rare badge collection items */}
      <div className="space-y-4">
        <h3 className="font-bold text-neutral-800 dark:text-neutral-250 text-base">Unlocks & Achievements ({unlockedCount})</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((ach, idx) => {
            const isUnlocked = ach.unlockedAt !== null;

            return (
              <div 
                key={ach.id}
                className={`relative overflow-hidden bg-white dark:bg-neutral-900 border rounded-2xl p-5 custom-card-shadow transition-all duration-300 flex gap-4 ${
                  isUnlocked 
                    ? 'border-amber-500/20 hover:border-amber-500/40 bg-amber-50/5 dark:bg-amber-950/2' 
                    : 'border-neutral-200 dark:border-neutral-800 dark:bg-neutral-950/20'
                }`}
              >
                {/* Visual badge container */}
                <div className={`w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center border-2 ${
                  isUnlocked 
                    ? 'bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-950 shadow-md border-amber-500' 
                    : 'bg-neutral-50 border-neutral-200 dark:bg-neutral-950 dark:border-neutral-800 border-dashed'
                }`}>
                  {isUnlocked ? (
                    getIconComponent(ach.icon, true)
                  ) : (
                    <Lock size={18} className="text-neutral-400 dark:text-neutral-600" />
                  )}
                </div>

                {/* Badge text information */}
                <div className="flex-1 min-w-0 pr-2">
                  <div className="flex items-baseline justify-between">
                    <h4 className={`font-bold truncate text-sm ${isUnlocked ? 'text-neutral-800 dark:text-neutral-200' : 'text-neutral-400 dark:text-neutral-600'}`}>
                      {ach.title}
                    </h4>
                    <span className={`text-[9px] font-bold font-mono shrink-0 px-1.5 py-0.5 rounded ${
                      isUnlocked 
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' 
                        : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-500'
                    }`}>
                      +{ach.xpBonus} XP
                    </span>
                  </div>
                  
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    {ach.description}
                  </p>

                  <div className="mt-3.5 flex justify-between items-center text-[10px] font-bold font-mono">
                    <span className={isUnlocked ? 'text-amber-600 dark:text-amber-500' : 'text-neutral-400 dark:text-neutral-600'}>
                      {isUnlocked ? 'UNLOCKED' : 'LOCKED'}
                    </span>
                    
                    {isUnlocked && ach.unlockedAt ? (
                      <span className="text-neutral-400 font-medium">
                        {new Date(ach.unlockedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    ) : (
                      <span className="text-neutral-400 font-medium font-sans">
                        Task Trigger: {ach.targetCount} count
                      </span>
                    )}
                  </div>
                </div>

                {/* Radiant lock glow accent on unlocked badges */}
                {isUnlocked && (
                  <span className="absolute right-0 top-0 bottom-0 w-1 bg-amber-500" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
