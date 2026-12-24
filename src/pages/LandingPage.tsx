import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GitFork,
  Globe2,
  Play,
  Stethoscope,
  Volume2,
  Eye,
  Type,
  Sparkles,
  Zap,
  Menu,
  X,
  Pin,
  PinOff,
  Sun,
  Moon,
  LogIn,
  Accessibility as AccessibilityIcon,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { LanguageSquashToggle } from '../components/ui/LanguageSquashToggle';
import { CorrectBurst, FlickeringFlame } from '../components/ui/MicroAnimations';
import { SidebarAccessibilityPanel } from '../components/ui/SidebarAccessibilityPanel';
import { UI_TEXT } from '../data/translations';
import { KNOWLEDGE_GRAPH } from '../data/dataset';
import { computeDailyStreak } from '../core/milestones';
import { useLearnBridge } from '../context/LearnBridgeContext';

const PREVIEW_NODES = [
  { id: 1, label: 'Addition', x: 58, y: 120, state: 'mastered' as const },
  { id: 4, label: 'Division', x: 185, y: 65, state: 'mastered' as const },
  { id: 11, label: 'Resistance', x: 185, y: 175, state: 'learning' as const },
  { id: 13, label: 'I = V / R', x: 330, y: 65, state: 'learning' as const },
  { id: 16, label: 'Series R', x: 330, y: 175, state: 'gap' as const },
  { id: 17, label: 'Series Current', x: 470, y: 120, state: 'objective' as const },
];

const PREVIEW_EDGES = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 5],
];

const MINI_QUIZ_OPTIONS = [
  { id: 'A', label: '2 A', value: 2 },
  { id: 'B', label: '4 A', value: 4 },
  { id: 'C', label: '6 A', value: 6 },
  { id: 'D', label: '12 A', value: 12 },
];

