import React, { useState } from 'react';
import { Download, LogIn, LogOut, Trash2 } from 'lucide-react';
import { Surface } from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';

export function ProfilePage() {
  const { state, user, updatePreferences, toggleTheme, resetAllData, navigate, signOut } = useLearnBridge();
  const [name, setName] = useState(state.preferences.displayName);
  const [dailyGoal, setDailyGoal] = useState(state.preferences.dailyGoal ?? 2);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePreferences({ displayName: name.trim(), dailyGoal });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'learnbridge_learner_profile.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-2xl space-y-6 mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Profile & Preferences
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Manage your account, daily learning pace, theme, or export your data anytime.
        </p>
      </div>

      {/* Account */}
      <Surface className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Account</p>
          <p className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
            {user ? user.displayName || user.email : 'Guest mode (saved locally)'}
          </p>
          {user && <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{user.email}</p>}
        </div>
        {user ? (
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            Sign in with Google
          </button>
        )}
      </Surface>

      {/* Preferences Form */}
      <Surface className="p-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
              Preferred display name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2">
              Optional daily learning goal
            </span>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 5].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setDailyGoal(goal)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    dailyGoal === goal
                      ? 'bg-blue-600 text-white border-transparent'
                      : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/50'
                  }`}
                >
                  {goal} {goal === 1 ? 'check' : 'checks'} / day
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#2A3142]">
            <span className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">
              Appearance: {state.preferences.theme === 'dark' ? 'Dark' : 'Light'}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 transition-colors"
            >
              Switch to {state.preferences.theme === 'dark' ? 'light' : 'dark'}
            </button>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              Save changes
            </button>
            {savedNotice && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Saved.</span>
            )}
          </div>
        </form>
      </Surface>

      {/* Data Export & Delete */}
      <Surface className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          Data privacy & reset
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export profile JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Reset all local data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resetAllData()}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </Surface>
    </div>
  );
}
