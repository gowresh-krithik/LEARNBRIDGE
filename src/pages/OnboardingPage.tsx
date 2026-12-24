import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { UI_TEXT } from '../data/translations';
import { useLearnBridge } from '../context/LearnBridgeContext';
import type { Language } from '../types/learnbridge';

export function OnboardingPage() {
  const { state, updatePreferences, updateAccessibility, setLanguage, navigate } = useLearnBridge();
  const [name, setName] = useState(state.preferences.displayName);
  const [educationLevel, setEducationLevel] = useState(state.preferences.educationLevel);
  const [difficulty, setDifficulty] = useState(state.preferences.explanationDifficulty);
  const [learningStyle, setLearningStyle] = useState(state.preferences.learningStyle);
  const [dailyGoal, setDailyGoal] = useState(state.preferences.dailyGoal ?? 2);
  const [readAloud, setReadAloud] = useState(state.accessibility.readAloud);
  const [highContrast, setHighContrast] = useState(state.accessibility.highContrast);
  const [lowBandwidth, setLowBandwidth] = useState(state.accessibility.lowBandwidth);

  const lang = state.preferences.language;
  const t = UI_TEXT[lang];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePreferences({
      displayName: name.trim(),
      educationLevel,
      explanationDifficulty: difficulty,
      learningStyle,
      dailyGoal,
      onboardingCompleted: true,
    });
    updateAccessibility({
      readAloud,
      highContrast,
      lowBandwidth,
    });
    navigate('dashboard');
  };

  return (
    <div className="max-w-2xl mx-auto py-4">
      <div className="mb-8">
        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-2">
          {lang === 'ta'
            ? 'தொடக்க அமைப்பு · அனைத்துக் கேள்விகளும் விருப்பத்திற்குரியவை'
            : 'Optional setup · Skip anytime'}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {lang === 'ta'
            ? 'உங்கள் கற்றல் சூழலைத் தனிப்பயனாக்குங்கள்'
            : 'Set up your learning space'}
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-2">
          {lang === 'ta'
            ? 'விளக்க மொழி மற்றும் அணுகல்தன்மை விருப்பங்களைத் தேர்ந்தெடுக்கவும். தனிப்பட்ட குறைபாடு விவரங்கள் எதுவும் தேவையில்லை.'
            : 'Pick how you like explanations and reading comfort. You can change any of these later.'}
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <label
            htmlFor="onboard-name"
            className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
          >
            {lang === 'ta' ? 'அழைக்க வேண்டிய பெயர் (விருப்பம்)' : 'What should we call you? (optional)'}
          </label>
          <input
            id="onboard-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder={lang === 'ta' ? 'உதாரணமாக: அன்பரசன்' : 'e.g. Priya or Student'}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#94A3B8] focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2">
              {lang === 'ta' ? 'விருப்ப மொழி' : 'Preferred language'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['en', 'ta'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition-colors ${
                    lang === code
                      ? 'bg-blue-600 text-white border-transparent'
                      : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/50'
                  }`}
                >
                  {code === 'en' ? 'English' : 'தமிழ்'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="onboard-edu"
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2"
            >
              {lang === 'ta' ? 'கல்வி நிலை (விருப்பம்)' : 'Education level (optional)'}
            </label>
            <select
              id="onboard-edu"
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value as typeof educationLevel)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-500"
            >
              <option value="">{lang === 'ta' ? 'தவிர்க்கவும்' : 'Prefer to skip'}</option>
              <option value="high_school">{lang === 'ta' ? 'உயர்நிலைப் பள்ளி' : 'High school'}</option>
              <option value="diploma">{lang === 'ta' ? 'பட்டயம் (Diploma)' : 'Diploma / Polytechnic'}</option>
              <option value="undergraduate">{lang === 'ta' ? 'இளங்கலைப் பொறியியல்' : 'Undergraduate'}</option>
              <option value="self_learner">{lang === 'ta' ? 'சுய கற்றல்' : 'Self-learner'}</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="onboard-diff"
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2"
            >
              {lang === 'ta' ? 'விளக்கத்தின் எளிமை' : 'Explanation style'}
            </label>
            <select
              id="onboard-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-500"
            >
              <option value="simple">{lang === 'ta' ? 'மிக எளிய விளக்கம்' : 'Simple & step-by-step'}</option>
              <option value="standard">{lang === 'ta' ? 'நிலையான விளக்கம்' : 'Standard'}</option>
              <option value="detailed">{lang === 'ta' ? 'விரிவான விளக்கம்' : 'Detailed with derivations'}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="onboard-style"
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2"
            >
              {lang === 'ta' ? 'கற்றல் விருப்பம்' : 'Learning preference'}
            </label>
            <select
              id="onboard-style"
              value={learningStyle}
              onChange={(e) => setLearningStyle(e.target.value as typeof learningStyle)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-500"
            >
              <option value="mixed">{lang === 'ta' ? 'கலப்பு முறை' : 'Balanced mix'}</option>
              <option value="visual">{lang === 'ta' ? 'வரைபடங்கள் மூலம்' : 'Circuit diagrams & visuals'}</option>
              <option value="step_by_step">{lang === 'ta' ? 'தீர்க்கப்பட்ட எடுத்துக்காட்டுகள்' : 'Worked examples first'}</option>
              <option value="audio">{lang === 'ta' ? 'ஆடியோ / குரல் வழிகாட்டல்' : 'Audio & spoken explanations'}</option>
            </select>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2">
            {lang === 'ta' ? 'தினசரி இலக்கு (விருப்பம்)' : 'Optional daily pace'}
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

        <fieldset className="pt-4 border-t border-[#E2E8F0] dark:border-[#2A3142] space-y-3">
          <legend className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2">
            {lang === 'ta'
              ? 'அணுகல்தன்மை மற்றும் இணைய விருப்பங்கள் (விருப்பம்)'
              : 'Reading & connection comfort (optional)'}
          </legend>
          <label className="flex items-center gap-3 text-sm text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={readAloud}
              onChange={(e) => setReadAloud(e.target.checked)}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
            <span>
              {lang === 'ta'
                ? 'கருத்துக்களையும் பின்னூட்டத்தையும் சத்தமாகப் படிக்கவும்'
                : 'Automatically read feedback aloud'}
            </span>
          </label>
          <label className="flex items-center gap-3 text-sm text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
            <span>
              {lang === 'ta'
                ? 'உயர் மாறுபாட்டு வண்ண முறை (High contrast)'
                : 'Enable high-contrast display'}
            </span>
          </label>
          <label className="flex items-center gap-3 text-sm text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={lowBandwidth}
              onChange={(e) => setLowBandwidth(e.target.checked)}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
            <span>
              {lang === 'ta'
                ? 'குறைந்த இணைய வேக முறை (Low bandwidth)'
                : 'Prefer low-bandwidth text-first mode'}
            </span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <button
            type="button"
            onClick={() => {
              updatePreferences({ onboardingCompleted: true });
              navigate('dashboard');
            }}
            className="text-sm font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            {t.common.skip}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
          >
            {t.common.save}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
