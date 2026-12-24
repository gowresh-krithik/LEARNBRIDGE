import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('LearnBridge UI error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0D1117] p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] rounded-2xl p-8">
            <h1 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-2">
              Something interrupted this screen
            </h1>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-4 leading-relaxed">
              Your local learning progress is saved in your browser. You can reload to continue safely.
            </p>
            <pre className="text-xs font-mono bg-[#F1F5F9] dark:bg-[#0D1117] border border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#E2E8F0] p-3 rounded-xl overflow-auto max-h-36 mb-6">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              Reload LearnBridge
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
