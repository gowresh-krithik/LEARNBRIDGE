import React, { useState } from 'react';
import { ArrowLeft, LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import { Logo } from '../components/Logo';
import { UI_TEXT } from '../data/translations';
import { useLearnBridge } from '../context/LearnBridgeContext';

export function AuthPage() {
  const { state, user, signInGoogle, signOut, navigate } = useLearnBridge();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lang = state.preferences.language;
  const t = UI_TEXT[lang];

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInGoogle();
      navigate(state.preferences.onboardingCompleted ? 'dashboard' : 'onboarding');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      setError(msg.includes('popup-closed') ? 'Sign-in window was closed before completing.' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0D1117] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] rounded-2xl p-8">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {t.common.back}
        </button>

        <Logo size={32} className="mb-6" wordmarkClassName="text-[#0F172A] dark:text-[#F1F5F9]" />

        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] mb-2">
          {lang === 'ta' ? 'LearnBridge இல் உள்நுழையவும்' : 'Welcome to LearnBridge'}
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed mb-6">
          {lang === 'ta'
            ? 'உங்கள் கற்றல் முன்னேற்றம் மற்றும் விருப்பங்களை மேகக்கணியில் சேமிக்க Google மூலம் உள்நுழையவும், அல்லது விருந்தினராகத் தொடரவும்.'
            : 'Sync your progress, focus areas, and accessibility settings across devices with Google, or continue privately in guest mode.'}
        </p>

        {user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3">
              <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {user.displayName || 'Signed-in learner'}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] truncate">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              {lang === 'ta' ? 'முகப்புக்குச் செல்லவும்' : 'Go to Home'}
            </button>
            <button
              type="button"
              onClick={() => signOut()}
              className="w-full py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-medium hover:bg-[#F8FAFC] dark:hover:bg-[#1E2330] transition-colors"
            >
              {t.signOut}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {loading ? 'Connecting...' : t.signInGoogle}
            </button>

            <button
              type="button"
              onClick={() => navigate(state.preferences.onboardingCompleted ? 'dashboard' : 'onboarding')}
              className="w-full py-3 px-4 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-semibold hover:border-blue-500 transition-colors"
            >
              {t.continueGuest}
            </button>

            {error && (
              <p
                role="alert"
                className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl p-3"
              >
                {error}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#2A3142] flex items-start gap-2.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            {lang === 'ta'
              ? 'அத்தியாவசியக் கற்றல் விருப்பங்கள் மட்டுமே சேமிக்கப்படுகின்றன. குறைபாடுகள் குறித்த தகவல்கள் எப்போதும் கேட்கப்படாது.'
              : 'LearnBridge stores only essential learning progress. Disclosure of any disability is never required, and local offline learning always works without an account.'}
          </p>
        </div>
      </div>
    </div>
  );
}
