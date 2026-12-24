import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { MagneticButtons } from './components/MagneticButtons';
import { LearnBridgeProvider, useLearnBridge } from './context/LearnBridgeContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { TopicsPage } from './pages/TopicsPage';
import { DiagnosticPage } from './pages/DiagnosticPage';
import { KnowledgeGraphPage } from './pages/KnowledgeGraphPage';
import { CoachPage } from './pages/CoachPage';
import { GapsPage } from './pages/GapsPage';
import { LearnPage } from './pages/LearnPage';
import { ReassessPage } from './pages/ReassessPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { RevisionPage } from './pages/RevisionPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { AccessibilityPage } from './pages/AccessibilityPage';
import { ProfilePage } from './pages/ProfilePage';

function RouteRenderer() {
  const { route } = useLearnBridge();

  if (route === 'landing') return <LandingPage />;
  if (route === 'auth') return <AuthPage />;

  return (
    <AppShell>
      {route === 'onboarding' && <OnboardingPage />}
      {route === 'dashboard' && <DashboardPage />}
      {route === 'topics' && <TopicsPage />}
      {route === 'diagnostic' && <DiagnosticPage />}
      {route === 'graph' && <KnowledgeGraphPage />}
      {route === 'coach' && <CoachPage />}
      {route === 'gaps' && <GapsPage />}
      {route === 'learn' && <LearnPage />}
      {route === 'reassess' && <ReassessPage />}
      {route === 'documents' && <DocumentsPage />}
      {route === 'revision' && <RevisionPage />}
      {route === 'analytics' && <AnalyticsPage />}
      {route === 'bookmarks' && <BookmarksPage />}
      {route === 'accessibility' && <AccessibilityPage />}
      {route === 'profile' && <ProfilePage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LearnBridgeProvider>
        <MagneticButtons />
        <RouteRenderer />
      </LearnBridgeProvider>
    </ErrorBoundary>
  );
}
