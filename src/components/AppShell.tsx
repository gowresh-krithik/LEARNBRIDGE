import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Home,
  BookOpen,
  GitFork,
  FileText,
  Target,
  BarChart2,
  Bookmark,
  MessageCircle,
  Accessibility,
  User,
  Menu,
  X,
  Pin,
  PinOff,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Logo } from './Logo';
import { LanguageSquashToggle } from './ui/LanguageSquashToggle';
import { FlickeringFlame } from './ui/MicroAnimations';
import { SidebarAccessibilityPanel } from './ui/SidebarAccessibilityPanel';
import { TutorDrawer } from './ui/TutorDrawer';
import { getNodeById } from '../data/dataset';
import { getSubjectForConcept } from '../data/subjects';
import { getLocalizedTitle, UI_TEXT } from '../data/translations';
import { computeDailyStreak } from '../core/milestones';
import { useLearnBridge } from '../context/LearnBridgeContext';
import type { PageRoute } from '../types/learnbridge';

interface NavItem {
  route: PageRoute;
  labelKey: keyof typeof UI_TEXT.en.nav;
  icon: React.ComponentType<{ className?: string }>;
  matches?: PageRoute[];
}

const PRIMARY_NAV: NavItem[] = [
  { route: 'dashboard', labelKey: 'dashboard', icon: Home, matches: ['dashboard', 'onboarding'] },
  { route: 'topics', labelKey: 'topics', icon: BookOpen, matches: ['topics', 'learn'] },
  { route: 'revision', labelKey: 'revision', icon: Target, matches: ['revision', 'reassess', 'diagnostic'] },
  { route: 'bookmarks', labelKey: 'bookmarks', icon: Bookmark, matches: ['bookmarks'] },
  { route: 'analytics', labelKey: 'analytics', icon: BarChart2, matches: ['analytics'] },
];

const MOBILE_BOTTOM_NAV: NavItem[] = PRIMARY_NAV.slice(0, 4);

