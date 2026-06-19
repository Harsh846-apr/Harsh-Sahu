import React, { useRef } from 'react';
import { 
  Settings as SettingsIcon, Bell, Moon, Sun, Download, 
  Upload, Trash2, User, HelpCircle, ShieldAlert, Check, RefreshCw 
} from 'lucide-react';
import { UserProfile, AppSettings } from '../types';

interface SettingsProps {
  profile: UserProfile;
  settings: AppSettings;
  onLoginGoogle: () => void;
  onLogout: () => void;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  onExport: () => void;
  onImport: (jsonString: string) => void;
  onWipe: () => void;
}

export default function Settings({
  profile,
  settings,
  onLoginGoogle,
  onLogout,
  onUpdateSettings,
  onExport,
  onImport,
  onWipe
}: SettingsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const data = event.target?.result as string;
      if (data) {
        onImport(data);
      }
    };
    reader.readAsText(file);
    // Reset file input value to allow uploading same file again
    e.target.value = '';
  };

  const triggerImportUpload = () => {
    fileInputRef.current?.click();
  };

  const checkWipeLocalDb = () => {
    if (window.confirm("CRITICAL WARNING: Are you sure you want to completely erase all habits, streaks, levels, and achievements? This action is irreversible.")) {
      onWipe();
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      
      {/* 1. Account Settings Module */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 custom-card-shadow">
        <h3 className="font-bold text-neutral-800 dark:text-white text-base flex items-center gap-2 mb-4 font-sans">
          <User className="w-5 h-5 text-rose-500" /> Account Identity
        </h3>
        
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-5 bg-neutral-50 dark:bg-neutral-950 p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full border border-neutral-300 dark:border-neutral-700 bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center overflow-hidden">
              {profile.photoUrl ? (
                <img src={profile.photoUrl} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User className="w-5 h-5 text-neutral-500" />
              )}
            </div>
            <div>
              <h4 className="font-bold text-neutral-800 dark:text-neutral-200 text-sm">
                {profile.displayName}
              </h4>
              <p className="text-xs text-neutral-500 font-mono">
                {profile.isGuest ? 'Offline Local-Only Profile' : profile.email}
              </p>
            </div>
          </div>

          <div>
            {profile.isGuest ? (
              <button 
                id="google_login_btn"
                onClick={onLoginGoogle}
                className="w-full sm:w-auto bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border font-semibold px-4 py-2 text-xs rounded-xl hover:opacity-90 active:scale-95 transition cursor-pointer"
              >
                Connect Google Account
              </button>
            ) : (
              <button 
                onClick={onLogout}
                className="w-full sm:w-auto bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 font-semibold px-4 py-2 text-xs rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950/40 active:scale-95 transition cursor-pointer"
              >
                Disconnect Account
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Preferences & Theme Toggle */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 custom-card-shadow">
        <h3 className="font-bold text-neutral-800 dark:text-white text-base flex items-center gap-2 mb-5 font-sans">
          <SettingsIcon className="w-5 h-5 text-rose-500" /> System Preferences
        </h3>

        <div className="space-y-5">
          {/* Theme selection toggle */}
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-neutral-800 dark:text-neutral-200 text-sm">Appearance Canvas</h4>
              <p className="text-xs text-neutral-500 mt-0.5">Choose your preferred visual styling theme.</p>
            </div>
            <div className="flex bg-neutral-100 dark:bg-neutral-950 p-1 rounded-xl border border-neutral-200 dark:border-neutral-800">
              <button 
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`p-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold select-none cursor-pointer transition ${
                  settings.theme === 'light' 
                    ? 'bg-white text-neutral-800 shadow dark:bg-neutral-800 dark:text-white' 
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-white'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500" /> Light
              </button>
              <button 
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`p-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold select-none cursor-pointer transition ${
                  settings.theme === 'dark' 
                    ? 'bg-neutral-800 text-white shadow' 
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-white'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" /> Dark
              </button>
            </div>
          </div>

          <hr className="border-neutral-100 dark:border-neutral-800" />

          {/* Desktop reminders toggle */}
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-neutral-800 dark:text-neutral-200 text-sm">System reminders</h4>
              <p className="text-xs text-neutral-500 mt-0.5">Trigger OS-native notifications based on habit schedules.</p>
            </div>
            
            <button 
              onClick={() => onUpdateSettings({ enableNotifications: !settings.enableNotifications })}
              className={`w-11 h-6 rounded-full p-1 transition-all pointer-events-auto cursor-pointer ${
                settings.enableNotifications ? 'bg-rose-500' : 'bg-neutral-200 dark:bg-neutral-800'
              }`}
            >
              <div className={`bg-white h-4 w-4 rounded-full shadow transition-all transform ${
                settings.enableNotifications ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Alert timer scheduling input */}
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-neutral-800 dark:text-neutral-200 text-sm">Daily Reminder Alarm</h4>
              <p className="text-xs text-neutral-500 mt-0.5">Configure schedule window for routine alarms.</p>
            </div>
            
            <input 
              type="time" 
              value={settings.reminderTime}
              onChange={(e) => onUpdateSettings({ reminderTime: e.target.value })}
              className="px-3 py-1.5 rounded-xl border bg-neutral-50 border-neutral-200 dark:bg-neutral-950 dark:border-neutral-800 text-xs font-bold font-mono text-neutral-800 dark:text-white focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>
      </div>

      {/* 3. Data Portability & Backup */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 custom-card-shadow">
        <h3 className="font-bold text-neutral-800 dark:text-white text-base flex items-center gap-2 mb-4 font-sans">
          <Download className="w-5 h-5 text-rose-500" /> Data Portability
        </h3>
        
        <p className="text-xs text-neutral-500 mb-5">
          All habits, completions, and game achievements are stored locally in the secure platform registry. Download JSON backups to restore values safely cross-environment.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button 
            onClick={onExport}
            className="flex items-center justify-center gap-2 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 py-3 rounded-2xl text-xs font-bold transition-all hover:border-neutral-400 dark:bg-neutral-950 dark:text-neutral-400 dark:border-neutral-800 cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4 text-emerald-500" /> Export Data Backup
          </button>

          <button 
            onClick={triggerImportUpload}
            className="flex items-center justify-center gap-2 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 py-3 rounded-2xl text-xs font-bold transition-all hover:border-neutral-400 dark:bg-neutral-950 dark:text-neutral-400 dark:border-neutral-800 cursor-pointer active:scale-95"
          >
            <Upload className="w-4 h-4 text-indigo-500" /> Import JSON Backup
          </button>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImportFileChange} 
            accept=".json" 
            className="hidden" 
          />
        </div>
      </div>

      {/* 4. Wipe Data and Safety Panel */}
      <div className="bg-rose-50/40 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-900/40 rounded-3xl p-6">
        <h3 className="font-bold text-rose-700 dark:text-rose-400 text-base flex items-center gap-2 mb-2 font-sans">
          <ShieldAlert className="w-5 h-5" /> Danger Zone
        </h3>
        <p className="text-xs text-rose-600 dark:text-rose-400/80 mb-4 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl">
          Warning: Erasing indices will wipe all databases and clean user session indices.
        </p>
        
        <button 
          onClick={checkWipeLocalDb}
          className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 tracking-wide cursor-pointer active:scale-95 transition-all shadow-md shadow-rose-600/10"
        >
          <Trash2 className="w-4 h-4" /> Erase Database indices
        </button>
      </div>

    </div>
  );
}
