import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

import { getSavedLanguage } from '../lib/i18n';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    const isEn = getSavedLanguage() === 'en';
    return {
      hasError: true,
      message:
        error?.message ||
        (isEn ? 'Something went wrong while showing this page.' : 'Terjadi kendala saat menampilkan halaman ini.'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const isEn = getSavedLanguage() === 'en';
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="surface max-w-md w-full p-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {isEn ? 'Page could not load' : 'Halaman mengalami kendala'}
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)] break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl btn-coral px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            {isEn ? 'Reload app' : 'Muat ulang aplikasi'}
          </button>
        </div>
      </div>
    );
  }
}