export function LandingPage() {
  const { state, navigate, startDiagnostic, setLanguage, toggleTheme } = useLearnBridge();
  const [selectedPreview, setSelectedPreview] = useState<number>(16);
  const [miniChoice, setMiniChoice] = useState<number | null>(null);
  const [burstCount, setBurstCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'overview' | 'method' | 'preview' | 'inclusive'>('overview');

  const leaveTimerRef = useRef<number | null>(null);
  const a11yPanelRef = useRef<HTMLButtonElement | null>(null);
  const mobileA11yPanelRef = useRef<HTMLButtonElement | null>(null);

  const isDesktopExpanded = pinned || hoverExpanded;
  const isOverlayOpen = !pinned && hoverExpanded;

  const cancelCloseHover = useCallback(() => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const openHover = useCallback(() => {
    cancelCloseHover();
    if (!pinned) {
      setHoverExpanded(true);
    }
  }, [cancelCloseHover, pinned]);

  const scheduleCloseHover = useCallback(() => {
    cancelCloseHover();
    if (!pinned) {
      leaveTimerRef.current = window.setTimeout(() => {
        setHoverExpanded(false);
        leaveTimerRef.current = null;
      }, 280);
    }
  }, [cancelCloseHover, pinned]);

  useEffect(() => {
    return () => {
      cancelCloseHover();
    };
  }, [cancelCloseHover]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('lb-sidebar-collapsed', !pinned);
    return () => {
      root.classList.remove('lb-sidebar-collapsed');
    };
  }, [pinned]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        } else if (isOverlayOpen) {
          cancelCloseHover();
          setHoverExpanded(false);
          setA11yOpen(false);
        } else if (a11yOpen) {
          setA11yOpen(false);
        }
        return;
      }

      if (isEditable) return;

      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (window.innerWidth >= 1024) {
          if (!pinned) {
            cancelCloseHover();
            setHoverExpanded(true);
          }
          setA11yOpen(true);
          window.setTimeout(() => a11yPanelRef.current?.focus(), 60);
        } else {
          setMobileMenuOpen(true);
          setA11yOpen(true);
          window.setTimeout(() => mobileA11yPanelRef.current?.focus(), 60);
        }
        return;
      }

      if (e.key === '[' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (window.innerWidth >= 1024) {
          cancelCloseHover();
          setHoverExpanded(false);
          setPinned((p) => !p);
        } else {
          setMobileMenuOpen((o) => !o);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [a11yOpen, cancelCloseHover, isOverlayOpen, mobileMenuOpen, pinned]);

  const lang = state.preferences.language;
  const t = UI_TEXT[lang];
  const nodeDetail = KNOWLEDGE_GRAPH.nodes.find((n) => n.id === selectedPreview);
  const isDark = state.preferences.theme === 'dark';
  const streak = computeDailyStreak(state);

  const jumpTo = (id: 'overview' | 'method' | 'preview' | 'inclusive') => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    if (id === 'overview') {
      window.scrollTo({ top: 0, behavior: state.accessibility.reducedMotion ? 'auto' : 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({
      behavior: state.accessibility.reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const renderSidebarContent = (inDrawer = false, isRail = false) => (
    <>
      <div
        className={`h-[52px] flex items-center border-b border-[#E2E8F0] dark:border-[#2A3142] shrink-0 ${
          isRail ? 'justify-center px-2 gap-1' : 'justify-between px-4'
        }`}
      >
        {!isRail && (
          <a
            href="#/landing"
            onClick={(e) => {
              e.preventDefault();
              jumpTo('overview');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          >
            <Logo size={25} />
          </a>
        )}
        {inDrawer ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              cancelCloseHover();
              setHoverExpanded(false);
              setPinned((p) => !p);
            }}
            aria-label={
              pinned
                ? lang === 'ta'
                  ? 'பக்கப்பட்டியை விடுவி (மிதவை திறப்பு)'
                  : 'Unpin sidebar (enable left-edge hover auto-hide)'
                : lang === 'ta'
                ? 'பக்கப்பட்டியைப் பொருத்து'
                : 'Pin sidebar open'
            }
            aria-pressed={pinned}
            title={
              pinned
                ? 'Unpin sidebar · hover left edge to open ([)'
                : 'Pin sidebar open ([)'
            }
            className={`lb-tactile-btn p-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              pinned
                ? 'text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/15'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]'
            }`}
          >
            {pinned ? (
              <Pin className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PinOff className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-5">
        {isRail && (
          <div className="flex justify-center pb-1">
            <button
              type="button"
              onClick={() => jumpTo('overview')}
              aria-label="LearnBridge Home"
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Logo size={26} showWordmark={false} />
            </button>
          </div>
        )}

        <div className="space-y-1">
          {(
            [
              { id: 'overview', label: lang === 'ta' ? 'முகப்பு' : 'Overview', icon: Zap },
              { id: 'method', label: lang === 'ta' ? 'கற்றல் முறை' : 'How it works', icon: Stethoscope },
              { id: 'preview', label: lang === 'ta' ? 'கற்றல் பயணம்' : 'Learning map', icon: GitFork },
              { id: 'inclusive', label: lang === 'ta' ? 'அணுகல்தன்மை' : 'Accessibility', icon: AccessibilityIcon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpTo(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? 'location' : undefined}
                className={`lb-tactile-btn group relative w-full flex items-center ${
                  isRail ? 'justify-center px-2' : 'gap-3 px-3'
                } py-2.5 rounded-xl text-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 font-semibold'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] font-medium'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-blue-600 dark:bg-blue-400"
                  />
                )}
                <Icon className="lb-icon-wiggle w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                {!isRail && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        <div className="px-0.5 space-y-2">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('dashboard');
            }}
            title={t.startLearning}
            aria-label={t.startLearning}
            className={`lb-tactile-btn w-full inline-flex items-center justify-center ${
              isRail ? 'p-2.5' : 'gap-2 px-4 py-2.5'
            } rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1`}
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
            {!isRail && <span>{t.startLearning}</span>}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('auth');
            }}
            title={t.nav.auth}
            aria-label={t.nav.auth}
            className={`lb-tactile-btn w-full inline-flex items-center justify-center ${
              isRail ? 'p-2' : 'gap-2 px-4 py-2'
            } rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] hover:border-blue-500/40 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isRail && <span>{t.nav.auth}</span>}
          </button>
        </div>
      </nav>

      {/* Dedicated Quick Accessibility Controls */}
      <SidebarAccessibilityPanel
        expanded={!isRail}
        open={a11yOpen}
        onToggleOpen={() => setA11yOpen((o) => !o)}
        onRequestExpand={() => {
          if (!inDrawer && !pinned) {
            cancelCloseHover();
            setHoverExpanded(true);
          }
        }}
        triggerRef={inDrawer ? mobileA11yPanelRef : a11yPanelRef}
      />

      {/* Bottom utility strip */}
      <div className="border-t border-[#E2E8F0] dark:border-[#2A3142] p-2.5 space-y-2 shrink-0">
        {!isRail ? (
          <>
            <div className="flex items-center justify-between gap-2 px-0.5">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                aria-label={`${streak} day streak`}
                className="lb-tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <FlickeringFlame active={streak > 0} size={14} />
                <span>{streak}</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light mode' : 'Dark mode'}
                className="lb-tactile-btn p-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
            {!a11yOpen && (
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] pl-1">
                  {lang === 'ta' ? 'மொழி' : 'Language'}
                </span>
                <LanguageSquashToggle
                  language={lang}
                  onChange={setLanguage}
                  reducedMotion={state.accessibility.reducedMotion}
                />
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 py-0.5">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              title={`${streak} day streak`}
              aria-label={`${streak} day streak`}
              className="lb-tactile-btn w-10 h-9 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center gap-0.5 text-[11px] font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <FlickeringFlame active={streak > 0} size={14} />
              <span>{streak}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Light mode' : 'Dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="lb-tactile-btn w-10 h-9 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setLanguage(lang === 'en' ? 'ta' : 'en')}
              title={lang === 'en' ? 'Switch to Tamil' : 'Switch to English'}
              aria-label={lang === 'en' ? 'Switch language to Tamil' : 'Switch language to English'}
              className="lb-tactile-btn w-10 h-9 rounded-xl bg-blue-600/10 border border-blue-500/25 text-blue-600 dark:text-blue-400 text-[11px] font-bold flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {lang === 'en' ? 'EN' : 'த'}
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0D1117] text-[#0F172A] dark:text-[#F1F5F9] transition-colors">
      {/* Desktop layout spacer so hover-expanding the unpinned sidebar never shifts content */}
      <div
        aria-hidden="true"
        className={`hidden lg:block shrink-0 lb-sidebar-ease ${
          pinned ? 'w-[232px]' : 'w-[72px]'
        }`}
      />

      {/* Invisible far-left edge hover trigger strip (desktop, when unpinned) */}
      {!pinned && (
        <div
          aria-hidden="true"
          data-testid="left-edge-hover-trigger"
          onMouseEnter={openHover}
          onMouseLeave={scheduleCloseHover}
          className="hidden lg:block fixed left-0 top-0 bottom-0 w-[14px] z-40"
        />
      )}

      {/* Persistent Desktop Vertical Left Sidebar */}
      <aside
        aria-label="LearnBridge navigation"
        data-pinned={pinned ? 'true' : 'false'}
        data-expanded={isDesktopExpanded ? 'true' : 'false'}
        onMouseEnter={openHover}
        onMouseLeave={scheduleCloseHover}
        className={`hidden lg:flex flex-col fixed left-0 top-0 bottom-0 border-r border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#141821] lb-sidebar-ease z-50 ${
          isDesktopExpanded ? 'w-[232px]' : 'w-[72px]'
        } ${isOverlayOpen ? 'shadow-2xl shadow-black/25 dark:shadow-black/55' : ''}`}
      >
        {renderSidebarContent(false, !isDesktopExpanded)}
      </aside>

      {/* Mobile / Touch subtle tap-to-open left-edge tab handle */}
      {!mobileMenuOpen && (
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label={
            lang === 'ta'
              ? 'வழிசெலுத்தல் மற்றும் அணுகல்தன்மைப் பலகையைத் திற'
              : 'Open navigation and accessibility drawer'
          }
          title={lang === 'ta' ? 'வழிசெலுத்தல் & அணுகல்தன்மை' : 'Menu & Accessibility'}
          className="lg:hidden fixed left-0 top-1/2 -translate-y-1/2 z-30 w-2.5 h-16 rounded-r-full bg-blue-500/45 hover:bg-blue-500/80 active:bg-blue-600 focus-visible:w-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 transition-all shadow-sm"
        />
      )}

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#141821] border-r border-[#E2E8F0] dark:border-[#2A3142] flex flex-col h-full shadow-2xl">
            {renderSidebarContent(true, false)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Slim Mobile Top Header (hidden on desktop where vertical left sidebar lives) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-[#F8FAFC]/90 dark:bg-[#0D1117]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#2A3142] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-1.5 -ml-1.5 rounded-xl text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Logo size={24} />
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="lb-tactile-btn px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap"
          >
            {lang === 'ta' ? 'தொடங்கு' : 'Start'}
          </button>
        </header>

        <main>
        {/* Hero Split */}
        <section className="bg-[#F8FAFC] dark:bg-[#0D1117]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-4">
                  {lang === 'ta'
                    ? 'DC மின்சுற்றுகள் · ஆங்கிலம் & தமிழ் · ஆஃப்லைன் ஆதரவு'
                    : 'DC Circuits · English & தமிழ் · Works offline'}
                </p>

                <h1 className="text-balance text-4xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#0F172A] dark:text-[#F1F5F9] mb-6">
                  {t.tagline}
                </h1>

                <p className="text-base sm:text-lg text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-xl mb-8">
                  {t.heroSub}
                </p>

                <div className="flex flex-wrap items-center gap-3 mb-7">
                  <button
                    type="button"
                    onClick={() => startDiagnostic(17, true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    {t.exploreDemo}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('onboarding')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-semibold hover:border-blue-500/50 transition-colors whitespace-nowrap"
                  >
                    {lang === 'ta' ? 'தொடக்க அமைப்பு' : 'Set up preferences'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <button
                    type="button"
                    onClick={() => setLanguage(lang === 'ta' ? 'en' : 'ta')}
                    className="inline-flex items-center gap-1.5 hover:text-[#0F172A] dark:hover:text-white underline underline-offset-4"
                  >
                    <Globe2 className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
                    {lang === 'ta' ? 'Read in English' : 'தமிழில் படிக்க'}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="hover:text-[#0F172A] dark:hover:text-white underline underline-offset-4"
                  >
                    {state.preferences.theme === 'dark'
                      ? lang === 'ta' ? 'ஒளி வடிவமைப்பு' : 'Light theme'
                      : lang === 'ta' ? 'இருண்ட வடிவமைப்பு' : 'Dark theme'}
                  </button>
                </div>
              </motion.div>

              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-sm">
                  {/* Top card header */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Zap className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {lang === 'ta' ? 'நேரடி மாதிரி கேள்வி' : 'Try a quick check'}
                        </p>
                        <p className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                          Concept #17 · Series Current
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-[11px] font-bold tabular-nums shrink-0">
                      <FlickeringFlame active size={14} />
                      {miniChoice === 4 ? '1' : '0'}
                    </span>
                  </div>

                  {/* Minimal inline vector schematic */}
                  <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] px-4 py-3.5">
                    <svg
                      viewBox="0 0 360 88"
                      className="w-full h-auto"
                      role="img"
                      aria-label="24 volt battery connected in series with 4 ohm and 2 ohm resistors"
                    >
                      <path
                        d="M42 42 V28 H118 M172 28 H220 M274 28 H318 V62 H42"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        fill="none"
                        className="text-[#64748B] dark:text-[#94A3B8]"
                      />
                      {/* Battery */}
                      <rect x="26" y="42" width="32" height="20" rx="5" fill="#3B82F6" opacity="0.16" stroke="#3B82F6" strokeWidth="1.2" />
                      <line x1="34" y1="48" x2="50" y2="48" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" />
                      <line x1="38" y1="56" x2="46" y2="56" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" />
                      <text x="42" y="80" textAnchor="middle" fontSize="11" fontWeight="700" fill="#3B82F6">
                        24 V
                      </text>
                      {/* Resistor 4Ω */}
                      <rect x="118" y="16" width="54" height="24" rx="6" fill="#F59E0B" opacity="0.18" stroke="#F59E0B" strokeWidth="1.8" />
                      <text x="145" y="32" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#D97706">
                        4 Ω
                      </text>
                      {/* Resistor 2Ω */}
                      <rect x="220" y="16" width="54" height="24" rx="6" fill="#10B981" opacity="0.18" stroke="#10B981" strokeWidth="1.8" />
                      <text x="247" y="32" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#059669">
                        2 Ω
                      </text>
                      {/* Animated current arrow dot */}
                      <circle cx="196" cy="28" r="3.5" fill="#3B82F6" className="lb-pixel-dot" />
                      <text x="196" y="80" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748B">
                        R_total = 4 + 2 = ?   ·   I = V / R
                      </text>
                    </svg>
                  </div>

                  {/* Prompt + 2x2 Tactile MCQ grid */}
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {lang === 'ta'
                        ? '24 V மின்சுற்றில் 4 Ω மற்றும் 2 Ω தொடர் இணைப்பில் உள்ளன. மின்னோட்டம் (I) என்ன?'
                        : 'What is the current (I) flowing through this series circuit?'}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {MINI_QUIZ_OPTIONS.map((opt) => {
                        const selected = miniChoice === opt.value;
                        const isRight = opt.value === 4;
                        let style =
                          'border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#141821] hover:border-blue-500/60 text-[#0F172A] dark:text-[#F1F5F9]';
                        if (selected && isRight) {
                          style = 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
                        } else if (selected && !isRight) {
                          style = 'border-red-500 bg-red-500/12 text-red-600 dark:text-red-300';
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setMiniChoice(opt.value);
                              if (opt.value === 4) setBurstCount((c) => c + 1);
                            }}
                            className={`lb-tactile-btn flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border-2 text-sm font-mono font-semibold tabular-nums ${style}`}
                          >
                            <span className="flex items-center gap-2">
                              <span className="text-[11px] opacity-70">{opt.id}</span>
                              <span>{opt.label}</span>
                            </span>
                            {selected && isRight && <CorrectBurst triggerKey={burstCount} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Instant micro-feedback */}
                  <div className="min-h-[42px] rounded-xl px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] text-xs flex items-center justify-between gap-3">
                    {miniChoice === null ? (
                      <span className="text-[#64748B] dark:text-[#94A3B8]">
                        {lang === 'ta'
                          ? 'ஒரு விடையைத் தட்டி உடனடிப் பின்னூட்டத்தைப் பாருங்கள்.'
                          : 'Tap an option to see instant diagnostic feedback.'}
                      </span>
                    ) : miniChoice === 4 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {lang === 'ta'
                          ? 'சரி! 4 + 2 = 6 Ω, பிறகு I = 24 ÷ 6 = 4 A.'
                          : 'Spot on! R_total = 4 + 2 = 6 Ω, so I = 24 ÷ 6 = 4 A.'}
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        {lang === 'ta'
                          ? 'குறிப்பு: முதலில் 4 Ω மற்றும் 2 Ω ஆகியவற்றைக் கூட்டவும்.'
                          : 'Hint: Add both series resistors first (4 + 2 = 6 Ω), then divide 24 V.'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => startDiagnostic(17, true)}
                      className="shrink-0 font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      {lang === 'ta' ? 'முழுப் பயிற்சி' : 'Full check →'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Grounded dataset facts */}
            <div className="mt-14 pt-8 border-t border-[#E2E8F0] dark:border-[#2A3142] grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { value: '30', label: lang === 'ta' ? 'இணைந்த கருத்துக்கள்' : 'Connected concepts' },
                { value: '56', label: lang === 'ta' ? 'முன்னறிவுத் தொடர்புகள்' : 'Prerequisite links' },
                { value: '90 / 60', label: lang === 'ta' ? 'கண்டறிதல் / மறுமதிப்பீடு' : 'Check & reassessment items' },
                { value: 'EN · தமிழ்', label: lang === 'ta' ? 'இருமொழிக் கல்வி' : 'Bilingual lessons & audio' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">{stat.value}</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Diagnose -> Bridge -> Reassess */}
        <section id="method" className="scroll-mt-16 bg-white dark:bg-[#141821] border-y border-[#E2E8F0] dark:border-[#2A3142] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 items-center mb-12">
              <div className="lg:col-span-7">
                <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
                  {lang === 'ta'
                    ? 'ஒவ்வொரு தவறுக்கும் பின்னுள்ள காரணத்தைக் கண்டறியுங்கள்.'
                    : 'A calm cycle that respects how real understanding grows.'}
                </h2>
                <p className="mt-3 text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
                  {lang === 'ta'
                    ? 'LearnBridge ஒரு தவறான விடையுடன் நின்றுவிடாமல், எந்த அடிப்படைக் கருத்து விடுபட்டுள்ளது என்பதைக் கண்டறிந்து எளிமையாகக் கற்றுத்தருகிறது.'
                    : 'Instead of simply marking answers right or wrong, LearnBridge identifies the foundation that needs attention, teaches it gently, and checks understanding before moving forward.'}
                </p>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-500 lb-float" aria-hidden="true" />
                      {lang === 'ta' ? 'கற்றல் சுழற்சி' : 'Live mastery loop'}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      3 steps
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {[
                      { icon: Stethoscope, label: 'Diagnose', tone: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/25' },
                      { icon: BookOpen, label: 'Bridge', tone: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25' },
                      { icon: CheckCircle2, label: 'Master', tone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25' },
                    ].map((s, idx) => {
                      const Icon = s.icon;
                      return (
                        <React.Fragment key={s.label}>
                          <div className={`flex-1 rounded-xl border p-3 flex flex-col items-center gap-1.5 ${s.tone}`}>
                            <Icon className="w-4 h-4" aria-hidden="true" />
                            <span className="text-[11px] font-semibold">{s.label}</span>
                          </div>
                          {idx < 2 && (
                            <span className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                              <span className="w-1 h-1 rounded-full bg-blue-500/60 lb-pixel-dot" style={{ animationDelay: `${idx * 180}ms` }} />
                              <span className="w-1 h-1 rounded-full bg-blue-500 lb-pixel-dot" style={{ animationDelay: `${idx * 180 + 120}ms` }} />
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      <span>{lang === 'ta' ? 'கருத்து #16 → #17 தேர்ச்சி' : 'Concept #16 → #17 progress'}</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">2 / 2</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#2A3142] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-emerald-500 lb-progress-bar lb-progress-shimmer" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  icon: Stethoscope,
                  accent: 'text-blue-600 dark:text-blue-400',
                  title: lang === 'ta' ? 'கண்டறி (Diagnose)' : 'Diagnose',
                  body:
                    lang === 'ta'
                      ? 'மின்னழுத்தம், பிரிவு அல்லது அலகு குழப்பங்களைக் கண்டறிந்து தொடர்புடைய முன்னறிவைச் சோதிக்கிறது.'
                      : 'Short, stress-free questions with an “I’m not sure” option uncover whether a slip is conceptual, algebraic, unit-based, or visual.',
                },
                {
                  step: '02',
                  icon: BookOpen,
                  accent: 'text-amber-600 dark:text-amber-400',
                  title: lang === 'ta' ? 'பாலம் அமை (Bridge)' : 'Bridge',
                  body:
                    lang === 'ta'
                      ? 'எளிய விளக்கம், நிஜ வாழ்க்கை ஒப்பீடு, படிப்படியான எடுத்துக்காட்டு மற்றும் தமிழ் குரல் ஆதரவு.'
                      : 'Focused micro-lessons let you switch between simple explanations, real-world analogies, diagrams, Tamil, and spoken formulas.',
                },
                {
                  step: '03',
                  icon: CheckCircle2,
                  accent: 'text-emerald-600 dark:text-emerald-400',
                  title: lang === 'ta' ? 'மறுமதிப்பீடு (Reassess)' : 'Reassess',
                  body:
                    lang === 'ta'
                      ? 'புதிய கேள்விகளில் இரண்டு சுயாதீன சரியான விடைகள் அளித்தால் மட்டுமே தேர்ச்சி பதிவு செய்யப்படுகிறது.'
                      : 'Two fresh, independently solved checks confirm understanding so mastery is genuine before returning to your main goal.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B]"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className={`font-mono text-xs font-semibold ${item.accent}`}>{item.step}</span>
                      <Icon className={`w-5 h-5 ${item.accent}`} aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-2">{item.title}</h3>
                    <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Graph Preview */}
        <section id="preview" className="scroll-mt-16 bg-[#F8FAFC] dark:bg-[#0D1117]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-3 flex items-center gap-1.5">
                  <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
                  {lang === 'ta' ? 'ஊடாடும் முன்னறிவு வரைபடம்' : 'Interactive learning map'}
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] mb-4 text-balance">
                  {lang === 'ta'
                    ? 'ஒவ்வொரு கருத்தும் எதன் மீது கட்டப்பட்டுள்ளது என்பதைப் பாருங்கள்.'
                    : 'See how Series Current builds on earlier concepts.'}
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed mb-6">
                  {lang === 'ta'
                    ? 'வலதுபுறம் உள்ள கணுவைத் தேர்ந்தெடுத்து, 24 V · 4 Ω + 2 Ω எடுத்துக்காட்டில் ஏன் தொடர் மின்தடை முக்கியம் என்பதைக் காணுங்கள்.'
                    : 'Select a concept node to see why revisiting Series Resistance makes Series Current feel straightforward in the 24 V, 4 Ω + 2 Ω circuit.'}
                </p>
                <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] mb-6">
                  <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">Concept #{selectedPreview}</p>
                  <p className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">{nodeDetail?.title}</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1.5">
                    Builds on:{' '}
                    {nodeDetail?.requires.length
                      ? nodeDetail.requires.map((id) => KNOWLEDGE_GRAPH.nodes.find((n) => n.id === id)?.title).join(' · ')
                      : 'Foundational root concept'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('graph')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {lang === 'ta' ? 'முழு 30-கருத்து வரைபடத்தைத் திற' : 'Explore all 30 concepts'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white p-4 sm:p-6">
                <svg viewBox="0 0 540 240" className="w-full h-auto" role="group" aria-label="Interactive prerequisite path preview">
                  <defs>
                    <marker id="lbArrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <polygon points="0 0, 8 3, 0 6" fill="#64748B" />
                    </marker>
                  </defs>
                  {PREVIEW_EDGES.map(([fromIdx, toIdx]) => {
                    const a = PREVIEW_NODES[fromIdx];
                    const b = PREVIEW_NODES[toIdx];
                    return (
                      <line
                        key={`${a.id}-${b.id}`}
                        x1={a.x + 44}
                        y1={a.y}
                        x2={b.x - 48}
                        y2={b.y}
                        stroke="#64748B"
                        strokeWidth="1.8"
                        markerEnd="url(#lbArrow)"
                      />
                    );
                  })}
                  {PREVIEW_NODES.map((n) => {
                    const active = selectedPreview === n.id;
                    const fill =
                      n.state === 'mastered'
                        ? '#ECFDF5'
                        : n.state === 'gap'
                        ? '#FEF2F2'
                        : n.state === 'objective'
                        ? '#8B5CF6'
                        : '#EFF6FF';
                    const stroke =
                      n.state === 'mastered'
                        ? '#10B981'
                        : n.state === 'gap'
                        ? '#EF4444'
                        : n.state === 'objective'
                        ? '#7C3AED'
                        : '#3B82F6';
                    const textFill = n.state === 'objective' ? '#FFFFFF' : '#0F172A';
                    return (
                      <g
                        key={n.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect concept ${n.label}`}
                        onClick={() => setSelectedPreview(n.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedPreview(n.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <rect
                          x={n.x - 48}
                          y={n.y - 22}
                          width="96"
                          height="44"
                          rx="10"
                          fill={fill}
                          stroke={active ? '#0F172A' : stroke}
                          strokeWidth={active ? 2.6 : 1.6}
                        />
                        <text
                          x={n.x}
                          y={n.y + 4}
                          textAnchor="middle"
                          fontSize="11.5"
                          fontWeight="600"
                          fill={textFill}
                        >
                          {n.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#64748B]">
                  <span className="text-emerald-700 font-medium">Emerald · Mastered</span>
                  <span className="text-red-600 font-medium">Red · Needs practice</span>
                  <span className="text-blue-600 font-medium">Blue · In progress</span>
                  <span className="text-purple-600 font-medium">Purple · Current focus</span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* Inclusive & Multilingual Section */}
        <section id="inclusive" className="scroll-mt-16 bg-white dark:bg-[#141821] border-t border-[#E2E8F0] dark:border-[#2A3142] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 grid grid-cols-2 gap-3.5 content-center">
              {[
                {
                  icon: Globe2,
                  color: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
                  badge: 'EN · தமிழ்',
                  title: lang === 'ta' ? 'இருமொழி மாற்றம்' : 'Instant Bilingual',
                  desc: lang === 'ta' ? 'முன்னேற்றத்தை இழக்காமல் மொழியை மாற்றுங்கள்.' : 'Switch English and Tamil mid-question.',
                },
                {
                  icon: Volume2,
                  color: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
                  badge: 'Audio',
                  title: lang === 'ta' ? 'குரல் வாசிப்பு' : 'Spoken Formulas',
                  desc: '“I equals V divided by R.”',
                },
                {
                  icon: Type,
                  color: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
                  badge: 'A / A+',
                  title: lang === 'ta' ? 'எழுத்து அளவு' : 'Comfort Sizing',
                  desc: lang === 'ta' ? 'வசதியான எழுத்து அளவு & உயர் மாறுபாடு.' : 'Scalable text & high-contrast theme.',
                },
                {
                  icon: Eye,
                  color: 'bg-purple-500/12 text-purple-600 dark:text-purple-400',
                  badge: 'Calm',
                  title: lang === 'ta' ? 'குறைந்த அசைவு' : 'Reduced Motion',
                  desc: lang === 'ta' ? 'கவனச் சிதறலற்ற எளிய இடைமுகம்.' : 'Respects system motion settings.',
                },
              ].map((tile) => {
                const Icon = tile.icon;
                return (
                  <div
                    key={tile.title}
                    className="lb-card-lift rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`lb-icon-wiggle w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tile.color}`}>
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        {tile.badge}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{tile.title}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
                        {tile.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
                {lang === 'ta'
                  ? 'அனைத்து மாணவர்களுக்காகவும் வடிவமைக்கப்பட்டது.'
                  : 'Designed to welcome every kind of learner.'}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                {lang === 'ta'
                  ? 'குரல் வழிகாட்டல், பேச்சு வேகக் கட்டுப்பாடு, உயர் மாறுபாடு, எளிய கற்றல் பாதை மற்றும் முழு தமிழ் ஆதரவு ஆகியவை உள்ளமைக்கப்பட்டுள்ளன.'
                  : 'Turn on the dedicated audio-first mode for simplified navigation, spoken formula readings, structured diagram descriptions, adjustable text size, reduced motion, and seamless English and Tamil support.'}
              </p>
              <div className="grid sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B]">
                  <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Audio-first accessible mode
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    Structured lists, screen reader labels, and spoken math equivalents.
                  </p>
                </div>
                <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B]">
                  <Globe2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Bilingual learning
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    Switch between English and Tamil mid-lesson without losing your place or progress.
                  </p>
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => navigate('accessibility')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Explore accessibility options
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <Logo size={22} />
            <span>© {new Date().getFullYear()} LearnBridge</span>
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('dashboard')} className="hover:text-[#0F172A] dark:hover:text-white">
              {t.nav.dashboard}
            </button>
            <button type="button" onClick={() => navigate('documents')} className="hover:text-[#0F172A] dark:hover:text-white">
              {t.nav.documents}
            </button>
            <button type="button" onClick={() => navigate('accessibility')} className="hover:text-[#0F172A] dark:hover:text-white">
              {t.nav.accessibility}
            </button>
          </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