const SECONDARY_NAV: NavItem[] = [
  { route: 'graph', labelKey: 'graph', icon: GitFork, matches: ['graph', 'gaps'] },
  { route: 'documents', labelKey: 'documents', icon: FileText, matches: ['documents'] },
  { route: 'coach', labelKey: 'coach', icon: MessageCircle, matches: ['coach'] },
  { route: 'accessibility', labelKey: 'accessibility', icon: Accessibility, matches: ['accessibility'] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    route,
    navigate,
    isOnline,
    isSpeaking,
    speak,
    stopSpeech,
    setLanguage,
    toggleTheme,
    updateAccessibility,
    openTutorDrawer,
    selectedModuleFilter,
    user,
  } = useLearnBridge();

  const [pinned, setPinned] = useState(true);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
        if (mobileOpen) {
          setMobileOpen(false);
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

      // Alt + A: open drawer & focus Accessibility section
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const isDesktop = window.innerWidth >= 1024;
        if (isDesktop) {
          if (!pinned) {
            cancelCloseHover();
            setHoverExpanded(true);
          }
          setA11yOpen(true);
          window.setTimeout(() => {
            a11yPanelRef.current?.focus();
          }, 60);
        } else {
          setMobileOpen(true);
          setA11yOpen(true);
          window.setTimeout(() => {
            mobileA11yPanelRef.current?.focus();
          }, 60);
        }
        return;
      }

      // [ : toggle sidebar pin (desktop) or mobile drawer
      if (e.key === '[' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (window.innerWidth >= 1024) {
          cancelCloseHover();
          setHoverExpanded(false);
          setPinned((p) => !p);
        } else {
          setMobileOpen((o) => !o);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [a11yOpen, cancelCloseHover, isOverlayOpen, mobileOpen, pinned]);

  const lang = state.preferences.language;
  const t = UI_TEXT[lang];
  const vcMode = Boolean(state.accessibility.visuallyChallengedMode);
  const openGaps = state.gaps.filter((g) => !g.resolved).length;
  const bookmarkCount =
    (state.bookmarkedQuestionIds?.length ?? 0) + (state.bookmarkedConceptIds?.length ?? 0);
  const streak = computeDailyStreak(state);
  const currentNavLabel = t.nav[route] ?? t.nav.dashboard;
  const isDark = state.preferences.theme === 'dark';

  const isNavActive = (item: NavItem) =>
    item.matches ? item.matches.includes(route) : route === item.route;

  const handleNav = (next: PageRoute) => {
    navigate(next);
    setMobileOpen(false);
  };

  const handleReadPageSummary = () => {
    const main = document.getElementById('main-content');
    const text = main?.innerText.slice(0, 900) ?? currentNavLabel;
    speak(`${currentNavLabel}. ${text}`, lang);
  };

  // Build concise contextual breadcrumb for the slim 52px content-area header
  const buildBreadcrumb = (): { parent?: string; parentRoute?: PageRoute; current: string; backRoute?: PageRoute } => {
    const courseName = lang === 'ta' ? 'DC மின்சுற்றுகள்' : 'DC Circuits';
    if (route === 'diagnostic' && state.activeDiagnostic) {
      const node = getNodeById(state.activeDiagnostic.activeConceptId);
      const conceptLabel = node
        ? getLocalizedTitle(node.id, node.title, lang)
        : `#${state.activeDiagnostic.activeConceptId}`;
      return {
        parent: lang === 'ta' ? 'பயிற்சி' : 'Practice',
        parentRoute: 'topics',
        current: conceptLabel,
        backRoute: 'topics',
      };
    }
    if (route === 'learn') {
      const cid = state.activeLearnConceptId ?? state.targetConceptId;
      const node = getNodeById(cid);
      const mod = getSubjectForConcept(cid);
      return {
        parent: lang === 'ta' ? mod.titleTa : mod.titleEn,
        parentRoute: 'topics',
        current: node ? getLocalizedTitle(node.id, node.title, lang) : `#${cid}`,
        backRoute: 'topics',
      };
    }
    if (route === 'reassess') {
      const cid = state.activeReassessConceptId ?? state.targetConceptId;
      const node = getNodeById(cid);
      return {
        parent: lang === 'ta' ? 'மறுமதிப்பீடு' : 'Reassess',
        parentRoute: 'learn',
        current: node ? getLocalizedTitle(node.id, node.title, lang) : `#${cid}`,
        backRoute: 'learn',
      };
    }
    if (route === 'topics' && selectedModuleFilter !== 'All') {
      return {
        parent: courseName,
        parentRoute: 'dashboard',
        current: selectedModuleFilter,
      };
    }
    if (route === 'dashboard') {
      return { current: lang === 'ta' ? 'முகப்பு' : 'Home' };
    }
    return {
      parent: courseName,
      parentRoute: 'dashboard',
      current: currentNavLabel,
    };
  };

  const breadcrumb = buildBreadcrumb();
  const displayName = user
    ? user.displayName || user.email
    : state.preferences.displayName || (lang === 'ta' ? 'விருந்தினர்' : 'Guest learner');

  const renderNavButton = (
    item: NavItem,
    isCollapsed: boolean,
    badge?: { value: number; className: string },
    accentPurple = false
  ) => {
    const Icon = item.icon;
    const active = isNavActive(item);
    const label = t.nav[item.labelKey];

    return (
      <button
        key={item.route}
        type="button"
        onClick={() => handleNav(item.route)}
        aria-current={active ? 'page' : undefined}
        title={label}
        aria-label={label}
        className={`lb-tactile-btn group relative w-full flex items-center ${
          isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
        } py-2.5 rounded-xl text-sm whitespace-nowrap ${
          active
            ? accentPurple
              ? 'bg-purple-500/12 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400 font-semibold'
              : 'bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 font-semibold'
            : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] font-medium'
        }`}
      >
        {/* Crisp 3px left active indicator bar */}
        {active && (
          <span
            aria-hidden="true"
            className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${
              accentPurple ? 'bg-purple-600 dark:bg-purple-400' : 'bg-blue-600 dark:bg-blue-400'
            }`}
          />
        )}
        <Icon
          className={`lb-icon-wiggle w-[18px] h-[18px] shrink-0 ${
            active
              ? accentPurple
                ? 'text-purple-600 dark:text-purple-400'
                : 'text-blue-600 dark:text-blue-400'
              : accentPurple
              ? 'text-purple-500 dark:text-purple-400'
              : 'text-[#64748B] dark:text-[#94A3B8] group-hover:text-[#0F172A] dark:group-hover:text-[#F1F5F9]'
          }`}
          aria-hidden="true"
        />
        {!isCollapsed && <span className="truncate flex-1 text-left">{label}</span>}
        {!isCollapsed && badge && badge.value > 0 && (
          <span
            className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${badge.className}`}
          >
            {badge.value}
          </span>
        )}
      </button>
    );
  };

  const renderUtilityFooter = (isCollapsed: boolean) => (
    <div className="border-t border-[#E2E8F0] dark:border-[#2A3142] p-2.5 space-y-2 shrink-0">
      {!isCollapsed ? (
        <>
          {/* Streak Pill + Theme Toggle row */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <button
              type="button"
              onClick={() => handleNav('analytics')}
              title={lang === 'ta' ? 'தினசரி தொடர்ச்சி' : 'Daily learning streak'}
              aria-label={`${streak} day streak`}
              className="lb-tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-bold tabular-nums hover:bg-amber-500/20 whitespace-nowrap"
            >
              <FlickeringFlame active={streak > 0} size={15} />
              <span>
                {streak} {lang === 'ta' ? 'நாள்' : streak === 1 ? 'day' : 'days'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="lb-tactile-btn p-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-blue-500/40"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* EN / TA Language Squash Toggle (shown when Accessibility drawer is collapsed to avoid duplicate pickers) */}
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

          {/* Profile / Settings anchor */}
          <button
            type="button"
            onClick={() => handleNav('profile')}
            aria-current={route === 'profile' ? 'page' : undefined}
            className={`lb-tactile-btn relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
              route === 'profile'
                ? 'bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 font-semibold'
                : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {route === 'profile' && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-blue-600 dark:bg-blue-400"
              />
            )}
            <span className="w-7 h-7 rounded-lg border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {displayName}
              </p>
              {!isOnline ? (
                <p className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400">
                  <WifiOff className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>{t.common.offline}</span>
                </p>
              ) : (
                <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'ta' ? 'சுயவிவரம் & அமைப்புகள்' : 'Profile & Settings'}
                </p>
              )}
            </div>
          </button>
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 py-0.5">
          <button
            type="button"
            onClick={() => handleNav('analytics')}
            title={`${streak} day streak`}
            aria-label={`${streak} day streak`}
            className="lb-tactile-btn w-10 h-9 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center gap-0.5 text-[11px] font-bold tabular-nums"
          >
            <FlickeringFlame active={streak > 0} size={14} />
            <span>{streak}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Light mode' : 'Dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="lb-tactile-btn w-10 h-9 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] flex items-center justify-center"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setLanguage(lang === 'en' ? 'ta' : 'en')}
            title={lang === 'en' ? 'Switch to Tamil' : 'Switch to English'}
            aria-label={lang === 'en' ? 'Switch language to Tamil' : 'Switch language to English'}
            className="lb-tactile-btn w-10 h-9 rounded-xl bg-blue-600/10 border border-blue-500/25 text-blue-600 dark:text-blue-400 text-[11px] font-bold flex items-center justify-center"
          >
            {lang === 'en' ? 'EN' : 'த'}
          </button>

          <button
            type="button"
            onClick={() => handleNav('profile')}
            title={t.nav.profile}
            aria-label={t.nav.profile}
            className={`lb-tactile-btn relative w-10 h-9 rounded-xl flex items-center justify-center ${
              route === 'profile'
                ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400'
                : 'border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <User className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0D1117] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200">
      <a href="#main-content" className="skip-link">
        {lang === 'ta' ? 'முக்கியப் பகுதிக்குச் செல்லவும்' : 'Skip to main content'}
      </a>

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

      {/* Persistent Vertical Left Sidebar (Desktop) — fixed overlay when hover-expanded */}
      <aside
        aria-label={lang === 'ta' ? 'முக்கிய வழிசெலுத்தல்' : 'Primary navigation'}
        data-pinned={pinned ? 'true' : 'false'}
        data-expanded={isDesktopExpanded ? 'true' : 'false'}
        onMouseEnter={openHover}
        onMouseLeave={scheduleCloseHover}
        className={`hidden lg:flex flex-col fixed left-0 top-0 bottom-0 border-r border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#141821] lb-sidebar-ease z-50 ${
          isDesktopExpanded ? 'w-[232px]' : 'w-[72px]'
        } ${isOverlayOpen ? 'shadow-2xl shadow-black/25 dark:shadow-black/55' : ''}`}
      >
        {/* Simple Sidebar Top: Compact Logo + Pin / Lock Toggle */}
        <div
          className={`h-[52px] flex items-center border-b border-[#E2E8F0] dark:border-[#2A3142] shrink-0 ${
            !isDesktopExpanded ? 'justify-center px-2 gap-1' : 'justify-between px-4'
          }`}
        >
          {isDesktopExpanded && (
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
              aria-label="LearnBridge Home"
            >
              <Logo size={25} showWordmark />
            </button>
          )}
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
        </div>

        {/* Vertical Navigation Stack */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 flex flex-col gap-5">
          {!isDesktopExpanded && (
            <div className="flex justify-center pb-1">
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                aria-label="LearnBridge Home"
                className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Logo size={26} showWordmark={false} />
              </button>
            </div>
          )}

          <div className="space-y-1">
            {PRIMARY_NAV.map((item) =>
              renderNavButton(
                item,
                !isDesktopExpanded,
                item.route === 'bookmarks'
                  ? {
                      value: bookmarkCount,
                      className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                    }
                  : undefined
              )
            )}
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#2A3142] space-y-1">
            {isDesktopExpanded && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                {lang === 'ta' ? 'கருவிகள்' : 'Tools'}
              </p>
            )}
            {SECONDARY_NAV.map((item) =>
              renderNavButton(
                item,
                !isDesktopExpanded,
                item.route === 'graph'
                  ? {
                      value: openGaps,
                      className: 'bg-red-500/10 text-red-600 dark:text-red-400',
                    }
                  : undefined,
                item.route === 'coach'
              )
            )}
          </div>
        </nav>

        {/* Dedicated Quick Accessibility Controls */}
        <SidebarAccessibilityPanel
          expanded={isDesktopExpanded}
          open={a11yOpen}
          onToggleOpen={() => setA11yOpen((o) => !o)}
          onRequestExpand={() => {
            if (!pinned) {
              cancelCloseHover();
              setHoverExpanded(true);
            }
          }}
          triggerRef={a11yPanelRef}
        />

        {/* Bottom Utility Anchor */}
        {renderUtilityFooter(!isDesktopExpanded)}
      </aside>

      {/* Mobile / Touch subtle tap-to-open left-edge tab handle */}
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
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
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity duration-150"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#141821] border-r border-[#E2E8F0] dark:border-[#2A3142] flex flex-col h-full z-10 shadow-2xl">
            <div className="h-[52px] px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#2A3142] shrink-0">
              <Logo size={25} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-2 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-4">
              <div className="space-y-1">
                {PRIMARY_NAV.map((item) =>
                  renderNavButton(
                    item,
                    false,
                    item.route === 'bookmarks'
                      ? {
                          value: bookmarkCount,
                          className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                        }
                      : undefined
                  )
                )}
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#2A3142] space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  {lang === 'ta' ? 'கருவிகள்' : 'Tools'}
                </p>
                {SECONDARY_NAV.map((item) =>
                  renderNavButton(
                    item,
                    false,
                    item.route === 'graph'
                      ? {
                          value: openGaps,
                          className: 'bg-red-500/10 text-red-600 dark:text-red-400',
                        }
                      : undefined,
                    item.route === 'coach'
                  )
                )}
              </div>
            </nav>
            <SidebarAccessibilityPanel
              expanded
              open={a11yOpen}
              onToggleOpen={() => setA11yOpen((o) => !o)}
              triggerRef={mobileA11yPanelRef}
            />
            {renderUtilityFooter(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Minimalist Single-Line Contextual Header (52px tall) */}
        <header className="h-[52px] sticky top-0 z-20 bg-[#F8FAFC]/90 dark:bg-[#0D1117]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#2A3142] px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {/* Mobile drawer trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 rounded-xl text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Mobile compact brand mark */}
            <span className="lg:hidden shrink-0">
              <Logo size={24} showWordmark={false} />
            </span>

            {/* Desktop contextual back arrow on deep learning/practice views */}
            {breadcrumb.backRoute && (
              <button
                type="button"
                onClick={() => handleNav(breadcrumb.backRoute!)}
                aria-label="Go back"
                className="hidden lg:inline-flex items-center justify-center p-1 -ml-1 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#E2E8F0]/60 dark:hover:bg-[#1E2330] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            {/* Single-line contextual breadcrumb / page title */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              {breadcrumb.parent && (
                <>
                  <button
                    type="button"
                    onClick={() => breadcrumb.parentRoute && handleNav(breadcrumb.parentRoute)}
                    className="hidden sm:inline text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
                  >
                    {breadcrumb.parent}
                  </button>
                  <ChevronRight
                    className="hidden sm:inline w-3.5 h-3.5 text-[#94A3B8] shrink-0"
                    aria-hidden="true"
                  />
                </>
              )}
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {breadcrumb.current}
              </span>
            </nav>
          </div>

          {/* Slim screen-specific quick actions only */}
          <div className="flex items-center gap-2 shrink-0">
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeech}
                aria-label={t.common.stopReading}
                className="lb-tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] text-blue-600 dark:text-blue-400 whitespace-nowrap"
              >
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.common.stopReading}</span>
              </button>
            )}

            {/* Mobile compact streak pill (desktop streak lives anchored in bottom of sidebar) */}
            <button
              type="button"
              onClick={() => handleNav('analytics')}
              aria-label={`${streak} day streak`}
              className="lg:hidden lb-tactile-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-bold tabular-nums whitespace-nowrap"
            >
              <FlickeringFlame active={streak > 0} size={14} />
              <span>{streak}</span>
            </button>

            {/* Quick contextual AI Tutor shortcut on lesson/practice views */}
            {(route === 'learn' || route === 'diagnostic' || route === 'reassess') && (
              <button
                type="button"
                onClick={() => openTutorDrawer()}
                className="lb-tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-purple-600 dark:text-purple-400 bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/15 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{lang === 'ta' ? 'ஆசிரியர்' : 'Tutor'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Dedicated Visually Challenged Mode Guidance Bar */}
        {vcMode && (
          <div
            role="region"
            aria-label="Audio-first visually challenged mode controls"
            className="bg-blue-600 text-white px-4 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold"
          >
            <div className="flex items-center gap-2 font-medium">
              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'ta'
                  ? 'ஒலி-முன்னுரிமை அணுகல்தன்மை முறை இயக்கத்தில் உள்ளது'
                  : 'Accessible audio-first mode active'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReadPageSummary}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-blue-700 font-semibold"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'ta' ? 'இப்பக்கத்தைப் படி' : 'Read this page'}
              </button>
              <button
                type="button"
                onClick={() => updateAccessibility({ visuallyChallengedMode: false })}
                className="underline underline-offset-2 opacity-90 hover:opacity-100"
              >
                {lang === 'ta' ? 'அணை' : 'Exit mode'}
              </button>
            </div>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full min-w-0 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-12 overflow-x-clip focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Compact Bottom Icon Bar (4 Core Tabs) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#141821]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-[#2A3142] grid grid-cols-4 h-[60px]"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item);
          const mobileLabel = t.nav[item.labelKey];
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] transition-colors px-1 ${
                active
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8] font-medium'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-6 h-[2.5px] rounded-b-full bg-blue-600 dark:bg-blue-400"
                />
              )}
              <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
              <span className="truncate max-w-full">{mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Contextual Slide-Over AI Learning Companion */}
      <TutorDrawer />
    </div>
  );
}
